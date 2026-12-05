const mongoose = require("mongoose");
const { Schema } = mongoose;

const NhanVienSchema = new Schema({
    hoTenNV: { type: String, required: true },
    usernameNV: { type: String, required: true, unique: true, trim: true, lowercase: true },
    passwordNV: { type: String, required: true, select: false },
    chucVu: { type: String, required: true, trim: true },
    diaChi: { type: String, required: true, trim: true },
    soDienThoai: { type: String, required: true, trim: true },
});

module.exports = mongoose.model("NhanVien", NhanVienSchema, "NhanVien");
