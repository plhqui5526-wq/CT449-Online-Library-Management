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
  <RouterLink class="back-link" to="/">← Về danh mục</RouterLink>
  <p v-if="error" class="error" role="alert">{{ error }}</p>

  <!-- Vùng bìa đứng riêng, còn tên sách và thao tác mượn ở cột nội dung. -->
  <article v-if="book" class="detail">
    <BookCover :src="book.AnhBia" :title="book.TenSach" />
    <div class="detail-copy">
      <p v-if="book.ChuDe" class="eyebrow accent">{{ book.ChuDe }}</p>
      <h1>{{ book.TenSach }}</h1>
      <p class="muted">{{ book["NguonGoc/TacGia"] }}</p>

      <div class="detail-stock">
        <span class="stock" :class="{ unavailable: book.SoQuyenCon <= 0 }">
          {{ book.SoQuyenCon > 0 ? "Có thể mượn tại thư viện" : "Tạm hết tại thư viện" }}
        </span>
        <span>{{ book.SoQuyenCon }} / {{ book.SoQuyen }} quyển còn trên kệ</span>
      </div>

      <p class="description">{{ book.LoiGioiThieu || book.MoTa }}</p>
      <dl class="book-facts">
        <div><dt>Nhà xuất bản</dt><dd>{{ book.NhaXuatBan?.TenNXB || "Chưa ghi" }}</dd></div>
        <div><dt>Năm xuất bản</dt><dd>{{ book.NamXuatBan || "Chưa ghi" }}</dd></div>
        <div><dt>Đơn giá</dt><dd>{{ book.DonGia.toLocaleString("vi-VN") }} đ</dd></div>
        <div><dt>Thời hạn mượn</dt><dd>14 ngày / lượt</dd></div>
        <div v-if="book.ISBN"><dt>ISBN</dt><dd>{{ book.ISBN }}</dd></div>
      </dl>

      <p class="notice shelf-location">
        <span class="eyebrow">Tìm sách tại</span>
        <strong>{{ book.ViTriKe || "Chưa ghi vị trí" }}</strong>
      </p>
      <button v-if="auth.user?.role === 'reader'" class="full-button" :disabled="book.SoQuyenCon <= 0" @click="requestBook">
        Gửi yêu cầu mượn
      </button>
      <RouterLink v-else-if="!auth.user" class="button-link full-button" to="/dang-nhap">Đăng nhập để mượn sách</RouterLink>
    </div>
  </article>

  <section v-if="related.length" class="section-rule related">
    <header class="section-heading">
      <p class="eyebrow accent">Cùng một góc đọc</p>
      <h2>Có thể bạn cũng muốn đọc</h2>
    </header>
    <div class="book-grid">
      <BookCard v-for="item in related" :key="item._id" :book="item" />
    </div>
  </section>
</template>
