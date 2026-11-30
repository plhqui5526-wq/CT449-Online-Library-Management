import axios from "axios";

// Các lời gọi như api.post("/auth/login", ...) dùng chung tiền tố /api.
export const api = axios.create({
  baseURL: "/api",
});
