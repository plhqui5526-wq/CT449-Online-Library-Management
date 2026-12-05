const mongoose = require("mongoose");
const { Schema } = mongoose;

const YeuCauMuonSchema = new Schema({
  maDocGia: { type: Schema.Types.ObjectId, ref: "DocGia", required: true },
  maSach: { type: Schema.Types.ObjectId, ref: "Sach", required: true },
  TrangThai: { type: String, enum: ["CHO_XU_LY", "DA_THUC_HIEN", "DA_HUY", "TU_CHOI"], default: "CHO_XU_LY", },
  NgayGui: { type: Date, default: Date.now },
  LyDoTuChoi: String,
});

// Chỉ mục partial chỉ kiểm trùng các yêu cầu đang chờ của cùng độc giả và sách.
YeuCauMuonSchema.index(
  { maDocGia: 1, maSach: 1 },
  { unique: true, partialFilterExpression: { TrangThai: "CHO_XU_LY" } },
);

module.exports = mongoose.model("YeuCauMuon", YeuCauMuonSchema, "YeuCauMuon");