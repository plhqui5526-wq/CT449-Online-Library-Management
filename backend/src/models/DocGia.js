const mongoose = require("mongoose");
const { Schema } = mongoose;

const DocGiaSchema = new Schema({
  HoLot: { type: String, required: true },
  Ten: { type: String, required: true },
  NgaySinh: { type: Date, required: true },
  Phai: String,
  DiaChi: { type: String, required: true },
  DienThoai: { type: String, required: true, unique: true },
  TenDangNhap: { type: String, trim: true, lowercase: true },
  MatKhauBam: { type: String, select: false },
  HoatDong: { type: Boolean, default: true },
  SachYeuThich: [{ type: Schema.Types.ObjectId, ref: "Sach" }],
});

DocGiaSchema.index({ TenDangNhap: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model("DocGia", DocGiaSchema, "DocGia");
