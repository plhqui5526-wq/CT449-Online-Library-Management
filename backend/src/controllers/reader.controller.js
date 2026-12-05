const readers = require("../services/reader.service.js");

// Đọc danh sách hồ sơ độc giả cho thủ thư.
async function listReaders(_req, res) {
  res.json({ data: await readers.listReaders() });
}

// Cập nhật thông tin của hồ sơ theo mã độc giả.
async function updateReader(req, res) {
  res.json({ data: await readers.updateReader(req.params.id, req.body) });
}

// Đọc hồ sơ độc giả để điền vào trang tài khoản.
async function profile(req, res) {
  res.json({ data: await readers.profile(req.user._id) });
}

// Lưu thông tin vừa sửa trong trang tài khoản.
async function saveProfile(req, res) {
  const data = await readers.updateReader(req.user._id, req.body);
  res.json({ data, message: "Đã cập nhật thông tin." });
}

// Đóng hồ sơ độc giả sau khi xử lý hết yêu cầu và sách đang mượn.
async function archiveReader(req, res) {
  await readers.archiveReader(req.params.id);
  res.json({ message: "Đã ngừng sử dụng. Lịch sử vẫn được giữ lại." });
}

async function listFavorites(req, res) {
  res.json({ data: await readers.listFavorites(req.user._id) });
}

async function addFavorite(req, res) {
  await readers.addFavorite(req.user._id, req.params.idSach);
  res.json({ message: "Đã lưu vào tủ sách." });
}

async function removeFavorite(req, res) {
  await readers.removeFavorite(req.user._id, req.params.idSach);
  res.json({ message: "Đã bỏ lưu sách." });
}

module.exports = { listReaders, updateReader, profile, saveProfile, archiveReader, listFavorites, addFavorite, removeFavorite };
