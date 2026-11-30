const mongoose = require("mongoose");
const { Schema } = mongoose;

const NhaXuatBanSchema = new Schema({
    TenNXB: { type: String, required: true },
    DiaChi: String,
    NgungSuDung: { type: Boolean, default: false },
});

module.exports = mongoose.model("NhaXuatBan", NhaXuatBanSchema, "NhaXuatBan");
