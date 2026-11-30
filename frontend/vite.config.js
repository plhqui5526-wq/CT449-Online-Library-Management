import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), vueDevTools()],
  server: {
    // Mở giao diện Vue ở cổng 3001.
    port: 3001,
    // Chuyển yêu cầu /api từ Vite sang Express đang nghe ở cổng 3000.
    proxy: { "/api": "http://127.0.0.1:3000" },
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
