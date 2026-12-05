const { Schema, model } = require("mongoose");

const schema = new Schema({
  // Sách lưu mã này trong NhanKe. Đổi tên hiển thị không làm đổi liên kết.
  MaKe: { type: String, required: true, trim: true, lowercase: true, unique: true, immutable: true },
  TenKe: { type: String, required: true, trim: true },
  GhiChu: { type: String, trim: true },
  DangHienThi: { type: Boolean, default: true },
});

module.exports = model("KeChuDe", schema, "KeChuDe");
