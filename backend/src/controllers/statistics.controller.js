const { getStatistics } = require("../services/statistics.service.js");

// Tuyến nhân viên trả số liệu tính trực tiếp từ dữ liệu của thư viện.
async function statistics(_req, res) {
  res.json({ data: await getStatistics() });
}

module.exports = { statistics };
