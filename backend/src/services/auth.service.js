const bcrypt = require("bcrypt");
const { createHash, randomBytes } = require("node:crypto");
const NhanVien = require("../models/NhanVien.js");
const PhienDangNhap = require("../models/PhienDangNhap.js");
const DocGia = require("../models/DocGia.js");
const { ApiError } = require("../lib/errors.js");
const { readerData } = require("./reader.service.js");

// Tạo tài khoản độc giả và trả thông tin để mở phiên.
async function registerReader(body = {}) {
  const { username, password } = body;
  checkCredentials(username, password);
  const data = readerData(body, true);
  // Tạo bản băm từ mật khẩu đã kiểm tra. Giá trị 12 là cost của bcrypt, quyết định lượng công việc tính băm.
  const MatKhauBam = await bcrypt.hash(password, 12);

  const reader = await DocGia.create({
    ...data,
    TenDangNhap: username,
    MatKhauBam,
  });

  return { role: "reader", _id: reader._id, name: reader.HoLot + " " + reader.Ten };
}

// Đọc tài khoản theo vai trò rồi so sánh mật khẩu bằng bcrypt.
// Nhận { username, password, role }, mặc định {} nếu không truyền.
async function authenticate({ username, password, role } = {}) {
  checkCredentials(username, password);

  const invalid = "Tên đăng nhập hoặc mật khẩu chưa đúng.";

  if (role === "staff") {
    const employee = await NhanVien.findOne({ usernameNV: username }).select("+passwordNV");
    if (!employee || !(await bcrypt.compare(password, employee.passwordNV))) throw new ApiError(401, invalid);

    return { role, _id: employee._id, name: employee.hoTenNV };
  }

  if (role !== "reader") throw new ApiError(400, "Vui lòng chọn loại tài khoản.");
  const reader = await DocGia.findOne({ TenDangNhap: username, HoatDong: true }).select("+MatKhauBam");
  if (!reader || !(await bcrypt.compare(password, reader.MatKhauBam))) throw new ApiError(401, invalid);

  return { role, _id: reader._id, name: reader.HoLot + " " + reader.Ten };
}

// Kiểm tra tên đăng nhập và mật khẩu có giá trị dạng văn bản.
function checkCredentials(username, password) {
  if (typeof username !== "string" || !username.trim() || typeof password !== "string" || !password.trim()) {
    throw new ApiError(400, "Vui lòng nhập tên đăng nhập và mật khẩu dạng văn bản.");
  }
}

// Đổi 8 giờ sang mili giây để dùng cùng lúc cho hạn trong MongoDB và maxAge của cookie.
const sessionDuration = 8 * 60 * 60 * 1000;

// Băm mã cookie theo định dạng đang lưu trong bảng phiên. Nhận mã phiên đăng nhập.
function hashToken(token) {
  // createHash chọn SHA-256, update đưa mã phiên vào bộ băm và digest("hex") xuất chuỗi hệ 16 dùng để tìm hoặc xóa phiên.
  return createHash("sha256").update(token).digest("hex");
}

// Tạo ngẫu nhiên mã cookie và lưu bản băm vào MongoDB.
async function createSession(user) {
  // randomBytes tạo 32 byte ngẫu nhiên. toString("base64url") đổi chúng thành chuỗi phù hợp để gửi trong cookie đến trình duyệt.
  const token = randomBytes(32).toString("base64url");

  await PhienDangNhap.create({
    TokenBam: hashToken(token), LoaiTaiKhoan: user.role, chuThe: user._id,
    HanHet: new Date(Date.now() + sessionDuration),
  });

  return token;
}

// Xóa phiên khớp mã cookie khi người dùng đăng xuất hoặc đổi tài khoản.
async function revokeSession(token) {
  if (token) await PhienDangNhap.deleteOne({ TokenBam: hashToken(token) });
}

// Đọc phiên còn hạn và kiểm tra tài khoản của phiên vẫn dùng được.
async function findSessionUser(token) {
  if (!token) return null;

  const session = await PhienDangNhap.findOne({ TokenBam: hashToken(token), HanHet: { $gt: new Date() } });
  if (!session) return null;

  if (session.LoaiTaiKhoan === "staff") {
    const employee = await NhanVien.findById(session.chuThe);
    return employee ? { role: "staff", _id: employee._id, name: employee.hoTenNV } : null;
  }

  if (session.LoaiTaiKhoan !== "reader") return null;

  const reader = await DocGia.findOne({ _id: session.chuThe, HoatDong: true });
  return reader ? { role: "reader", _id: reader._id, name: reader.HoLot + " " + reader.Ten } : null;
}

module.exports = { registerReader, authenticate, sessionDuration, createSession, revokeSession, findSessionUser };
