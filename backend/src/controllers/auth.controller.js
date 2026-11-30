const { cookieName, readToken } = require("../middleware/auth.js");
const { authenticate, createSession, registerReader, revokeSession, sessionDuration } = require("../services/auth.service.js");

const cookieOptions = {
  // Ngăn JavaScript đọc cookie phiên qua document.cookie.
  httpOnly: true,
  // Chỉ gửi cookie theo ngữ cảnh cùng site.
  sameSite: "strict",
  // Chỉ bật yêu cầu gửi cookie qua HTTPS khi NODE_ENV là production.
  secure: process.env.NODE_ENV === "production",
  // Đặt đường dẫn của tuyến hoặc cookie thành “/” cho object trong auth.controller.js.
  path: "/",
};

// Thay phiên hiện tại và gửi cookie chứa mã phiên mới.
async function issueSession(req, res, user) {
  await revokeSession(readToken(req));
  const token = await createSession(user);
  // Express gửi token dưới tên cookieName để các request sau mang theo phiên.
  res.cookie(cookieName, token, { ...cookieOptions, maxAge: sessionDuration });
}

// Trả thông tin tài khoản mà middleware đọc từ cookie.
function me(req, res) {
  res.json({ data: req.user });
}

// Xử lý register cho auth.controller.js.
async function register(req, res) {
  const user = await registerReader(req.body);
  await issueSession(req, res, user);
  res.status(201).json({ data: user });
}

// Đăng nhập và cập nhật thông tin tài khoản của phiên.
async function login(req, res) {
  const user = await authenticate(req.body);
  await issueSession(req, res, user);
  res.json({ data: user });
}

// Kết thúc phiên và xóa trạng thái đăng nhập.
async function logout(req, res) {
  await revokeSession(readToken(req));
  res.clearCookie(cookieName, cookieOptions);
  res.json({ message: "Đã đăng xuất." });
}

module.exports = { me, register, login, logout };
