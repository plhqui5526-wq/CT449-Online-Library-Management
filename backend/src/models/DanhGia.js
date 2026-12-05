const mongoose = require("mongoose");
const { Schema } = mongoose;

const DanhGiaSchema = new Schema({
  maDocGia: { type: Schema.Types.ObjectId, ref: "DocGia", required: true },
  maSach: { type: Schema.Types.ObjectId, ref: "Sach", required: true },
  Diem: { type: Number, min: 1, max: 5, required: true },
  NhanXet: { type: String, trim: true, maxlength: 1000, default: "" },
  NgayDanhGia: { type: Date, default: Date.now },
  An: { type: Boolean, default: false },
});

// Nhiều độc giả có thể đánh giá cùng một sách, mỗi người có một đánh giá riêng.
DanhGiaSchema.index({ maDocGia: 1, maSach: 1 }, { unique: true });

module.exports = mongoose.model("DanhGia", DanhGiaSchema, "DanhGia");
