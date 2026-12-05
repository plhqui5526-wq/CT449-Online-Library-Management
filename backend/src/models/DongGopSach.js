const { Schema } = require("mongoose");

const roles = [
  "TacGia", "DongTacGia", "ChuBien", "DichGia", "BienSoan",
  "MinhHoa", "Loi", "Tranh", "ToMau", "ChuaXacDinh",
];

// Dòng đóng góp thuộc một sách. Nhúng trong Sach để đổi người chính bằng một lần ghi.
const dongGopSachSchema = new Schema({
  maNguoiDongGop: { type: Schema.Types.ObjectId, ref: "NguoiDongGop", required: true },
  VaiTro: { type: String, enum: roles, required: true },
  LaChinh: { type: Boolean, required: true },
}, { _id: false });

module.exports = { dongGopSachSchema, roles };
