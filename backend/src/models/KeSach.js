const { Schema, model } = require("mongoose");

const schema = new Schema({
  maKhuSach: { type: Schema.Types.ObjectId, ref: "KhuSach", required: true },
  SoKe: { type: Number, min: 1, required: true, validate: Number.isInteger },
});

// Hai khu có thể dùng cùng số kệ. Trong một khu, số kệ không lặp.
schema.index({ maKhuSach: 1, SoKe: 1 }, { unique: true });

module.exports = model("KeSach", schema, "KeSach");
