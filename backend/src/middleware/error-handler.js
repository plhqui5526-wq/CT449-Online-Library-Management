// Chuyển lỗi Express hoặc MongoDB thành JSON và mã HTTP.
function errorHandler(error, _req, res, _next) {
  if (error.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ message: "Ảnh bìa phải nhỏ hơn hoặc bằng 2 MB." });
  }
  if (error.name === "MulterError") {
    return res.status(400).json({ message: "Chỉ gửi một ảnh bìa và thông tin của một đầu sách." });
  }
  // MongoDB dùng mã 11000 khi giá trị ghi vào vi phạm chỉ mục duy nhất, ví dụ tên đăng nhập đã tồn tại hoặc đã có yêu cầu mượn đang chờ.
  if (error.code === 11000) {
    const keys = error.keyPattern || {};
    let message = "Bản ghi đã tồn tại hoặc thao tác đã được thực hiện.";
    if (keys.TenDangNhap || keys.usernameNV) {
      message = "Tên đăng nhập đã tồn tại.";
    } else if (keys.maYeuCauMuon) {
      message = "Yêu cầu này đã được ghi nhận giao sách.";
    }
    // Gửi 409 vì dữ liệu hợp lệ nhưng trùng với trạng thái hiện tại trong database.
    return res.status(409).json({ message });
  }
  // ValidationError báo giá trị vi phạm schema.
  // CastError báo giá trị không đổi được sang kiểu mà model cần, ví dụ mã sách không phải ObjectId hợp lệ.
  // Hai trường hợp đều là lỗi đầu vào.
  if (error.name === "ValidationError" || error.name === "CastError") {
    // Gửi 400 cho dữ liệu vi phạm schema hoặc sai kiểu khi truy vấn.
    return res.status(400).json({ message: "Thông tin nhập không hợp lệ." });
  }
  const status = error.status || 500;
  if (status >= 500) console.error(error.message);
  return res.status(status).json({
    message: status < 500 ? error.message : "Chưa thể xử lý. Vui lòng thử lại.",
  });
}

module.exports = { errorHandler };
