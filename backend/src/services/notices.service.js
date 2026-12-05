const ThongBao = require("../models/ThongBao.js");
const { ApiError } = require("../lib/errors.js");

function publicNotices() {
  return ThongBao.find({ DangHienThi: true }).select("TieuDe NoiDung NgayDang").sort({ NgayDang: -1 });
}

function listNotices() {
  return ThongBao.find().populate("maNhanVienDang", "hoTenNV").sort({ NgayDang: -1 });
}

function noticeData(body = {}) {
  const { TieuDe, NoiDung, DangHienThi } = body;
  if (typeof TieuDe !== "string" || !TieuDe.trim() || typeof NoiDung !== "string" || !NoiDung.trim()) {
    throw new ApiError(400, "Vui lòng nhập tiêu đề và nội dung thông báo.");
  }
  if (typeof DangHienThi !== "boolean") {
    throw new ApiError(400, "Vui lòng chọn trạng thái hiển thị.");
  }
  // Chỉ tiêu đề, nội dung và trạng thái được lấy từ biểu mẫu.
  return { TieuDe, NoiDung, DangHienThi };
}

function createNotice(body, maNhanVienDang) {
  return ThongBao.create({ ...noticeData(body), maNhanVienDang });
}

async function updateNotice(id, body) {
  const notice = await ThongBao.findById(id);
  if (!notice) throw new ApiError(404, "Không tìm thấy thông báo.");
  const data = noticeData(body);
  notice.TieuDe = data.TieuDe;
  notice.NoiDung = data.NoiDung;
  notice.DangHienThi = data.DangHienThi;
  return notice.save();
}

module.exports = { publicNotices, listNotices, createNotice, updateNotice };
