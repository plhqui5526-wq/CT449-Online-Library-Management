<script setup>
import { reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import ReaderFields from "../components/ReaderFields.vue";
import { auth, login, registerReader } from "../services/auth.service.js";

const route = useRoute();
const router = useRouter();

// Cùng một view cho hai đường dẫn. App tạo lại view khi đường dẫn thay đổi.
const registering = route.path === "/dang-ky";
const form = reactive({
  username: "",
  password: "",
  role: route.query.role === "staff" ? "staff" : "reader",
  HoLot: "",
  Ten: "",
  NgaySinh: "",
  Phai: "",
  DiaChi: "",
  DienThoai: "",
});

const error = ref("");

async function submit() {
  error.value = "";
  try {
    if (registering) {
      // Đăng ký gửi cả hồ sơ độc giả và thông tin đăng nhập.
      await registerReader(form);
    } else {
      // Đăng nhập chỉ cần thông tin xác thực và vai trò đã chọn.
      const { username, password, role } = form;
      await login({ username, password, role });
    }

    // Backend trả vai trò thực tế của tài khoản vừa mở phiên.
    router.push(auth.user.role === "staff" ? "/thu-thu" : "/tai-khoan");
  } catch (e) {
    error.value = e.response?.data?.message || "Không thể kết nối với thư viện.";
  }
}
</script>

<template>
  <section class="auth-layout">
    <header class="auth-intro">
      <p class="eyebrow accent">Mục Lục / Thẻ bạn đọc</p>
      <h1>{{ registering ? "Gặp nhau ở một trang sách." : "Chào bạn, lại gặp rồi." }}</h1>
      <p class="muted">
        {{ registering ? "Tạo tài khoản để gửi yêu cầu và theo dõi những cuốn sách đang mượn." : "Đăng nhập để gửi yêu cầu mượn và xem phiếu mượn của bạn." }}
      </p>
      <p class="notice"><strong>14 ngày</strong> cho mỗi lượt mượn. Tối đa 3 quyển cùng lúc.</p>
    </header>

    <form class="panel account-form" @submit.prevent="submit">
      <h2>{{ registering ? "Đăng ký độc giả" : "Đăng nhập" }}</h2>
      <!-- Tên được cắt khoảng trắng hai đầu. Mật khẩu giữ nguyên các ký tự đã nhập. -->
      <label>Tên đăng nhập <input v-model.trim="form.username" autocomplete="username" required /></label>
      <label>Mật khẩu
        <input v-model="form.password" type="password" :autocomplete="registering ? 'new-password' : 'current-password'" required />
      </label>
      <ReaderFields v-if="registering" :form="form" />
      <label v-else>Loại tài khoản
        <select v-model="form.role">
          <option value="reader">Độc giả</option>
          <option value="staff">Nhân viên</option>
        </select>
      </label>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button type="submit" class="full-button">{{ registering ? "Đăng ký" : "Đăng nhập" }}</button>
      <p class="form-foot">
        <RouterLink v-if="registering" to="/dang-nhap">Đã có tài khoản? Đăng nhập</RouterLink>
        <RouterLink v-else to="/dang-ky">Chưa có tài khoản? Đăng ký độc giả</RouterLink>
      </p>
    </form>
  </section>
</template>
