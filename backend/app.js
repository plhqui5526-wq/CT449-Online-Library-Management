const express = require("express");
const { join } = require("node:path");
// Nạp các router trong src để gắn vào những nhóm đường dẫn API bên dưới.
const authRoutes = require("./src/routes/auth.routes.js");
const readerRoutes = require("./src/routes/reader.routes.js");
const staffRoutes = require("./src/routes/staff.routes.js");
const publicRoutes = require("./src/routes/public.routes.js");

// Nạp middleware kiểm tra JSON, đọc phiên và kiểm tra quyền truy cập.
const { checkJson, readSession, requireRole } = require("./src/middleware/auth.js");

// Nạp middleware trả lỗi dưới dạng JSON.
const { errorHandler } = require("./src/middleware/error-handler.js");

const app = express();
// Đọc request có nội dung JSON vào req.body. Giới hạn 32 KB đủ cho biểu mẫu và từ chối nội dung quá lớn.
app.use(express.json({ limit: "32kb" }));
// Vite chuyển đường dẫn này sang Express. Bìa có sẵn vẫn nằm trong frontend/public.
app.use("/uploads/covers", express.static(join(__dirname, "uploads", "covers")));

// Với các nhóm API có tài khoản, kiểm tra kiểu nội dung của request ghi trước rồi đọc cookie thành req.user.
app.use("/api/auth", checkJson, readSession, authRoutes);
app.use("/api/me", checkJson, readSession, requireRole("reader"), readerRoutes);
app.use("/api/staff", readSession, requireRole("staff"), staffRoutes);
app.use("/api", publicRoutes);
app.use("/api", (_req, res) => res.status(404).json({ message: "Đường dẫn không tồn tại." }));
app.use(errorHandler);

module.exports = { app };
