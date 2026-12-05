const mongoose = require("mongoose");
const { dongGopSachSchema } = require("./DongGopSach.js");
const { Schema } = mongoose;

const SachSchema = new Schema({
  TenSach: { type: String, required: true },
  DonGia: { type: Number, required: true, min: 0 },
  SoQuyen: { type: Number, required: true, min: 0, validate: Number.isInteger },
  NamXuatBan: { type: Number, min: 1, validate: value => value === null || Number.isInteger(value) },
  maNXB: { type: Schema.Types.ObjectId, ref: "NhaXuatBan", required: true },
  "NguonGoc/TacGia": String,
  MoTa: { type: String, default: "" },
  maChuDeSach: { type: Schema.Types.ObjectId, ref: "ChuDeSach" },
  NhanKe: [String],
  maNganSach: { type: Schema.Types.ObjectId, ref: "NganSach", required: true },
  // Service sách kiểm đúng một người chính và không trùng người–vai trò trước khi lưu.
  DongGopSach: [dongGopSachSchema],
  AnhBia: String,
  NgayThem: Date,
  LoiGioiThieu: String,
  NhanManh: { type: Boolean, default: false },
  DangHienThi: { type: Boolean, default: true },
  ISBN: String,
});

module.exports = mongoose.model("Sach", SachSchema, "Sach");
