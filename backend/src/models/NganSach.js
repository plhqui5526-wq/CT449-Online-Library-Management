const { Schema, model } = require("mongoose");

const schema = new Schema({
  maKeSach: { type: Schema.Types.ObjectId, ref: "KeSach", required: true },
  SoNgan: { type: Number, min: 1, required: true, validate: Number.isInteger },
});

schema.index({ maKeSach: 1, SoNgan: 1 }, { unique: true });

module.exports = model("NganSach", schema, "NganSach");
