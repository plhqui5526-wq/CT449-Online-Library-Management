<script setup>
import { computed } from "vue";
import { useRouter } from "vue-router";
import { auth, logout } from "./services/auth.service.js";

const router = useRouter();

// Tài khoản được tải ở main.js. Hai biến tính tự cập nhật sau đăng nhập hoặc đăng xuất.
const isStaff = computed(() => auth.user?.role === "staff");
const isReader = computed(() => auth.user?.role === "reader");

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
  <div class="banner"></div>
  <header class="site-header container">
    <!-- Dấu ba gáy sách dùng CSS và trang trí cạnh tên thư viện. -->
    <RouterLink class="brand" to="/">
      <span class="brand-mark" aria-hidden="true"></span>
      <span>Quí Quí<small>Thư viện sách</small></span>
    </RouterLink>

    <nav class="site-nav" aria-label="Điều hướng chính">
      <RouterLink :to="{ path: '/', hash: '#ke-sach' }">Danh mục sách</RouterLink>
      <RouterLink :to="{ path: '/', hash: '#huong-dan-muon' }">Hướng dẫn mượn sách</RouterLink>
    </nav>

    <!-- Các liên kết bên phải thay đổi theo vai trò của tài khoản hiện tại. -->
    <div class="user-nav">
      <RouterLink v-if="isStaff" to="/thu-thu">Bàn thủ thư →</RouterLink>
      <RouterLink v-if="isReader" to="/tai-khoan">Phiếu mượn →</RouterLink>
      <button v-if="auth.user" type="button" class="text-button" @click="signOut">Đăng xuất</button>
      <template v-else>
        <RouterLink to="/dang-nhap">Đăng nhập</RouterLink>
        <RouterLink to="/dang-ky">Đăng ký →</RouterLink>
      </template>
    </div>
  </header>

  <nav v-if="isStaff" class="container staff-nav" aria-label="Quản lý thư viện">
    <RouterLink to="/thu-thu">Mượn &amp; trả</RouterLink>
    <RouterLink to="/thong-ke">Thống kê</RouterLink>
    <RouterLink to="/quan-ly/books">Sách</RouterLink>
    <RouterLink to="/quan-ly/danh-muc">Danh mục thư viện</RouterLink>
    <RouterLink to="/quan-ly/publishers">Nhà xuất bản</RouterLink>
    <RouterLink to="/quan-ly/readers">Độc giả</RouterLink>
    <RouterLink to="/quan-ly/employees">Nhân viên</RouterLink>
    <RouterLink to="/quan-ly/notices">Thông báo</RouterLink>
    <RouterLink to="/quan-ly/reviews">Đánh giá</RouterLink>
  </nav>

  <main class="container">
    <!-- Đổi key khi URL đổi mã sách hoặc mục quản lý để view chạy lại onMounted(). -->
    <RouterView :key="$route.path" />
  </main>

  <footer class="container site-footer">
    <RouterLink to="/">Quí Quí</RouterLink>
    <p>Đồ án CT449</p>
  </footer>
</template>
