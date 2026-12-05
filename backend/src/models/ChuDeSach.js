const { Schema, model } = require("mongoose");

const schema = new Schema({
  TenChuDe: { type: String, required: true, trim: true },
  DangSuDung: { type: Boolean, default: true },
});

// Coi hai cách viết chỉ khác hoa thường là cùng một tên chủ đề.
schema.index({ TenChuDe: 1 }, { unique: true, collation: { locale: "vi", strength: 2 } });

module.exports = model("ChuDeSach", schema, "ChuDeSach");
