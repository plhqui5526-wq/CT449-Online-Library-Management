const { ApiError } = require("../lib/errors.js");
const DocGia = require("../models/DocGia.js");
const NhanVien = require("../models/NhanVien.js");
const Sach = require("../models/Sach.js");
const YeuCauMuon = require("../models/YeuCauMuon.js");
const TheoDoiMuonSach = require("../models/TheoDoiMuonSach.js");

const day = 24 * 60 * 60 * 1000;
// So sánh theo ngày giao để giữ điều kiện cũ cho những lượt đã bắt đầu trước mốc này.
const policyStart = new Date("2026-12-02T11:37:28+07:00");
const dailyFine = 5000;

function loanPenalty(loan, now) {
  if (!loan.ngayHenTra) return { soNgayTre: 0, tienPhat: 0 };
  // Lượt đã trả dừng tính ở ngày nhận trả. Lượt còn mở tính đến lúc đọc.
  const end = loan.ngayTra || now;
  const soNgayTre = Math.max(0, Math.ceil((end - loan.ngayHenTra) / day));
  const tienPhat = loan.ngayMuon >= policyStart ? soNgayTre * dailyFine : 0;
  return { soNgayTre, tienPhat };
}

function banEnd(returnedAt) {
  // Dịch giờ sang Việt Nam trước khi lấy ngày/tháng bằng các hàm UTC.
  const offset = 7 * 60 * 60 * 1000;
  const local = new Date(returnedAt.getTime() + offset);
  const year = local.getUTCFullYear();
  const month = local.getUTCMonth() + 3;
  const date = local.getUTCDate();
  // Ngày 0 của tháng sau là ngày cuối tháng đích, kể cả tháng 2.
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  local.setUTCDate(1);
  local.setUTCMonth(month, Math.min(date, lastDay));
  return new Date(local.getTime() - offset);
}

// Trả object requests và loans cho trang độc giả hoặc bàn thủ thư.
async function activity(readerId) {
  const now = new Date();
  const filter = {};
  if (readerId) filter.maDocGia = readerId;
  // sort -1 đưa yêu cầu gửi mới nhất lên trước.
  const requestDocuments = await YeuCauMuon.find(filter).sort({ NgayGui: -1 });
  const loanDocuments = await TheoDoiMuonSach.find(filter).sort({ ngayMuon: -1 });

  const requests = [];
  const loans = [];
  let camMuonDenNgay = null;

  for (const request of requestDocuments) {
    const row = await activityRow(request);
    if (!readerId && row.TrangThai === "CHO_XU_LY" && row.Sach) {
      const borrowed = await TheoDoiMuonSach.countDocuments({ maSach: row.maSach, ngayTra: null });
      row.Sach.SoQuyenCon = row.Sach.SoQuyen - borrowed;
    }
    requests.push(row);
  }

  for (const loan of loanDocuments) {
    const row = await activityRow(loan);
    const penalty = loanPenalty(loan, now);
    row.soNgayTre = penalty.soNgayTre;
    row.tienPhat = penalty.tienPhat;
    if (readerId) {
      if (loan.camMuonDenNgay > now && (!camMuonDenNgay || loan.camMuonDenNgay > camMuonDenNgay)) {
        camMuonDenNgay = loan.camMuonDenNgay;
      }
      delete row.maNhanVienGiao;
      delete row.maNhanVienNhan;
    } else {
      if (loan.maYeuCauMuon) {
        for (const request of requests) {
          if (!request._id.equals(loan.maYeuCauMuon)) continue;
          row.YeuCauGoc = { _id: request._id, NgayGui: request.NgayGui, TrangThai: request.TrangThai };
          break;
        }
      }

      row.CoTheGiaHan = false;
      if (!loan.ngayTra && loan.ngayHenTra && loan.ngayHenTra >= now && !loan.soLanGiaHan) {
        row.CoTheGiaHan = true;
      }
      if (loan.maNhanVienGiao) {
        const employee = await NhanVien.findById(loan.maNhanVienGiao).select("hoTenNV");
        if (employee) row.TenNhanVienGiao = employee.hoTenNV;
      }
      if (loan.maNhanVienNhan) {
        const employee = await NhanVien.findById(loan.maNhanVienNhan).select("hoTenNV");
        if (employee) row.TenNhanVienNhan = employee.hoTenNV;
      }
    }
    loans.push(row);
  }

  return { requests, loans, camMuonDenNgay };
}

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

  const now = new Date();
  // Lấy mốc cấm muộn nhất nếu có nhiều cuốn được trả trễ vào các ngày khác nhau.
  const ban = await TheoDoiMuonSach.findOne({ maDocGia, camMuonDenNgay: { $gt: now } })
    .sort({ camMuonDenNgay: -1 }).select("camMuonDenNgay");
  if (ban) {
    const end = ban.camMuonDenNgay.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
    throw new ApiError(409, "Bạn đang bị cấm mượn do trả sách trễ hạn, đến " + end + ".");
  }

  const borrowed = await TheoDoiMuonSach.countDocuments({ maDocGia, ngayTra: null });
  if (borrowed >= 3) throw new ApiError(409, "Bạn đã mượn đủ 3 quyển.");

  if (await TheoDoiMuonSach.findOne({ maDocGia, ngayTra: null, ngayHenTra: { $lt: now } })) {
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

async function handoff(_id, maNhanVienGiao) {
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
    maDocGia, maSach, maYeuCauMuon: request._id, maNhanVienGiao,
    ngayMuon: now, ngayHenTra: new Date(now.getTime() + 14 * day),
  });

  // Chỉ xóa lượt vừa tạo khi MongoDB xác nhận yêu cầu chưa được đổi trạng thái.
  const result = await YeuCauMuon.updateOne(
    { _id, TrangThai: "CHO_XU_LY" },
    { TrangThai: "DA_THUC_HIEN" },
  );
  if (result.modifiedCount === 0) {
    // Xóa đúng lượt vừa tạo nếu lượt đó vẫn chưa có ngày trả.
    // Đây là bước bù khi không thể đổi yêu cầu sang đã giao.
    await TheoDoiMuonSach.deleteOne({ _id: loan._id, ngayTra: null });

    throw new ApiError(409, "Yêu cầu không còn chờ giao sách.");
  }

  return loan._id;
}

async function renew(_id) {
  const loan = await TheoDoiMuonSach.findById(_id);
  const now = new Date();
  if (!loan || loan.ngayTra || !loan.ngayHenTra || loan.ngayHenTra < now || loan.soLanGiaHan) {
    throw new ApiError(409, "Chỉ gia hạn một lần cho lượt chưa trả và chưa quá hạn.");
  }

  loan.ngayHenTra = new Date(loan.ngayHenTra.getTime() + 7 * day);
  loan.soLanGiaHan = 1;
  await loan.save();
  return loan.ngayHenTra;
}

async function receiveReturn(_id, maNhanVienNhan) {
  const loan = await TheoDoiMuonSach.findById(_id);
  if (!loan || loan.ngayTra) throw new ApiError(409, "Không tìm thấy lượt mượn chưa trả.");

  loan.ngayTra = new Date();
  loan.maNhanVienNhan = maNhanVienNhan;
  // Chỉ cấm mượn sau khi trả trễ nếu lượt này thuộc chính sách mới.
  if (loan.ngayMuon >= policyStart && loan.ngayHenTra && loan.ngayTra > loan.ngayHenTra) {
    loan.camMuonDenNgay = banEnd(loan.ngayTra);
  }
  await loan.save();

  const penalty = loanPenalty(loan, loan.ngayTra);
  return {
    ngayTra: loan.ngayTra,
    soNgayTre: penalty.soNgayTre,
    tienPhat: penalty.tienPhat,
    camMuonDenNgay: loan.camMuonDenNgay || null,
  };
}

async function ensureNoOpenBorrowing(filter) {
  if (await TheoDoiMuonSach.findOne({ ...filter, ngayTra: null })) {
    throw new ApiError(409, "Còn lượt đang mượn. Hãy nhận trả sách trước.");
  }

  if (await YeuCauMuon.findOne({ ...filter, TrangThai: "CHO_XU_LY" })) {
    throw new ApiError(409, "Còn yêu cầu đang chờ. Hãy xử lý yêu cầu trước.");
  }
}

module.exports = { activity, createRequest, cancel, reject, handoff, renew, receiveReturn, ensureNoOpenBorrowing, loanPenalty };
