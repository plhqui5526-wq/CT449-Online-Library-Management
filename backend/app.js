const express = require("express");
const { existsSync } = require("node:fs");
const { resolve } = require("node:path");
const authRoutes = require("./routes/auth.routes.js");
const readerRoutes = require("./routes/reader.routes.js");
const staffRoutes = require("./routes/staff.routes.js");
const publicRoutes = require("./routes/public.routes.js");
const { checkJson, readSession, requireRole } = require("./middleware/auth.js");
const { errorHandler } = require("./middleware/error-handler.js");

const app = express();
// Đọc request có nội dung JSON vào req.body. Giới hạn 32 KB đủ cho biểu mẫu và từ chối nội dung quá lớn.
app.use(express.json({ limit: "32kb" }));

// Với các nhóm API có tài khoản, kiểm tra kiểu nội dung của request ghi trước rồi đọc cookie thành req.user.
app.use(["/api/auth", "/api/me", "/api/staff"], checkJson, readSession);
app.use("/api/auth", authRoutes);
app.use("/api/me", requireRole("reader"), readerRoutes);
app.use("/api/staff", requireRole("staff"), staffRoutes);
app.use("/api", publicRoutes);
app.use("/api", (_req, res) => res.status(404).json({ message: "Đường dẫn không tồn tại." }));

// Tính đường dẫn tuyệt đối tới frontend đã build, bắt đầu từ thư mục chứa app.js.
const clientDist = resolve(__dirname, "../../client/dist");
if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get("/{*path}", (_req, res) => res.sendFile(resolve(clientDist, "index.html")));
}

app.use(errorHandler);

module.exports = { app };
