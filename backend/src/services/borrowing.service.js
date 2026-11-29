const { ApiError } = require("../lib/errors.js");
const DocGia = require("../models/DocGia.js");
const Sach = require("../models/Sach.js");
const YeuCauMuon = require("../models/YeuCauMuon.js");
const TheoDoiMuonSach = require("../models/TheoDoiMuonSach.js");

// Trả object requests và loans cho trang độc giả hoặc bàn thủ thư.
async function activity(readerId) {
  const filter = {};
  if (readerId) filter.maDocGia = readerId;
  // sort -1 đưa yêu cầu gửi mới nhất lên trước.
  const requestDocuments = await YeuCauMuon.find(filter).sort({ NgayGui: -1 });
  const loanDocuments = await TheoDoiMuonSach.find(filter).sort({ ngayMuon: -1 });

  const requests = [];
  const loans = [];

  for (const request of requestDocuments) {
    const row = await activityRow(request);
    if (!readerId && row.TrangThai === "CHO_XU_LY" && row.Sach) {
      const borrowed = await TheoDoiMuonSach.countDocuments({ maSach: row.maSach, ngayTra: null });
      row.Sach.SoQuyenCon = row.Sach.SoQuyen - borrowed;
    }
    requests.push(row);
  }

  for (const loan of loanDocuments) {
    loans.push(await activityRow(loan));
  }

  return { requests, loans };
}

// Ghép họ tên độc giả, tên sách và tác giả vào một dòng hoạt động.
async function activityRow(document) {
  const row = document.toObject();
  row.DocGia = await DocGia.findById(row.maDocGia).select("HoLot Ten");
  const book = await Sach.findById(row.maSach).select("TenSach NguonGoc/TacGia SoQuyen");

  row.Sach = book ? book.toObject() : null;

  return row;
}

// Kiểm tra độc giả hoạt động, còn lượt được mượn và không có sách quá hạn.
async function checkReader(maDocGia) {
  const reader = await DocGia.findOne({ _id: maDocGia, HoatDong: true });
  if (!reader) throw new ApiError(404, "Không tìm thấy độc giả đang sử dụng.");

  const borrowed = await TheoDoiMuonSach.countDocuments({ maDocGia, ngayTra: null });
  if (borrowed >= 3) throw new ApiError(409, "Bạn đã mượn đủ 3 quyển.");

  if (await TheoDoiMuonSach.findOne({ maDocGia, ngayTra: null, ngayHenTra: { $lt: new Date() } })) {
    throw new ApiError(409, "Hãy trả sách quá hạn trước khi mượn thêm.");
  }
}

// Kiểm tra điều kiện rồi gửi yêu cầu mượn sách.
async function createRequest(maDocGia, maSach) {
  if (typeof maSach !== "string" || !maSach.trim()) throw new ApiError(400, "Vui lòng chọn sách.");
  await checkReader(maDocGia);

  const book = await Sach.findOne({ _id: maSach, DangHienThi: true });
  if (!book) throw new ApiError(404, "Không tìm thấy sách đang cho mượn.");

  
  const borrowed = await TheoDoiMuonSach.countDocuments({ maSach, ngayTra: null });
  if (borrowed >= book.SoQuyen) throw new ApiError(409, "Sách đã hết trên kệ.");

  if (await TheoDoiMuonSach.findOne({ maDocGia, maSach, ngayTra: null })) {
    throw new ApiError(409, "Bạn đang mượn đầu sách này.");
  }

  return YeuCauMuon.create({ maDocGia, maSach });
}

// Hủy yêu cầu mượn đang chờ.
async function cancel(_id, maDocGia) {
  // findOneAndUpdate tìm và ghi một tài liệu. Nếu không khớp và không yêu cầu upsert, trả null.
  const request = await YeuCauMuon.findOneAndUpdate(
    { _id, maDocGia, TrangThai: "CHO_XU_LY" }, { TrangThai: "DA_HUY" },
  );

  if (!request) throw new ApiError(409, "Không tìm thấy yêu cầu đang chờ hủy.");
}

// Từ chối yêu cầu kèm lý do thủ thư đã nhập.
async function reject(_id, LyDoTuChoi) {
  if (typeof LyDoTuChoi !== "string" || !LyDoTuChoi.trim()) {
    throw new ApiError(400, "Vui lòng nhập lý do từ chối.");
  }

  const request = await YeuCauMuon.findOneAndUpdate(
    { _id, TrangThai: "CHO_XU_LY" },
    { TrangThai: "TU_CHOI", LyDoTuChoi },
  );

  if (!request) throw new ApiError(409, "Không tìm thấy yêu cầu đang chờ từ chối.");
}

// Tạo lượt mượn và đánh dấu yêu cầu đã được giao.
async function handoff(_id) {
  const request = await YeuCauMuon.findOne({ _id, TrangThai: "CHO_XU_LY" });
  if (!request) throw new ApiError(409, "Không tìm thấy yêu cầu đang chờ giao sách.");

  const { maDocGia, maSach } = request;
  await checkReader(maDocGia);

  const book = await Sach.findOne({ _id: maSach, DangHienThi: true });
  if (!book) throw new ApiError(404, "Không tìm thấy sách đang cho mượn.");

  
  const borrowed = await TheoDoiMuonSach.countDocuments({ maSach, ngayTra: null });
  if (borrowed >= book.SoQuyen) throw new ApiError(409, "Sách đã hết trên kệ.");

  const now = new Date();
  const loan = await TheoDoiMuonSach.create({
    // Dùng now làm ngày giao, rồi cộng 14 ngày quy đổi ra mili giây vào getTime() để tạo ngày hẹn trả.
    maDocGia, maSach, ngayMuon: now, ngayHenTra: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000),
  });

  const result = await YeuCauMuon.updateOne(
    { _id, TrangThai: "CHO_XU_LY" },
    { TrangThai: "DA_THUC_HIEN" },
  );

  // modifiedCount là số document đổi trạng thái.
  // Khi bằng 0, yêu cầu đã không còn khớp điều kiện đang chờ, nên cần xử lý lượt vừa tạo trước khi báo xung đột.
  if (!result.modifiedCount) {
    // Xóa đúng lượt vừa tạo nếu lượt đó vẫn chưa có ngày trả.
    // Đây là bước bù khi không thể đổi yêu cầu sang đã giao.
    await TheoDoiMuonSach.deleteOne({ _id: loan._id, ngayTra: null });

    throw new ApiError(409, "Yêu cầu không còn chờ giao sách.");
  }

  return loan._id;
}

// Ghi thời điểm nhận trả vào lượt mượn.
async function receiveReturn(_id) {
  const loan = await TheoDoiMuonSach.findOneAndUpdate(
    { _id, ngayTra: null }, { ngayTra: new Date() },
  );

  if (!loan) throw new ApiError(409, "Không tìm thấy lượt mượn chưa trả.");
}

async function ensureNoOpenBorrowing(filter) {
  if (await TheoDoiMuonSach.findOne({ ...filter, ngayTra: null })) {
    throw new ApiError(409, "Còn lượt đang mượn. Hãy nhận trả sách trước.");
  }

  if (await YeuCauMuon.findOne({ ...filter, TrangThai: "CHO_XU_LY" })) {
    throw new ApiError(409, "Còn yêu cầu đang chờ. Hãy xử lý yêu cầu trước.");
  }
}

module.exports = { activity, createRequest, cancel, reject, handoff, receiveReturn, ensureNoOpenBorrowing };
