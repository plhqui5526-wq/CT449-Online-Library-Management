const books = require("../services/books.service.js");
const { randomUUID } = require("node:crypto");
const { mkdir, writeFile } = require("node:fs/promises");
const { join } = require("node:path");
const { ApiError } = require("../lib/errors.js");

function readBookBody(req) {
  let body = req.body;
  if (req.is("multipart/form-data")) {
    try {
      // JSON trong trường book giữ nguyên kiểu số và mảng giống biểu mẫu cũ.
      body = JSON.parse(req.body?.book);
    } catch {
      throw new ApiError(400, "Thông tin sách gửi kèm ảnh không hợp lệ.");
    }
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ApiError(400, "Thông tin sách không hợp lệ.");
  }
  return body;
}

async function readBookForm(req) {
  const body = readBookBody(req);
  // Đường dẫn ảnh mới do backend tạo. Bỏ trường này nếu người dùng chỉ sửa thông tin.
  delete body.AnhBia;
  if (!req.file) return body;

  const { originalname, buffer } = req.file;
  // JPEG có dấu mở ở đầu và dấu kết thúc ảnh sau phần dữ liệu.
  const jpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
    && buffer.includes(Buffer.from([0xff, 0xd9]), 3);
  if (!/\.jpe?g$/i.test(originalname) || !jpeg) {
    throw new ApiError(400, "Vui lòng chọn một file ảnh JPEG hợp lệ.");
  }
  const name = randomUUID() + ".jpg";
  const directory = join(__dirname, "..", "..", "uploads", "covers");
  const file = join(directory, name);
  await mkdir(directory, { recursive: true });
  // Mở ở chế độ tạo mới để dù trùng tên cũng không ghi đè một bìa có sẵn.
  await writeFile(file, buffer, { flag: "wx" });
  body.AnhBia = "/uploads/covers/" + name;
  return body;
}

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
  const body = await readBookForm(req);
  const book = await books.createBook(body);
  res.status(201).json({ data: book });
}

// Cập nhật sách theo _id và bảo toàn số quyển đang mượn.
async function updateBook(req, res) {
  const body = await readBookForm(req);
  const book = await books.updateBook(req.params.id, body);
  res.json({ data: book });
}

// Ẩn sách khỏi danh mục sau khi xử lý các lượt mượn mở.
async function archiveBook(req, res) {
  await books.archiveBook(req.params.id);
  res.json({ message: "Đã ngừng sử dụng. Lịch sử vẫn được giữ lại." });
}

module.exports = { browseBooks, bookDetails, listBooks, createBook, updateBook, archiveBook };
