const { normalizeSearch } = require("../../../shared/search.js");
const NhaXuatBan = require("../models/NhaXuatBan.js");
const Sach = require("../models/Sach.js");
const TheoDoiMuonSach = require("../models/TheoDoiMuonSach.js");
const { ApiError } = require("../lib/errors.js");
const { ensureNoOpenBorrowing } = require("./borrowing.service.js");

// Trả về sách còn số lượng.
async function withStock(document) {
  const book = document.toObject();
  const borrowed = await TheoDoiMuonSach.countDocuments({ maSach: book._id, ngayTra: null });
  book.SoQuyenCon = book.SoQuyen - borrowed;
  return book;
}


// Lọc danh mục theo tham số tìm kiếm, sắp xếp và chia trang.
// Nhận giá trị tìm kiếm hoặc tham số URL.
async function browseBooks(query) {
  // Tách bộ lọc từ req.query. q là từ khóa, shelf là mã kệ, available là cờ tồn kho, category là chủ đề, sort là kiểu sắp xếp và page là số trang.
  // Dấu = đặt mặc định riêng cho trường bị thiếu.
  const { q = "", shelf = "tat-ca", available, category, sort = "title-asc", page = 1 } = query;

  //Tìm những sách còn hiển thị và sắp tên tăng dần
  const documents = await Sach.find({ DangHienThi: true }).sort({ TenSach: 1 });

  
  const books = [];

  for (const document of documents) {
    const book = await withStock(document);
    // Gắn vào dữ liệu trả về để frontend đọc tên thay vì chỉ nhìn mã.
    book.NhaXuatBan = await NhaXuatBan.findById(book.maNXB).select("TenNXB");
    books.push(book);
  }

  // Đổi từ khóa q từ URL thành dạng chữ thường không dấu để so với thông tin sách cùng cách chuẩn hóa.
  const search = normalizeSearch(q);

  const matching = [];
  const categories = [];

  for (const book of books) {
    // Chỉ thêm ChuDe có nội dung và chưa có trong mảng categories. Thu thập trước khi lọc để danh sách chủ đề vẫn đầy đủ khi đổi kệ hoặc từ khóa.
    if (book.ChuDe && !categories.includes(book.ChuDe)) categories.push(book.ChuDe);
    // Khi đang xem một kệ cụ thể, includes kiểm tra mảng NhanKe có mã kệ được chọn. Nếu không có, bỏ qua sách này trước khi xét các bộ lọc tiếp theo.
    if (shelf !== "tat-ca" && !book.NhanKe.includes(shelf)) continue;
    // Chỉ lọc chủ đề khi category có giá trị. Bỏ qua sách có ChuDe khác lựa chọn đang gửi từ URL.
    if (category && book.ChuDe !== category) continue;
    // query nhận chuỗi "true" từ URL. Khi người đọc bật bộ lọc còn sách, bỏ qua đầu sách đã hết hoặc có tồn thấp hơn 0.
    if (available === "true" && book.SoQuyenCon <= 0) continue;
    // Tạo bản tên sách đã chuẩn hóa để tìm không phân biệt dấu.
    const title = normalizeSearch(book.TenSach);
    // Truy cập tên tác giả qua ngoặc vuông vì khóa có dấu /. Khi chưa có tác giả, dùng chuỗi rỗng trước khi chuẩn hóa.
    const author = normalizeSearch(book["NguonGoc/TacGia"] || "");
    // Đọc tên NXB khi truy vấn tìm được liên kết, dùng chuỗi rỗng khi không có rồi chuẩn hóa để tìm kiếm.
    const publisher = normalizeSearch(book.NhaXuatBan?.TenNXB || "");
    // Đưa ISBN về cùng dạng so sánh với từ khóa. Sách thiếu ISBN dùng chuỗi rỗng.
    const isbn = normalizeSearch(book.ISBN || "");
    // Khi từ khóa không rỗng, giữ sách nếu nó xuất hiện trong ít nhất một trường đã chuẩn hóa.
    if (search && !title.includes(search) && !author.includes(search) && !publisher.includes(search) && !isbn.includes(search)) continue;

    matching.push(book);
  }

  // Nếu người đọc chọn A–Z, xếp mảng tại chỗ. localeCompare với "vi" so sánh tên theo tiếng Việt và giá trị âm đặt a lên trước b.
  if (sort === "title-asc") matching.sort((a, b) => a.TenSach.localeCompare(b.TenSach, "vi"));
  // Khi chọn Z–A, đảo thứ tự so tên b với tên a để tên đứng sau theo tiếng Việt xuất hiện trước.
  if (sort === "title-desc") matching.sort((a, b) => b.TenSach.localeCompare(a.TenSach, "vi"));
  // Hiệu năm b trừ năm a đưa sách xuất bản gần đây lên trước.
  if (sort === "year-desc") matching.sort((a, b) => b.NamXuatBan - a.NamXuatBan);
  // So số quyển còn theo chiều giảm dần để ưu tiên đầu sách còn nhiều bản.
  if (sort === "available-desc") matching.sort((a, b) => b.SoQuyenCon - a.SoQuyenCon);
  // Xếp các chủ đề theo thứ tự tiếng Việt để menu lọc dễ tìm.
  categories.sort((a, b) => a.localeCompare(b, "vi"));

  // API trả tối đa 12 sách cho mỗi trang trong lưới kết quả.
  const pageSize = 12;
  // Chia số sách khớp cho sức chứa một trang.
  // Math.ceil làm tròn lên để các sách dư vẫn có một trang cuối.
  const pages = Math.ceil(matching.length / pageSize);
  // Math.floor ép page sang số và làm tròn xuống.
  // Nếu kết quả bằng 0 hoặc NaN, || chọn trang 1.
  // Hai dòng dưới đưa số trang về phạm vi hợp lệ.
  let currentPage = Math.floor(page) || 1;
  if (currentPage < 1) currentPage = 1;
  if (pages > 0 && currentPage > pages) currentPage = pages;
  // Mảng bắt đầu ở chỉ số 0, còn trang bắt đầu từ 1. Trừ 1 rồi nhân sức chứa trang để tìm vị trí sách đầu tiên của trang.
  const offset = (currentPage - 1) * pageSize;
  // Trả object gồm data, total, page, pages, pageSize, categories, featured cho nơi gọi browseBooks.
  return {
    // slice lấy sách từ offset đến ngay trước offset cộng pageSize. total đếm toàn bộ sách khớp, còn page, pages và pageSize giúp Vue vẽ thanh đổi trang.
    data: matching.slice(offset, offset + pageSize), total: matching.length, page: currentPage, pages, pageSize,
    // Trả danh sách chủ đề cho bộ lọc.
    // Tìm sách đầu tiên được đánh dấu nổi bật trong kho đang hiển thị, dùng sách đầu nếu chưa đánh dấu, hoặc null nếu kho rỗng.
    categories, featured: books.find((book) => book.NhanManh) || books[0] || null,
  };
}

// Ẩn sách khỏi danh mục sau khi xử lý các lượt mượn mở.
async function archiveBook(_id) {
  await ensureNoOpenBorrowing({ maSach: _id });
  const book = await Sach.findOneAndUpdate({ _id, DangHienThi: true }, { DangHienThi: false });
  if (!book) throw new ApiError(409, "Không tìm thấy sách đang sử dụng.");
}

// Chỉ lấy trường được phép sửa và kiểm tra kiểu trước khi ghi sách.
// Nhận JSON nhận từ biểu mẫu, mặc định {} nếu không truyền, cờ true lúc tạo và false khi cập nhật.
function bookData(body = {}, creating) {
  const data = {};
  for (const field of ["TenSach", "maNXB", "NguonGoc/TacGia", "MoTa", "ChuDe", "ViTriKe", "AnhBia"]) {
    if (body[field] === undefined) continue;
    if (typeof body[field] !== "string") throw new ApiError(400, field + " phải là văn bản.");
    data[field] = body[field];
  }

  if ((creating || data.maNXB !== undefined) && !data.maNXB?.trim()) {
    throw new ApiError(400, "Vui lòng chọn nhà xuất bản.");
  }

  if (data.TenSach?.trim() === "") {
    throw new ApiError(400, "Vui lòng nhập tên sách.");
  }

  for (const field of ["DonGia", "SoQuyen", "NamXuatBan"]) {
    if (body[field] === undefined) continue;
    // Number.isFinite chỉ nhận số hữu hạn và trả false với chuỗi số.
    if (!Number.isFinite(body[field])) throw new ApiError(400, field + " phải là số.");
    data[field] = body[field];
  }

  if (body.NhanKe !== undefined) {
    if (!Array.isArray(body.NhanKe)) throw new ApiError(400, "Nhãn kệ phải là danh sách.");

    for (const shelf of body.NhanKe) {
      if (typeof shelf !== "string") throw new ApiError(400, "Nhãn kệ phải là văn bản.");
    }

    data.NhanKe = body.NhanKe;
  }

  return data;
}

// Cập nhật sách theo _id và bảo toàn số quyển đang mượn.
// Nhận mã MongoDB của bản ghi đang chọn, JSON nhận từ biểu mẫu.
async function updateBook(_id, body) {
  const data = bookData(body, false);
  if (data.maNXB !== undefined) await checkPublisher(data.maNXB);
  if (data.SoQuyen !== undefined) {
    const borrowed = await TheoDoiMuonSach.countDocuments({ maSach: _id, ngayTra: null });
    if (data.SoQuyen < borrowed) throw new ApiError(409, "Tổng số quyển không thể thấp hơn số đang được mượn.");
  }

  const updated = await Sach.findOneAndUpdate(
    { _id, DangHienThi: true },
    data, { returnDocument: "after", runValidators: true },
  );
  if (!updated) throw new ApiError(404, "Không tìm thấy sách đang sử dụng.");

  return updated;
}


// Tìm nhà xuất bản đang hoạt động theo mã đã chọn.
async function checkPublisher(maNXB) {
  if (!(await NhaXuatBan.findOne({ _id: maNXB, NgungSuDung: false }))) {
    throw new ApiError(404, "Không tìm thấy nhà xuất bản đang sử dụng.");
  }
}

// Tạo sách từ dữ liệu biểu mẫu. Nhận JSON nhận từ biểu mẫu.
async function createBook(body) {
  const data = bookData(body, true);
  await checkPublisher(data.maNXB);
  return Sach.create(data);
}


// Đọc danh sách sách cho trang quản lý, gồm cả sách đã ẩn.
async function listBooks() {
  const documents = await Sach.find().sort({ TenSach: 1 });

  const books = [];

  for (const document of documents) {
    books.push(await withStock(document));
  }

  return books;
}

// Tải sách đang hiển thị cùng tối đa bốn đề xuất cùng kệ.
async function getBookDetails(id) {
  const document = await Sach.findOne({ _id: id, DangHienThi: true });
  if (!document) throw new ApiError(404, "Không tìm thấy cuốn sách này.");
  // Bên gọi dùng kết quả để hiển thị tồn kho hoặc lọc sách còn.
  const book = await withStock(document);

  book.NhaXuatBan = await NhaXuatBan.findById(book.maNXB).select("TenNXB");
  const sameShelf = await Sach.find({
    // $ne loại chính sách đang xem.
    // DangHienThi giữ sách đang phục vụ và $in tìm sách có ít nhất một nhãn trùng với mảng kệ của sách hiện tại.
    _id: { $ne: book._id }, DangHienThi: true, NhanKe: { $in: book.NhanKe },
  }).sort({ TenSach: 1 }).limit(4);

  const related = [];
  for (const item of sameShelf) {
    related.push(await withStock(item));
  }

  return { data: book, related };
}

module.exports = { browseBooks, getBookDetails, listBooks, createBook, updateBook, archiveBook };
