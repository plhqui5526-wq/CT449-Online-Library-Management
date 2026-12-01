import { reactive } from "vue";
import { api } from "./api.js";

// App, router và các view cùng đọc tài khoản do backend trả về.
export const auth = reactive({ user: null });

export async function loadUser() {
  // Cookie phiên được trình duyệt tự gửi. data là JSON { data: user } của Express.
  const { data } = await api.get("/auth/me");
  auth.user = data.data;
}

export async function registerReader(form) {
  // Backend tạo độc giả, mở phiên và trả tài khoản độc giả trong data.data.
  const { data } = await api.post("/auth/register", form);
  auth.user = data.data;
}

export async function login(form) {
  // form chứa tên, mật khẩu và vai trò đã chọn. Cập nhật giao diện sau khi backend xác nhận.
  const { data } = await api.post("/auth/login", form);
  auth.user = data.data;
}

export async function logout() {
  // Gửi object JSON rỗng để middleware chấp nhận POST. Xóa tài khoản sau khi backend đóng phiên.
  await api.post("/auth/logout", {});
  auth.user = null;
}
