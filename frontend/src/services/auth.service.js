import { reactive } from "vue";
import { api } from "./api.js";

// reactive theo dõi các thuộc tính trên cả object, không cần .value cho từng trường.
// Tạo trạng thái phiên dùng chung giữa menu, router và form.
// Ban đầu user vắng và ready báo chưa hỏi máy chủ về cookie.
export const auth = reactive({ user: null, ready: false });

// Lưu người dùng và đánh dấu lần đọc phiên đã hoàn tất.
export function setUser(user) {
  auth.user = user;
  auth.ready = true;
}

// Đọc người dùng từ cookie qua API hoặc dùng trạng thái đã biết.
// Nhận force. Force là biến bắt buộc frontend gọi API kiểm tra người dùng.
export async function loadUser(force = false) {
    if (auth.ready && !force) return auth.user;
  // Hỏi server về tài khoản gắn với cookie hiện tại.
  const { data } = await api.get("/auth/me");

  setUser(data.data);

  return auth.user;
}

// Tạo tài khoản độc giả và trả thông tin để mở phiên.
export async function registerReader(profile) {
  const { data } = await api.post("/auth/register", profile);

  setUser(data.data);

  return data.data;
}

// Đăng nhập và cập nhật thông tin tài khoản của phiên.
export async function login(credentials) {
  const { data } = await api.post("/auth/login", credentials);

  setUser(data.data);

  return data.data;
}

// Kết thúc phiên và xóa trạng thái đăng nhập.
export async function logout() {
  await api.post("/auth/logout", {});

  setUser(null);
}
