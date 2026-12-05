const { Schema, model } = require("mongoose");

const schema = new Schema({
  // Mã khu dùng trong nhãn hiển thị, ví dụ A trong “Khu A”.
  MaKhu: { type: String, required: true, trim: true, uppercase: true, unique: true },
  TenKhu: { type: String, trim: true },
});

module.exports = model("KhuSach", schema, "KhuSach");
