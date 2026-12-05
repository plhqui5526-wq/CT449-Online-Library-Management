const DanhGia = require("../models/DanhGia.js");
const Sach = require("../models/Sach.js");
const TheoDoiMuonSach = require("../models/TheoDoiMuonSach.js");
const { ApiError } = require("../lib/errors.js");

async function publicReviews(maSach) {
  if (!(await Sach.findOne({ _id: maSach, DangHienThi: true }))) {
    throw new ApiError(404, "Không tìm thấy sách trong danh mục.");
  }
  const reviews = await DanhGia.find({ maSach, An: false }).select("Diem NhanXet NgayDanhGia").sort({ NgayDanhGia: -1 });
  let sum = 0;
  // Cùng một danh sách được dùng cho cả phần hiển thị và tính điểm trung bình.
  for (const review of reviews) sum += review.Diem;
  return { reviews, total: reviews.length, average: reviews.length ? sum / reviews.length : null };
}

async function myReview(maDocGia, maSach) {
  const returned = await TheoDoiMuonSach.findOne({
    maDocGia, maSach, ngayTra: { $ne: null }, TinhTrangTra: { $ne: "MAT_SACH" },
  }).select("_id");
  const review = await DanhGia.findOne({ maDocGia, maSach });
  return { eligible: Boolean(returned), review };
}

async function saveReview(maDocGia, maSach, body = {}) {
  const { Diem, NhanXet = "" } = body;
  if (!Number.isInteger(Diem) || Diem < 1 || Diem > 5) {
    throw new ApiError(400, "Điểm đánh giá phải là số nguyên từ 1 đến 5.");
  }
  if (typeof NhanXet !== "string" || NhanXet.length > 1000) {
    throw new ApiError(400, "Nhận xét có tối đa 1.000 ký tự.");
  }
  if (!(await Sach.findOne({ _id: maSach, DangHienThi: true }))) {
    throw new ApiError(404, "Không tìm thấy sách trong danh mục.");
  }
  const { eligible, review } = await myReview(maDocGia, maSach);
  if (!eligible) throw new ApiError(403, "Bạn có thể đánh giá sau khi đã trả sách.");
  if (!review) return DanhGia.create({ maDocGia, maSach, Diem, NhanXet });

  // Chỉ sửa nội dung của tác giả, giữ trạng thái ẩn do nhân viên thiết lập.
  review.Diem = Diem;
  review.NhanXet = NhanXet;
  return review.save();
}

async function removeReview(maDocGia, maSach) {
  const result = await DanhGia.deleteOne({ maDocGia, maSach });
  if (!result.deletedCount) throw new ApiError(404, "Bạn chưa đánh giá sách này.");
}

function listReviews() {
  return DanhGia.find().populate("maSach", "TenSach").populate("maDocGia", "HoLot Ten").sort({ NgayDanhGia: -1 });
}

async function changeVisibility(_id, An) {
  if (typeof An !== "boolean") throw new ApiError(400, "Cần chọn trạng thái ẩn hoặc hiện.");
  const result = await DanhGia.updateOne({ _id }, { An });
  if (!result.matchedCount) throw new ApiError(404, "Không tìm thấy đánh giá.");
}

module.exports = { publicReviews, myReview, saveReview, removeReview, listReviews, changeVisibility };
