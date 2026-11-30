const publishers = require("../services/publisher.service.js");

// Lấy danh sách nhà xuất bản theo thứ tự tên.
async function listPublishers(_req, res) {
  res.json({ data: await publishers.listPublishers() });
}

// Thêm nhà xuất bản vào danh mục.
async function createPublisher(req, res) {
  res.status(201).json({ data: await publishers.createPublisher(req.body) });
}

// Cập nhật thông tin nhà xuất bản theo mã đang chỉnh sửa.
async function updatePublisher(req, res) {
  res.json({ data: await publishers.updatePublisher(req.params.id, req.body) });
}

// Ngừng cho chọn nhà xuất bản khi không còn sách đang hiển thị.
async function archivePublisher(req, res) {
  await publishers.archivePublisher(req.params.id);
  res.json({ message: "Đã ngừng sử dụng. Lịch sử vẫn được giữ lại." });
}

module.exports = { listPublishers, createPublisher, updatePublisher, archivePublisher };
