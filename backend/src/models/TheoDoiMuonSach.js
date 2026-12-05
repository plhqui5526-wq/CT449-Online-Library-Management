const mongoose = require("mongoose");
const { Schema } = mongoose;

const TheoDoiMuonSachSchema = new Schema({
    maDocGia: { type: Schema.Types.ObjectId, ref: "DocGia", required: true },
    maSach: { type: Schema.Types.ObjectId, ref: "Sach", required: true },
    // Lượt lịch sử có thể chưa xác định được yêu cầu gốc.
    maYeuCauMuon: { type: Schema.Types.ObjectId, ref: "YeuCauMuon" },
    ngayMuon: { type: Date, required: true, default: Date.now },
    ngayHenTra: { type: Date, default: null },
    ngayTra: { type: Date, default: null },
    soLanGiaHan: { type: Number, default: 0, min: 0, max: 1 },
    maNhanVienGiao: { type: Schema.Types.ObjectId, ref: "NhanVien" },
    maNhanVienNhan: { type: Schema.Types.ObjectId, ref: "NhanVien" },
    camMuonDenNgay: Date,
    TinhTrangTra: { type: String, enum: ["BINH_THUONG", "HU_HONG", "MAT_SACH"] },
    TienPhat: { type: Number, min: 0 },
    DaDongPhat: { type: Boolean, default: false },
});

// Partial index chỉ đưa lượt chưa trả vào chỉ mục duy nhất. Vì vậy mỗi cặp
// độc giả và sách có một lượt đang mở, nhưng vẫn có thể có nhiều lượt lịch sử.
TheoDoiMuonSachSchema.index(
  { maDocGia: 1, maSach: 1 },
  { unique: true, partialFilterExpression: { ngayTra: null } },
);

// Mỗi yêu cầu dùng tối đa một lượt, kể cả sau khi lượt đó đã trả sách.
TheoDoiMuonSachSchema.index({ maYeuCauMuon: 1 }, {
  unique: true,
  partialFilterExpression: { maYeuCauMuon: { $type: "objectId" } },
});

module.exports = mongoose.model("TheoDoiMuonSach", TheoDoiMuonSachSchema, "LuotMuon");
