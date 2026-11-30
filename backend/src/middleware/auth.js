const { ApiError } = require("../lib/errors.js");
const { findSessionUser } = require("../services/auth.service.js");

// Lưu “mucluc_session” vào cookieName để giữ tên cookie của Mục Lục trong auth.js.
const cookieName = "hq_session";

// Đọc mã phiên của Mục Lục từ header Cookie.
function readToken(req) {
  // req.headers.cookie là chuỗi cookie trình duyệt gửi cùng request.
  // Dùng chuỗi rỗng khi header vắng, rồi split theo dấu chấm phẩy để kiểm tra từng cookie.
  const cookies = (req.headers.cookie || "").split(";");
  // Lưu cookieName + "=" vào prefix để giữ prefix trong readToken.
  const prefix = cookieName + "=";

  for (const cookie of cookies) {
    const value = cookie.trim();
    if (value.startsWith(prefix)) {
      return value.slice(prefix.length);
    }
  }

  return null;
}

// Tìm người dùng của cookie rồi gắn kết quả vào req.user.
async function readSession(req, res, next) {
  res.set("Cache-Control", "no-store");
  // Cập nhật req.user bằng đọc phiên còn hạn và kiểm tra tài khoản của phiên vẫn dùng được với readToken(req) trong readSession.
  req.user = await findSessionUser(readToken(req));
  // Cho request đi tiếp sau khi middleware này đã xử lý xong.
  next();
}

// Tạo cùng một bước kiểm tra cho tuyến độc giả và tuyến nhân viên.
function requireRole(role) {
  // requireRole trả một middleware giữ vai trò đã chọn qua closure.
  // Khi Express gọi hàm bên dưới, nó kiểm tra vai trò của request rồi mới cho đi tiếp.
  return (req, _res, next) => {
    if (!req.user) throw new ApiError(401, "Bạn cần đăng nhập để tiếp tục.");
    if (req.user.role !== role)
      throw new ApiError(403, "Tài khoản không có quyền thực hiện thao tác này.", );
    // Cho request đi tiếp sau khi middleware này đã xử lý xong.
    next();
  };
}

// Yêu cầu các thao tác ghi gửi nội dung JSON.
function checkJson(req, _res, next) {
  if (["POST", "PUT", "DELETE"].includes(req.method) && !req.is("application/json")) {
    throw new ApiError(415, "Vui lòng gửi dữ liệu dạng JSON.");
  }

  next();
}

// Đưa { cookieName, readToken, readSession, requireRole, checkJson } ra khỏi module để file dùng tính năng này có thể gọi được.
module.exports = { cookieName, readToken, readSession, requireRole, checkJson };
