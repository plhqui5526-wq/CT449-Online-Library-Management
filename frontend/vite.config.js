import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  server: {
    // Mở giao diện Vue ở cổng 3001.
    port: 3001,
    // Chuyển yêu cầu /api từ Vite sang Express đang nghe ở cổng 3000.
    proxy: {
      "/api": "http://127.0.0.1:3000",
      "/uploads/covers": "http://127.0.0.1:3000",
    },
  },
});
