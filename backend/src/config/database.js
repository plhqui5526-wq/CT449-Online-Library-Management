const mongoose = require("mongoose");

async function connectDB() {
  const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/mucluc_demo";
  await mongoose.connect(uri);
}

module.exports = { connectDB };
