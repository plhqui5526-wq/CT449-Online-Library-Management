# Dựng lại Quí Quí

Backend dùng Express và Mongoose ở cổng 3000. Frontend dùng Vue và Vite ở cổng 3001. Mỗi phần có `package.json` riêng. Chạy `npm install` trong từng phần.

## Viết backend theo thứ tự phụ thuộc

| Bước | File cần viết | Hàm và việc chính |
| --- | --- | --- |
| 1. Dữ liệu | `backend/src/config/database.js`, `backend/src/models/*.js` và `shared/search.js` | Viết `connectDB()`, khai báo schema và chỉ mục. Tạo khu → kệ → ngăn. Sách tham chiếu ngăn, NXB, chủ đề và nhúng các dòng đóng góp. `normalizeSearch()` đưa từ khóa về dạng không dấu. |
| 2. Lỗi và mượn trả | `backend/src/lib/errors.js`, `backend/src/services/borrowing.service.js` | Tạo `ApiError`. Viết `checkReader()`, `loanPenalty()`, `banEnd()`, `createRequest()`, `cancel()`, `reject()`, `handoff()`, `renew()`, `receiveReturn()` và `activity()`. Giao sách tạo lượt, sau đó chuyển yêu cầu từ đang chờ sang đã giao và kiểm `modifiedCount`. Gia hạn và nhận trả đọc lượt, kiểm điều kiện, gán trường rồi `save()`. |
| 3. Đọc và ghi sách | `backend/src/services/books.service.js` | Viết `readLocation()` để lần theo ngăn → kệ → khu. `readBooks()` ghép tên qua `findById()` và đếm lượt chưa trả cho từng đầu sách. Dùng chung `bookData()` cho biểu mẫu đầy đủ và `readContributors()` để kiểm đúng một người chính. Tạo bằng `create()`, sửa bằng `save()`. |
| 4. Quản lý | `catalog.service.js`, `publisher.service.js`, `employee.service.js`, `notices.service.js`, `reviews.service.js`, `statistics.service.js`, `reader.service.js` trong `backend/src/services` | Bổ sung `catalogOptions()`, `saveCatalog()`, `getStatistics()` và các hàm CRUD. `reader.service.js` dùng `readBooks()` cho tủ sách. Thống kê dùng chung phép tính tiền phạt từ service mượn trả. |
| 5. Phiên đăng nhập | `backend/src/services/auth.service.js`, `backend/src/middleware/auth.js` và `error-handler.js` | Viết đăng ký, xác thực, cấp và thu hồi phiên. Đọc cookie bằng `readSession()`, kiểm quyền bằng `requireRole()`, kiểm kiểu request bằng `checkJson()` và trả lỗi JSON. |
| 6. HTTP | `backend/src/controllers/*.js`, `backend/src/routes/*.js`, `backend/app.js`, `backend/server.js` | Controller đọc dữ liệu HTTP rồi gọi service. Gắn router vào `/api`, `/api/auth`, `/api/me`, `/api/staff`. Hai tuyến ghi sách nhận Multer sau khi kiểm quyền. Mở cổng 3000 sau khi kết nối và chuẩn bị chỉ mục. |

## Các trường trong lược đồ CT449

| Lớp | Trường tương ứng trong Mongoose |
| --- | --- |
| `DocGia` | `_id` (MaDocGia), `HoLot`, `Ten`, `NgaySinh`, `Phai`, `DiaChi`, `DienThoai` |
| `Sach` | `_id` (MaSach), `TenSach`, `DonGia`, `SoQuyen`, `NamXuatBan`, `maNXB` (tham chiếu MaNXB), `NguonGoc/TacGia` |
| `NhaXuatBan` | `_id` (MaNXB), `TenNXB`, `DiaChi` |
| `TheoDoiMuonSach` | `maDocGia`, `maSach`, `ngayMuon`, `ngayTra` |
| `NhanVien` | `_id` (MSNV), `hoTenNV`, `passwordNV`, `chucVu`, `diaChi`, `soDienThoai` |

## Seed một database trống

Thêm `backend/src/data/seed-catalog.json` và viết `backend/src/scripts/seed.js`. Tạo khu → kệ → ngăn, sau đó chủ đề, kệ chủ đề, người đóng góp, NXB, sách và nhân viên mẫu. Dùng các object như `binIds` và `publisherIds` để tra `_id` đã tạo theo khóa trong JSON mẫu.

Trong PowerShell ở `backend`, dùng `.env` của backend để đặt URI kết nối MongoDB. Chọn **tên database mới** và đặt mật khẩu cho nhân viên mẫu trong cửa sổ đó.

```powershell
$env:MONGODB_DATABASE = "qui_qui_hoc_lai"
$env:DEMO_STAFF_PASSWORD = "mat-khau-thu-nghiem-cua-ban"
node --env-file=.env src/scripts/seed.js
npm run dev
```

Seed tạo 40 sách và tài khoản `nv_demo`. Script từ chối database đã có bản ghi. Giữ biến `MONGODB_DATABASE` khi mở Express để tiếp tục dùng database mẫu. Mở cửa sổ PowerShell mới hoặc xóa biến bằng `Remove-Item Env:MONGODB_DATABASE` khi đổi lại database mặc định.

## Kiểm tra API

Dùng Postman tại `http://127.0.0.1:3000`. Bật lưu cookie trong phiên kiểm thử. Với POST, PUT, DELETE không cần thêm tham số ngoài URL, gửi JSON `{}`.

| Luồng | Đường dẫn chính | Kết quả cần xem |
| --- | --- | --- |
| Công khai | `GET /api/health`, `/api/books`, `/api/books/:id`, `/api/shelves`, `/api/notices` | Số quyển còn, vị trí, lọc chủ đề và tìm không dấu |
| Phiên | `POST /api/auth/register`, `/api/auth/login`, `/api/auth/logout`; `GET /api/auth/me` | Phiên độc giả và nhân viên có quyền đúng |
| Danh mục và sách | `GET /api/staff/catalog`; `POST /api/staff/catalog/:kind`; `GET/POST /api/staff/books`; `PUT /api/staff/books/:id` | Kiểm ngăn, chủ đề, một người chính và dòng đóng góp trùng. Với ảnh, gửi `book` là JSON và `cover` là file |
| Mượn trả | `POST /api/me/requests`, `/api/staff/requests/:id/handoff`, `/api/staff/loans/:id/renew`, `/api/staff/loans/:id/return` | Kiểm lại tồn và điều kiện độc giả khi giao. Gia hạn một lần và giữ lịch sử trả |
| Hồ sơ, tủ sách, đánh giá | `GET /api/me/profile`, `/api/me/favorites`, `/api/me/activity`; `PUT /api/me/reviews/:idSach` | Xem dữ liệu đúng tài khoản và đánh giá được sau khi trả sách |
| Bàn thủ thư | `GET /api/staff/desk`, `/api/staff/statistics`, `/api/staff/reviews` | Đối chiếu số lượt, nhân viên thực hiện và tiền phạt |

Khi giao sách, nếu kết nối ngắt giữa hai lần ghi, có thể cần đối chiếu lượt mượn với yêu cầu gốc. Gia hạn và nhận trả được viết cho thao tác tuần tự. Nếu phiên bản đang dùng còn database cũ chưa chuyển ngăn, xử lý theo mục cuối trước khi mở API.

## Viết và chạy frontend

1. Viết `frontend/vite.config.js` rồi tới `src/services/api.js` và `auth.service.js`. Các view gọi Axios trực tiếp. Axios dùng `baseURL: "/api"`. Vite chuyển `/api` và `/uploads/covers` tới Express.
2. Tạo `BookCover.vue`, `BookCard.vue`, `ReaderFields.vue`. Viết `HomeView.vue`, `BookDetail.vue` và `Auth.vue`, dùng lại các component ở những màn hình cần chúng.
3. Tạo `ReaderAccount.vue`, `StaffDesk.vue`, `StaffStatistics.vue`, `StaffReviews.vue`. Thử đọc rồi ghi dữ liệu theo từng quyền.
4. Viết `BookManagement.vue` với `loadBooks()`, `loadOptions()`, `edit()`, `save()` và `archive()`. Màn này dùng `/staff/books`, `/staff/publishers` và `/staff/catalog`. Chọn khu để lọc kệ, chọn kệ để lọc ngăn. Khi lưu, gửi đầy đủ biểu mẫu sách; trong ba cấp vị trí chỉ gửi mã ngăn. Khi sửa không gửi ảnh mới, giữ bìa hiện tại. `Management.vue` dùng cho NXB, độc giả, nhân viên và thông báo. `CatalogManagement.vue` chỉnh danh mục thư viện.
5. Gắn view vào `router/index.js`. Hoàn thiện `App.vue`, `main.js`, `style.css` và `index.html`. Đọc phiên trước khi mở trang có phân quyền.

Mở PowerShell khác trong `frontend`, chạy `npm run dev`, rồi mở `http://localhost:3001`. Ảnh bìa có sẵn dùng đường dẫn `/covers/`. Ảnh upload dùng `/uploads/covers/` và Express đọc từ `backend/uploads/covers`. Thử tìm một sách, mở chi tiết, rồi đăng nhập nhân viên để chỉnh ngăn hoặc tải bìa.

## Công cụ riêng cho database cũ

`backend/src/scripts/migrate-catalog.js` chỉ dành cho database cũ còn dữ liệu danh mục chưa chuẩn hóa. Script độc lập với seed. Khi cần dùng, kiểm tra bằng chế độ xem trước trên bản sao và giữ bản sao lưu trước khi áp dụng. Backend báo lỗi khi vẫn có sách thiếu mã ngăn.
