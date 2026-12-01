import { createApp } from "vue";
import "@fontsource/be-vietnam-pro/vietnamese-400.css";
import "@fontsource/be-vietnam-pro/vietnamese-600.css";
import "@fontsource/be-vietnam-pro/latin-400.css";
import "@fontsource/be-vietnam-pro/latin-600.css";
import "@fontsource/lora/vietnamese-500.css";
import "@fontsource/lora/latin-500.css";
import "./style.css";
import App from "./App.vue";
import router from "./router/index.js";
import { loadUser } from "./services/auth.service.js";

async function start() {
  try {
    // Đọc phiên một lần trước khi router kiểm tra quyền mở trang đầu tiên.
    await loadUser();
  } catch (error) {
    console.error(error);
  }
  // Gắn App và Vue Router vào #app của index.html.
  createApp(App).use(router).mount("#app");
}

start();
