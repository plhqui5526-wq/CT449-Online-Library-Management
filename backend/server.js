const { app } = require("./app.js");
const { connectDB } = require("./src/config/database.js");
const NhanVien = require("./src/models/NhanVien.js");
const YeuCauMuon = require("./src/models/YeuCauMuon.js");
const Sach = require("./src/models/Sach.js");
const TheoDoiMuonSach = require("./src/models/TheoDoiMuonSach.js");
const { catalogModels } = require("./src/services/catalog.service.js");

// Kết nối MongoDB, chuẩn bị chỉ mục yêu cầu mượn rồi mở cổng Express.
async function start() {
  await connectDB();
  if (await Sach.exists({ maNganSach: null })) {
    throw new Error("Còn đầu sách thiếu ngăn. Hãy kiểm tra và hoàn tất chuyển đổi danh mục trước khi mở API.");
  }
  // Chờ tạo các chỉ mục duy nhất trước khi nhận yêu cầu ghi.
  const models = [NhanVien, YeuCauMuon, TheoDoiMuonSach, ...catalogModels];
  for (const Model of models) await Model.init();
  const port = process.env.PORT || 3000;
  // Đổi cổng cấu hình thành số rồi mở HTTP tại địa chỉ máy cục bộ.
  // Callback chạy khi cổng đã sẵn sàng.
  app.listen(Number(port), "127.0.0.1", () => {
    console.log("Quí Quí đang chạy ở http://127.0.0.1:" + port);
  });
}

start().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
