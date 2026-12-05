const mongoose = require("mongoose");
const { publicShelves } = require("../services/catalog.service.js");

// Trả trạng thái kết nối MongoDB cho GET /api/health.
function health(_req, res) {
  // Mongoose dùng mã readyState 1 khi kết nối hoạt động.
  // Biến connected giúp API health chọn status và nội dung đúng.
  const connected = mongoose.connection.readyState === 1;
  // Trả 200 khi MongoDB đã kết nối. Nếu MongoDB chưa sẵn sàng, trả 503 cùng JSON mô tả trạng thái.
  res.status(connected ? 200 : 503).json({
    status: connected ? "ok" : "unavailable",
    database: connected ? "connected" : "disconnected",
  });
}

// Gửi tên và mô tả các kệ cho bộ lọc công khai.
async function shelves(_req, res) {
  res.json({ data: await publicShelves() });
}

module.exports = { health, shelves };
