const mongoose = require("mongoose");

async function connectDB() {
  const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/hq_demo";
  const database = process.env.MONGODB_DATABASE;
  // Khi kiểm tra, đổi riêng tên database để dùng bản sao với cùng máy chủ và thông tin kết nối.
  await mongoose.connect(uri, database ? { dbName: database } : {});
}

module.exports = { connectDB };
