# Quí Quí

Website thư viện cho đồ án CT449. Khách có thể tra cứu sách. Độc giả có thể gửi yêu cầu mượn và theo dõi lượt mượn. Nhân viên xử lý giao, trả, gia hạn và quản lý dữ liệu thư viện.

## Chạy trên máy cá nhân

Mở MongoDB và dùng cấu hình trong `backend/.env`. Chạy backend trong cửa sổ PowerShell thứ nhất.

```powershell
cd backend
npm install
npm run dev
```

Từ thư mục gốc mở một cửa sổ PowerShell thứ hai để chạy frontend.

```powershell
cd frontend
npm install
npm run dev
```

Mở [Quí Quí](http://localhost:3001). Vite chuyển các đường dẫn `/api` và `/uploads/covers` đến Express ở cổng 3000. Xem [hướng dẫn dựng lại](REBUILD-GUIDE.md) để biết thứ tự xây dựng các chức năng.
