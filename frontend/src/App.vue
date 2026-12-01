<script setup>
import { useRouter } from "vue-router";
import { auth, logout } from "./services/auth.service.js";

const router = useRouter();

async function signOut() {
  try {
    // Sau khi backend xóa phiên, quay về danh mục.
    await logout();
    router.push("/");
  } catch (e) {
    // Dùng thông báo JSON của backend nếu có phản hồi.
    alert(e.response?.data?.message || "Không thể đăng xuất.");
  }
}
</script>

<template>
  <header class="site-header">
    <nav class="container menu" aria-label="Điều hướng chính">
      <RouterLink class="brand" to="/">Mục Lục</RouterLink>
      <RouterLink to="/">Danh mục</RouterLink>

      <!-- Hiện lối vào các trang thao tác theo vai trò đang đăng nhập. -->
      <template v-if="auth.user?.role === 'staff'">
        <RouterLink to="/thu-thu">Thủ thư</RouterLink>
        <RouterLink to="/quan-ly/books">Sách</RouterLink>
        <RouterLink to="/quan-ly/publishers">Nhà xuất bản</RouterLink>
        <RouterLink to="/quan-ly/readers">Độc giả</RouterLink>
        <RouterLink to="/quan-ly/employees">Nhân viên</RouterLink>
      </template>
      <RouterLink v-if="auth.user?.role === 'reader'" to="/tai-khoan">Tài khoản</RouterLink>

      <button v-if="auth.user" type="button" @click="signOut">Đăng xuất</button>
      <template v-else>
        <RouterLink to="/dang-nhap">Đăng nhập</RouterLink>
        <RouterLink to="/dang-ky">Đăng ký</RouterLink>
      </template>
    </nav>
  </header>

  <main class="container">
    <!-- Đổi key khi URL đổi mã sách hoặc mục quản lý để component chạy lại onMounted(). -->
    <RouterView :key="$route.path" />
  </main>
</template>