const books = require("../services/books.service.js");

// Lọc danh mục theo tham số tìm kiếm, sắp xếp và chia trang.
async function browseBooks(req, res) {
  res.json(await books.browseBooks(req.query));
}

// Lấy mã sách từ URL và gửi chi tiết cho giao diện.
async function bookDetails(req, res) {
  res.json(await books.getBookDetails(req.params.id));
}

// Đọc danh sách sách cho trang quản lý, gồm cả sách đã ẩn.
async function listBooks(_req, res) {
  res.json({ data: await books.listBooks() });
}

// Tạo sách từ dữ liệu biểu mẫu.
async function createBook(req, res) {
  res.status(201).json({ data: await books.createBook(req.body) });
}

// Cập nhật sách theo _id và bảo toàn số quyển đang mượn.
async function updateBook(req, res) {
  res.json({ data: await books.updateBook(req.params.id, req.body) });
}

// Ẩn sách khỏi danh mục sau khi xử lý các lượt mượn mở.
async function archiveBook(req, res) {
  await books.archiveBook(req.params.id);
  res.json({ message: "Đã ngừng sử dụng. Lịch sử vẫn được giữ lại." });
}

module.exports = { browseBooks, bookDetails, listBooks, createBook, updateBook, archiveBook };
