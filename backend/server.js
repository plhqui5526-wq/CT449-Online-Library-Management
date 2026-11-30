const { app } = require("./app.js");
const { connectDB } = require("./config/database.js");
const YeuCauMuon = require("./models/YeuCauMuon.js");

// Kết nối MongoDB, chuẩn bị chỉ mục yêu cầu mượn rồi mở cổng Express.
async function start() {
  await connectDB();
  await YeuCauMuon.init();
  const port = process.env.PORT || 3000;
  // Đổi cổng cấu hình thành số rồi mở HTTP tại địa chỉ máy cục bộ.
  // Callback chạy khi cổng đã sẵn sàng.
  app.listen(Number(port), "127.0.0.1", () => {
    console.log("Mục Lục đang chạy ở http://127.0.0.1:" + port);
  });
}

start().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
