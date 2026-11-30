const DocGia = require("../models/DocGia.js");
const { ApiError } = require("../lib/errors.js");
const { ensureNoOpenBorrowing } = require("./borrowing.service.js");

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
    { returnDocument: "after" },
  );

  if (!reader) throw new ApiError(409, "Không tìm thấy độc giả đang sử dụng.");
}

module.exports = { listReaders, readerData, updateReader, profile, archiveReader, };
