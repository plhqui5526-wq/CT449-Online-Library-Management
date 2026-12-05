const mongoose = require("mongoose");
const { Schema } = mongoose;

const ThongBaoSchema = new Schema({
  TieuDe: { type: String, trim: true, required: true, maxlength: 150 },
  NoiDung: { type: String, trim: true, required: true, maxlength: 4000 },
  NgayDang: { type: Date, default: Date.now },
  DangHienThi: { type: Boolean, default: true },
  maNhanVienDang: { type: Schema.Types.ObjectId, ref: "NhanVien", required: true },
});

module.exports = mongoose.model("ThongBao", ThongBaoSchema, "ThongBao");
