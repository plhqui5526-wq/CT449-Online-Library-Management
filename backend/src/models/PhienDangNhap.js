import mongoose from "mongoose";
import { Schema } from "mongoose";

const PhienDangNhapSchema = new Schema({
    TokenBam: { type: String, required: true, unique: true },
    LoaiTaiKhoan: { type: String, enum: ["docgia", "nhanvien"], required: true },
    chuThe: { type: String, required: true },
    HanHet: { type: Date, required: true },
});

PhienDangNhapSchema.index({ HanHet: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("PhienDangNhap", PhienDangNhapSchema, "PhienDangNhap");
