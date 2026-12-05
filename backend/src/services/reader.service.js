const DocGia = require("../models/DocGia.js");
const Sach = require("../models/Sach.js");
const { ApiError } = require("../lib/errors.js");
const { ensureNoOpenBorrowing } = require("./borrowing.service.js");
const { readBooks } = require("./books.service.js");

// Đọc danh sách hồ sơ độc giả cho thủ thư.
function listReaders() {
  // Xếp tăng dần theo họ lót trước, rồi xếp theo tên khi trường HoLot trùng.
  return DocGia.find().sort({ HoLot: 1, Ten: 1 });
}

// Chọn và kiểm tra các trường hồ sơ độc giả được phép ghi.
function readerData(body = {}, creating) {
  const data = {};

  for (const field of ["HoLot", "Ten", "NgaySinh", "DiaChi", "DienThoai"]) {
    if (!creating && body[field] === undefined) continue;

    if (typeof body[field] !== "string" || !body[field].trim()) {
      throw new ApiError(400, field + " cần có giá trị dạng văn bản.");
    }

    data[field] = body[field];
  }

  if (body.Phai !== undefined) {
    if (typeof body.Phai !== "string") throw new ApiError(400, "Phái phải là văn bản.");

    data.Phai = body.Phai;
  }

  return data;
}

// Cập nhật thông tin của hồ sơ theo mã độc giả.
async function updateReader(_id, body) {
  const data = readerData(body, false);

  const reader = await DocGia.findOneAndUpdate(
    { _id, HoatDong: true },
    data,
    // returnDocument "after" lấy bản ghi sau cập nhật để API trả giá trị mới. runValidators yêu cầu Mongoose áp dụng ràng buộc schema lên các trường đang cập nhật.
    { returnDocument: "after", runValidators: true },
  );

  if (!reader) throw new ApiError(404, "Không tìm thấy độc giả đang sử dụng.");

  return reader;
}

// Đọc hồ sơ độc giả để điền vào trang tài khoản.
function profile(_id) {
  return DocGia.findById(_id);
}

// Đóng hồ sơ độc giả sau khi xử lý hết yêu cầu và sách đang mượn.
async function archiveReader(_id) {
  await ensureNoOpenBorrowing({ maDocGia: _id });

  const reader = await DocGia.findOneAndUpdate(
    { _id, HoatDong: true },
    { HoatDong: false },
  );

  if (!reader) throw new ApiError(409, "Không tìm thấy độc giả đang sử dụng.");
}

async function listFavorites(id) {
  const reader = await DocGia.findById(id).select("SachYeuThich");
  if (!reader) return [];
  const ids = reader.SachYeuThich;
  const documents = await Sach.find({ _id: { $in: ids }, DangHienThi: true }).sort({ TenSach: 1 });
  return readBooks(documents);
}

async function addFavorite(id, idSach) {
  if (!(await Sach.findOne({ _id: idSach, DangHienThi: true }))) {
    throw new ApiError(404, "Không tìm thấy sách trong danh mục.");
  }
  // Chỉ lưu mã đầu sách. Số quyển còn được tính từ lượt mượn và không đổi ở đây.
  const result = await DocGia.updateOne(
    { _id: id, HoatDong: true, SachYeuThich: { $ne: idSach } },
    { $addToSet: { SachYeuThich: idSach } },
  );
  if (!result.modifiedCount) throw new ApiError(409, "Sách đã có trong tủ của bạn.");
}

async function removeFavorite(id, idSach) {
  const result = await DocGia.updateOne(
    { _id: id, HoatDong: true, SachYeuThich: idSach },
    { $pull: { SachYeuThich: idSach } },
  );
  if (!result.modifiedCount) throw new ApiError(404, "Sách không có trong tủ của bạn.");
}

module.exports = { listReaders, readerData, updateReader, profile, archiveReader, listFavorites, addFavorite, removeFavorite };
