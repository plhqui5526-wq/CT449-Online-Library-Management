const { Schema, model } = require("mongoose");

const schema = new Schema({
  // Hai người có thể trùng tên nên biểu mẫu lưu ObjectId của người được chọn.
  TenHienThi: { type: String, required: true, trim: true },
  Loai: { type: String, enum: ["CaNhan", "ToChuc", "ChuaXacDinh"], default: "ChuaXacDinh" },
});

module.exports = model("NguoiDongGop", schema, "NguoiDongGop");
