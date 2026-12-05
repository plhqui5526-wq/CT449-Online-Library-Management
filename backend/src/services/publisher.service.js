const NhaXuatBan = require("../models/NhaXuatBan.js");
const Sach = require("../models/Sach.js");
const { ApiError } = require("../lib/errors.js");

// Lấy danh sách nhà xuất bản theo thứ tự tên.
function listPublishers() {
  // Thực hiện tìm mảng bản ghi khớp điều kiện từ NhaXuatBan, xếp theo TenNXB tăng dần rồi trả kết quả cho bên gọi listPublishers.
  return NhaXuatBan.find().sort({ TenNXB: 1 });
}

// Đọc tên và địa chỉ nhà xuất bản từ biểu mẫu đã gửi.
// Nhận JSON nhận từ biểu mẫu, mặc định {} nếu không truyền, cờ true lúc tạo và false khi cập nhật.
function publisherData(body = {}, creating) {
  const { TenNXB, DiaChi } = body;
  if ( (creating || TenNXB !== undefined) && (typeof TenNXB !== "string" || !TenNXB.trim()) ) {
    throw new ApiError(400, "Tên nhà xuất bản phải là văn bản và có giá trị.");
  }
  if (DiaChi !== undefined && typeof DiaChi !== "string") {
    throw new ApiError(400, "Địa chỉ phải là văn bản.");
  }

  return { TenNXB, DiaChi };
}

// Thêm nhà xuất bản vào danh mục. Nhận JSON nhận từ biểu mẫu.
function createPublisher(body) {
  return NhaXuatBan.create(publisherData(body, true));
}

// Cập nhật thông tin nhà xuất bản theo mã đang chỉnh sửa.
async function updatePublisher(_id, body) {
  const data = publisherData(body, false);
  const publisher = await NhaXuatBan.findById(_id);
  if (!publisher || publisher.NgungSuDung) throw new ApiError(404, "Không tìm thấy nhà xuất bản đang sử dụng.");
  if (data.TenNXB !== undefined) publisher.TenNXB = data.TenNXB;
  if (data.DiaChi !== undefined) publisher.DiaChi = data.DiaChi;
  return publisher.save();
}

// Ngừng cho chọn nhà xuất bản khi không còn sách đang hiển thị.
async function archivePublisher(_id) {
  if (await Sach.findOne({ maNXB: _id, DangHienThi: true })) {
    throw new ApiError(409, "Nhà xuất bản còn sách đang hiển thị.");
  }

  const publisher = await NhaXuatBan.findOneAndUpdate(
    { _id, NgungSuDung: false }, { NgungSuDung: true },
  );

  if (!publisher) throw new ApiError(404, "Không tìm thấy nhà xuất bản.");
}

module.exports = { listPublishers, createPublisher, updatePublisher, archivePublisher, };
