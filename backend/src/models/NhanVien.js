import mongoose from "mongoose";
import { Schema } from "mongoose";

const NhanVienSchema = new Schema({
    hoTenNV: { type: String, required: true },
    usernameNV: { type: String, trim: true, lowercase: true },
    passwordNV: { type: String, required: true, select: false },
    chucVu: { type: String, required: true, trim: true },
    diaChi: { type: String, required: true, trim: true },
    soDienThoai: { type: String, required: true, trim: true },
});

module.exports = mongoose.model("NhanVien", NhanVienSchema, "NhanVien");
