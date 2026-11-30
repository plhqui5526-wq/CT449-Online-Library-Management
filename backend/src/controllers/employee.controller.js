const employees = require("../services/employee.service.js");

// Gửi danh sách nhân viên vào data để trang quản lý đọc như những danh mục khác.
async function listEmployees(_req, res) {
  res.json({ data: await employees.listEmployees() });
}

// Tạo nhân viên từ nội dung JSON của POST /api/staff/employees.
async function createEmployee(req, res) {
  await employees.createEmployee(req.body);
  res.status(201).json({ message: "Đã thêm nhân viên." });
}

// Cập nhật nhân viên theo mã trong PUT /api/staff/employees/:id.
async function updateEmployee(req, res) {
  await employees.updateEmployee(req.params.id, req.body);
  res.json({ message: "Đã lưu thông tin nhân viên." });
}

// Xuất các handler để staff.routes.js gắn vào phương thức và đường dẫn tương ứng.
module.exports = { listEmployees, createEmployee, updateEmployee };
