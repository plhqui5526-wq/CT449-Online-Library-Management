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
  <div class="announcement">Một khoảng yên cho những trang sách</div>
  <header class="site-header container">
    <!-- Dấu ba gáy sách dùng CSS và trang trí cạnh tên thư viện. -->
    <RouterLink class="brand" to="/">
      <span class="brand-mark" aria-hidden="true"></span>
      <span>Mục Lục<small>Thư viện sách</small></span>
    </RouterLink>

    <nav class="site-nav" aria-label="Điều hướng chính">
      <RouterLink class="explore" to="/">Khám phá</RouterLink>
      <RouterLink :to="{ path: '/', hash: '#ke-sach' }">Kệ sách chủ đề</RouterLink>
      <RouterLink :to="{ path: '/', hash: '#huong-dan-muon' }">Hướng dẫn mượn</RouterLink>
    </nav>

    <!-- Các liên kết bên phải thay đổi theo vai trò của tài khoản hiện tại. -->
    <div class="user-nav">
      <RouterLink v-if="auth.user?.role === 'staff'" to="/thu-thu">Bàn thủ thư →</RouterLink>
      <RouterLink v-if="auth.user?.role === 'reader'" to="/tai-khoan">Phiếu mượn →</RouterLink>
      <button v-if="auth.user" type="button" class="text-button" @click="signOut">Đăng xuất</button>
      <template v-else>
        <RouterLink to="/dang-nhap">Đăng nhập</RouterLink>
        <RouterLink to="/dang-ky">Đăng ký →</RouterLink>
      </template>
    </div>
  </header>

  <nav v-if="auth.user?.role === 'staff'" class="container staff-nav" aria-label="Quản lý thư viện">
    <RouterLink to="/thong-ke">Thống kê</RouterLink>
    <RouterLink to="/thu-thu">Mượn &amp; trả</RouterLink>
    <RouterLink to="/quan-ly/books">Sách</RouterLink>
    <RouterLink to="/quan-ly/publishers">Nhà xuất bản</RouterLink>
    <RouterLink to="/quan-ly/readers">Độc giả</RouterLink>
    <RouterLink to="/quan-ly/employees">Nhân viên</RouterLink>
  </nav>

  <main class="container">
    <!-- Đổi key khi URL đổi mã sách hoặc mục quản lý để view chạy lại onMounted(). -->
    <RouterView :key="$route.path" />
  </main>

  <footer class="container site-footer">
    <div>
      <RouterLink to="/">Mục Lục</RouterLink>
      <p>Mở một cuốn sách. Đi thêm một đoạn đường.</p>
    </div>
    <p>Đồ án CT449 · Thư viện sách</p>
  </footer>
</template>
