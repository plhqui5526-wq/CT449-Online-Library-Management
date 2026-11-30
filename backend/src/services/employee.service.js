const bcrypt = require("bcrypt");
const NhanVien = require("../models/NhanVien.js");
const { ApiError } = require("../lib/errors.js");

// Lấy danh sách theo họ tên tăng dần. Schema mặc định không chọn trường passwordNV.
function listEmployees() {
  return NhanVien.find().sort({ hoTenNV: 1 });
}

async function employeeData(body = {}, creating) {
  const data = {};

  // Chỉ đọc các trường hồ sơ mà API cho phép tạo hoặc sửa.
  for (const field of ["hoTenNV", "usernameNV", "chucVu", "diaChi", "soDienThoai"]) {
    if (!creating && body[field] === undefined) continue;

    if (typeof body[field] !== "string" || !body[field].trim()) {
      throw new ApiError(400, `${field} cần có giá trị dạng văn bản.`);
    }

    data[field] = body[field].trim();
  }

  // Bắt buộc kiểm tra mật khẩu khi tạo. Khi sửa, chỉ kiểm tra nếu request gửi mật khẩu mới.
  if (creating || body.password !== undefined) {
    if (typeof body.password !== "string" || !body.password.trim()) {
      throw new ApiError(400, "Mật khẩu phải là văn bản và có giá trị.");
    }

    data.passwordNV = await bcrypt.hash(body.password, 12);
  }

  return data;
}

// Tạo nhân viên từ payload do controller nhận từ biểu mẫu. Schema kiểm tra các trường bắt buộc.
async function createEmployee(body) {
  await NhanVien.create(await employeeData(body));
}

// Sửa bản ghi có _id lấy từ URL quản lý nhân viên.
async function updateEmployee(_id, body) {
  const data = await employeeData(body);
  if (!Object.keys(data).length) throw new ApiError(400, "Vui lòng gửi thông tin cần cập nhật.");
  const result = await NhanVien.updateOne({ _id }, data, { runValidators: true });
  if (!result.matchedCount) throw new ApiError(404, "Không tìm thấy nhân viên.");
}

module.exports = { listEmployees, createEmployee, updateEmployee };
