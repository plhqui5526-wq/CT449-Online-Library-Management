<script setup>
import { onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import BookCard from "../components/BookCard.vue";
import BookCover from "../components/BookCover.vue";
import { api } from "../services/api.js";
import { auth } from "../services/auth.service.js";
import { getBook } from "../services/catalog.service.js";

const route = useRoute();
const book = ref(null);
const related = ref([]);
const error = ref("");

onMounted(async () => {
  try {
    // App gắn key theo đường dẫn, nên đổi mã sách sẽ mở lại view với id mới.
    const result = await getBook(route.params.id);
    book.value = result.data;
    related.value = result.related;
  } catch (e) {
    error.value = e.response?.data?.message || "Không thể tải thông tin sách.";
  }
});

async function requestBook() {
  try {
    // Gửi mã đầu sách đang mở. Backend lấy độc giả từ cookie và kiểm tra có được mượn không.
    const { data } = await api.post("/me/requests", { maSach: book.value._id });
    alert(data.message);
  } catch (e) {
    alert(e.response?.data?.message || "Không thể gửi yêu cầu mượn.");
  }
}
</script>

<template>
  <RouterLink to="/">Về danh mục</RouterLink>
  <p v-if="error" class="error" role="alert">{{ error }}</p>

  <!-- Đợi có book trước khi đọc các thuộc tính sách. -->
  <article v-if="book" class="detail panel">
    <BookCover :src="book.AnhBia" :title="book.TenSach" />
    <div>
      <h1>{{ book.TenSach }}</h1>
      <p>{{ book["NguonGoc/TacGia"] }}</p>
      <p>{{ book.LoiGioiThieu || book.MoTa }}</p>
      <dl>
        <dt>Nhà xuất bản</dt><dd>{{ book.NhaXuatBan?.TenNXB || "Chưa ghi" }}</dd>
        <dt>Năm xuất bản</dt><dd>{{ book.NamXuatBan || "Chưa ghi" }}</dd>
        <dt>Đơn giá</dt><dd>{{ book.DonGia.toLocaleString("vi-VN") }} đ</dd>
        <dt>Vị trí kệ</dt><dd>{{ book.ViTriKe || "Chưa ghi" }}</dd>
        <dt>Chủ đề</dt><dd>{{ book.ChuDe || "Chưa ghi" }}</dd>
        <dt>Số quyển còn</dt><dd>{{ book.SoQuyenCon }} / {{ book.SoQuyen }}</dd>
        <template v-if="book.ISBN">
          <dt>ISBN</dt><dd>{{ book.ISBN }}</dd>
        </template>
      </dl>

      <button v-if="auth.user?.role === 'reader'" :disabled="book.SoQuyenCon <= 0" @click="requestBook">
        Gửi yêu cầu mượn
      </button>
      <RouterLink v-else-if="!auth.user" to="/dang-nhap">Đăng nhập để mượn sách</RouterLink>
    </div>
  </article>

  <section v-if="related.length">
    <h2>Sách cùng kệ</h2>
    <div class="book-grid">
      <BookCard v-for="item in related" :key="item._id" :book="item" />
    </div>
  </section>
</template>
