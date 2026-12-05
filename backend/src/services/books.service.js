const { normalizeSearch } = require("../../../shared/search.js");
const { isObjectIdOrHexString } = require("mongoose");
const NhaXuatBan = require("../models/NhaXuatBan.js");
const Sach = require("../models/Sach.js");
const TheoDoiMuonSach = require("../models/TheoDoiMuonSach.js");
const NganSach = require("../models/NganSach.js");
const KeSach = require("../models/KeSach.js");
const KhuSach = require("../models/KhuSach.js");
const ChuDeSach = require("../models/ChuDeSach.js");
const KeChuDe = require("../models/KeChuDe.js");
const NguoiDongGop = require("../models/NguoiDongGop.js");
const { roles } = require("../models/DongGopSach.js");
const { ApiError } = require("../lib/errors.js");
const { ensureNoOpenBorrowing } = require("./borrowing.service.js");

// Mã ngăn nằm trong sách, mã kệ nằm trong ngăn và mã khu nằm trong kệ.
async function readLocation(binId) {
  const bin = await NganSach.findById(binId);
  if (!bin) return null;
  const rack = await KeSach.findById(bin.maKeSach);
  if (!rack) return null;
  const area = await KhuSach.findById(rack.maKhuSach);
  if (!area) return null;

  const rackNumber = String(rack.SoKe).padStart(2, "0");
  return "Khu " + area.MaKhu + " · Kệ " + rackNumber + " · Ngăn " + bin.SoNgan;
}

async function readBooks(documents, includeLocation = false) {
  const books = [];
  for (const document of documents) {
    // Thêm thông tin hiển thị vào object gửi cho Vue, giữ mã tham chiếu trong sách.
    const book = document.toObject();
    book.NhaXuatBan = await NhaXuatBan.findById(book.maNXB).select("TenNXB");
    delete book.ChuDe;
    if (book.maChuDeSach) {
      const subject = await ChuDeSach.findById(book.maChuDeSach);
      if (subject && subject.DangSuDung !== false) book.ChuDe = subject.TenChuDe;
    }

    delete book.ViTriKe;
    if (includeLocation && book.maNganSach) {
      book.ViTriKe = await readLocation(book.maNganSach);
    }
    for (const row of book.DongGopSach) {
      const person = await NguoiDongGop.findById(row.maNguoiDongGop);
      if (!person) continue;
      row.TenHienThi = person.TenHienThi;
      if (row.LaChinh) book["NguonGoc/TacGia"] = person.TenHienThi;
    }

    const borrowed = await TheoDoiMuonSach.countDocuments({ maSach: book._id, ngayTra: null });
    book.SoQuyenCon = book.SoQuyen - borrowed;
    books.push(book);
  }
  return books;
}

async function browseBooks(query) {
  // Tách bộ lọc từ req.query. q là từ khóa, shelf là mã kệ, available là cờ tồn kho, category là chủ đề, sort là kiểu sắp xếp và page là số trang.
  // Dấu = đặt mặc định riêng cho trường bị thiếu.
  const shelf = query.shelf === undefined ? "tat-ca" : query.shelf;
  const sort = query.sort === undefined ? "title-asc" : query.sort;

  const recent = query.new === "true";
  const bookFilter = { DangHienThi: true };
  if (recent) {
    const now = Date.now();
    // Sách cũ thiếu NgayThem không khớp khoảng ngày này.
    bookFilter.NgayThem = { $gte: new Date(now - 72 * 60 * 60 * 1000), $lte: new Date(now) };
  }
  // Thứ tự này giữ cuốn nổi bật mặc định và thứ tự khi các giá trị sắp xếp bằng nhau.
  const documents = await Sach.find(bookFilter).sort({ TenSach: 1 });
  const books = await readBooks(documents);
  const subjects = await ChuDeSach.find({ DangSuDung: true });
  const categories = [];
  for (const subject of subjects) categories.push(subject.TenChuDe);
  categories.sort((a, b) => a.localeCompare(b, "vi"));
  let shelfIsVisible = shelf === "tat-ca";
  if (!shelfIsVisible && typeof shelf === "string") {
    const visibleShelf = await KeChuDe.exists({ MaKe: shelf, DangHienThi: true });
    shelfIsVisible = Boolean(visibleShelf);
  }

  // Đổi từ khóa q từ URL thành dạng chữ thường không dấu để so với thông tin sách cùng cách chuẩn hóa.
  const search = normalizeSearch(query.q ?? "");

  const matching = [];
  for (const book of books) {
    // Khi đang xem một kệ cụ thể, includes kiểm tra mảng NhanKe có mã kệ được chọn. Nếu không có, bỏ qua sách này trước khi xét các bộ lọc tiếp theo.
    if (!shelfIsVisible || (shelf !== "tat-ca" && !book.NhanKe.includes(shelf))) continue;
    // Chỉ lọc chủ đề khi category có giá trị. Bỏ qua sách có ChuDe khác lựa chọn đang gửi từ URL.
    if (query.category && book.ChuDe !== query.category) continue;
    // query nhận chuỗi "true" từ URL. Khi người đọc bật bộ lọc còn sách, bỏ qua đầu sách đã hết hoặc có tồn thấp hơn 0.
    if (query.available === "true" && book.SoQuyenCon <= 0) continue;
    if (!matchesSearch(book, search)) continue;

    matching.push(book);
  }

  // Nếu người đọc chọn A–Z, xếp mảng tại chỗ. localeCompare với "vi" so sánh tên theo tiếng Việt và giá trị âm đặt a lên trước b.
  if (sort === "title-asc") {
    matching.sort((a, b) => a.TenSach.localeCompare(b.TenSach, "vi"));
  } else if (sort === "title-desc") {
    matching.sort((a, b) => b.TenSach.localeCompare(a.TenSach, "vi"));
  } else if (sort === "year-desc") {
    matching.sort((a, b) => b.NamXuatBan - a.NamXuatBan);
  } else if (sort === "available-desc") {
    matching.sort((a, b) => b.SoQuyenCon - a.SoQuyenCon);
  }
  if (recent) matching.sort((a, b) => b.NgayThem - a.NgayThem);

  // API trả tối đa 12 sách cho mỗi trang trong lưới kết quả.
  const pageSize = 12;
  // Chia số sách khớp cho sức chứa một trang.
  // Math.ceil làm tròn lên để các sách dư vẫn có một trang cuối.
  const pages = Math.ceil(matching.length / pageSize);
  // Math.floor ép page sang số và làm tròn xuống.
  // Nếu kết quả bằng 0 hoặc NaN, || chọn trang 1.
  // Hai dòng dưới đưa số trang về phạm vi hợp lệ.
  let currentPage = Math.floor(query.page) || 1;
  if (currentPage < 1) currentPage = 1;
  if (pages > 0 && currentPage > pages) currentPage = pages;
  // Mảng bắt đầu ở chỉ số 0, còn trang bắt đầu từ 1. Trừ 1 rồi nhân sức chứa trang để tìm vị trí sách đầu tiên của trang.
  const start = (currentPage - 1) * pageSize;
  const end = start + pageSize;

  let featured = books[0] || null;
  for (const book of books) {
    if (book.NhanManh) {
      featured = book;
      break;
    }
  }

  return { data: matching.slice(start, end), total: matching.length, page: currentPage, pages, categories, featured };
}

function matchesSearch(book, search) {
  if (!search) return true;

  const values = [book.TenSach, book["NguonGoc/TacGia"], book.ISBN];
  if (book.NhaXuatBan) values.push(book.NhaXuatBan.TenNXB);
  for (const contributor of book.DongGopSach) values.push(contributor.TenHienThi);

  for (const value of values) {
    if (value && normalizeSearch(value).includes(search)) return true;
  }
  return false;
}

// Ẩn sách khỏi danh mục sau khi xử lý các lượt mượn mở.
async function archiveBook(_id) {
  await ensureNoOpenBorrowing({ maSach: _id });
  const book = await Sach.findById(_id);
  if (!book || !book.DangHienThi) throw new ApiError(409, "Không tìm thấy sách đang sử dụng.");
  book.DangHienThi = false;
  await book.save();
}

async function bookData(body, existing) {
  if (typeof body.TenSach !== "string" || !body.TenSach.trim()) {
    throw new ApiError(400, "Vui lòng nhập tên sách.");
  }
  if (!Number.isFinite(body.DonGia) || body.DonGia < 0) {
    throw new ApiError(400, "Đơn giá phải là số không âm.");
  }
  if (!Number.isInteger(body.SoQuyen) || body.SoQuyen < 0) {
    throw new ApiError(400, "Số quyển phải là số nguyên không âm.");
  }
  if (body.NamXuatBan != null && (!Number.isInteger(body.NamXuatBan) || body.NamXuatBan < 1)) {
    throw new ApiError(400, "Năm xuất bản phải là số nguyên dương.");
  }
  if (typeof body.MoTa !== "string" && body.MoTa !== undefined) {
    throw new ApiError(400, "Mô tả phải là văn bản.");
  }

  if (!isObjectIdOrHexString(body.maNXB)) throw new ApiError(400, "Vui lòng chọn nhà xuất bản.");
  const publisher = await NhaXuatBan.findById(body.maNXB);
  if (!publisher || publisher.NgungSuDung) throw new ApiError(404, "Không tìm thấy nhà xuất bản đang sử dụng.");

  if (!isObjectIdOrHexString(body.maNganSach)) throw new ApiError(400, "Hãy chọn ngăn sách.");
  if (!(await readLocation(body.maNganSach))) {
    throw new ApiError(400, "Ngăn sách hoặc vị trí cấp trên không tồn tại.");
  }

  let subjectId = null;
  if (body.maChuDeSach != null) {
    if (!isObjectIdOrHexString(body.maChuDeSach)) throw new ApiError(400, "Mã chủ đề không hợp lệ.");
    const subject = await ChuDeSach.findById(body.maChuDeSach);
    if (!subject) throw new ApiError(400, "Chủ đề không tồn tại.");

    // Chủ đề đã tắt chỉ được giữ nếu sách đang sử dụng chính chủ đề đó.
    if (!subject.DangSuDung && (!existing || !subject._id.equals(existing.maChuDeSach))) {
      throw new ApiError(400, "Chủ đề đã ngừng sử dụng.");
    }
    subjectId = subject._id;
  }

  const shelfCodes = [];
  const selectedShelves = body.NhanKe ?? [];
  if (!Array.isArray(selectedShelves)) throw new ApiError(400, "Nhãn kệ phải là danh sách.");
  for (const code of selectedShelves) {
    if (typeof code !== "string" || !code || code === "tat-ca") throw new ApiError(400, "Mã kệ chủ đề không hợp lệ.");
    const shelf = await KeChuDe.findOne({ MaKe: code });
    if (!shelf || (!shelf.DangHienThi && (!existing || !existing.NhanKe.includes(shelf.MaKe)))) {
      throw new ApiError(400, "Kệ chủ đề không tồn tại hoặc đang ẩn.");
    }
    if (shelfCodes.includes(shelf.MaKe)) throw new ApiError(400, "Nhãn kệ không được trùng lặp.");
    shelfCodes.push(shelf.MaKe);
  }

  const credits = await readContributors(body.DongGopSach);
  return {
    TenSach: body.TenSach,
    DonGia: body.DonGia,
    SoQuyen: body.SoQuyen,
    NamXuatBan: body.NamXuatBan ?? null,
    maNXB: publisher._id,
    MoTa: body.MoTa ?? "",
    maChuDeSach: subjectId,
    NhanKe: shelfCodes,
    maNganSach: body.maNganSach,
    DongGopSach: credits.rows,
    "NguonGoc/TacGia": credits.mainName,
  };
}

async function readContributors(rows) {
  if (!Array.isArray(rows)) throw new ApiError(400, "Vui lòng gửi danh sách người đóng góp.");
  const savedRows = [];
  let mainCount = 0;
  let mainName;

  for (const row of rows) {
    if (!row || !isObjectIdOrHexString(row.maNguoiDongGop)) {
      throw new ApiError(400, "Vui lòng chọn người đóng góp.");
    }
    const person = await NguoiDongGop.findById(row.maNguoiDongGop);
    if (!person) throw new ApiError(400, "Người đóng góp không tồn tại.");
    if (!roles.includes(row.VaiTro) || typeof row.LaChinh !== "boolean") {
      throw new ApiError(400, "Vai trò hoặc lựa chọn người chính không hợp lệ.");
    }

    for (const saved of savedRows) {
      if (person._id.equals(saved.maNguoiDongGop) && row.VaiTro === saved.VaiTro) {
        throw new ApiError(400, "Người đóng góp bị lặp ở cùng một vai trò.");
      }
    }
    savedRows.push({ maNguoiDongGop: person._id, VaiTro: row.VaiTro, LaChinh: row.LaChinh });
    if (row.LaChinh) {
      mainCount++;
      mainName = person.TenHienThi;
    }
  }

  if (mainCount !== 1) throw new ApiError(400, "Mỗi đầu sách cần chọn đúng một người đóng góp chính.");
  return { rows: savedRows, mainName };
}

async function createBook(body) {
  const data = await bookData(body);
  data.NgayThem = new Date();
  if (body.AnhBia) data.AnhBia = body.AnhBia;
  return Sach.create(data);
}

async function updateBook(_id, body) {
  const book = await Sach.findById(_id);
  if (!book || !book.DangHienThi) throw new ApiError(404, "Không tìm thấy sách đang sử dụng.");
  const data = await bookData(body, book);

  const borrowed = await TheoDoiMuonSach.countDocuments({ maSach: _id, ngayTra: null });
  if (data.SoQuyen < borrowed) throw new ApiError(409, "Tổng số quyển không thể thấp hơn số đang được mượn.");

  book.TenSach = data.TenSach;
  book.DonGia = data.DonGia;
  book.SoQuyen = data.SoQuyen;
  book.NamXuatBan = data.NamXuatBan;
  book.maNXB = data.maNXB;
  book.MoTa = data.MoTa;
  book.maChuDeSach = data.maChuDeSach;
  book.NhanKe = data.NhanKe;
  book.maNganSach = data.maNganSach;
  book.DongGopSach = data.DongGopSach;
  book["NguonGoc/TacGia"] = data["NguonGoc/TacGia"];
  // Controller chỉ gửi AnhBia nếu đã nhận và lưu ảnh mới.
  if (body.AnhBia) book.AnhBia = body.AnhBia;

  return book.save();
}

async function listBooks() {
  const documents = await Sach.find().sort({ TenSach: 1 });
  return readBooks(documents, true);
}

async function getBookDetails(id) {
  const document = await Sach.findById(id);
  if (!document || !document.DangHienThi) throw new ApiError(404, "Không tìm thấy cuốn sách này.");
  const books = await readBooks([document], true);
  const book = books[0];

  const shelfCodes = [];
  for (const code of book.NhanKe) {
    const shelf = await KeChuDe.findOne({ MaKe: code, DangHienThi: true });
    if (shelf) shelfCodes.push(code);
  }

  // Tìm các đầu sách khác cùng ít nhất một kệ chủ đề đang hiển thị.
  const relatedDocuments = await Sach.find({
    _id: { $ne: book._id },
    DangHienThi: true,
    NhanKe: { $in: shelfCodes },
  }).sort({ TenSach: 1 }).limit(4);
  const related = await readBooks(relatedDocuments);

  return { data: book, related };
}

module.exports = { browseBooks, getBookDetails, listBooks, createBook, updateBook, archiveBook, readBooks };
