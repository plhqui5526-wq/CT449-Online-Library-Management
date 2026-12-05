<script setup>
import { onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import BookCard from "../components/BookCard.vue";
import BookCover from "../components/BookCover.vue";
import { api } from "../services/api.js";
import { auth } from "../services/auth.service.js";

const route = useRoute();
const book = ref(null);
const related = ref([]);
const error = ref("");
const reviews = ref({ total: 0, reviews: [] });
const readerReview = ref(null);
const reviewForm = ref({ Diem: 5, NhanXet: "" });
const favorite = ref(null);

async function loadReviews() {
  const bookId = book.value._id;
  const response = await api.get("/books/" + bookId + "/reviews");
  reviews.value = response.data.data;

  // Chỉ phiên độc giả mới có dữ liệu đánh giá cá nhân.
  if (auth.user?.role === "reader") {
    const personal = await api.get("/me/reviews/" + bookId);
    readerReview.value = personal.data.data;
    const review = readerReview.value.review;
    if (review) reviewForm.value = { Diem: review.Diem, NhanXet: review.NhanXet };
    else reviewForm.value = { Diem: 5, NhanXet: "" };
  }
}

async function loadFavorite() {
  const { data } = await api.get("/me/favorites");
  favorite.value = data.data.some(item => item._id === book.value._id);
}

onMounted(async () => {
  try {
    const response = await api.get("/books/" + route.params.id);
    book.value = response.data.data;
    related.value = response.data.related;
    await loadReviews();
    if (auth.user?.role === "reader") await loadFavorite();
  } catch (e) {
    error.value = e.response?.data?.message || "Không thể tải thông tin sách.";
  }
});

async function saveReview() {
  error.value = "";
  try {
    await api.put("/me/reviews/" + book.value._id, reviewForm.value);
    await loadReviews();
  } catch (e) {
    error.value = e.response?.data?.message || "Không thể cập nhật đánh giá.";
  }
}

async function removeReview() {
  if (!confirm("Xóa đánh giá của bạn về sách này?")) return;
  error.value = "";
  try {
    await api.delete("/me/reviews/" + book.value._id, { data: {} });
    await loadReviews();
  } catch (e) {
    error.value = e.response?.data?.message || "Không thể cập nhật đánh giá.";
  }
}

async function toggleFavorite() {
  const path = "/me/favorites/" + book.value._id;
  error.value = "";
  try {
    if (favorite.value) await api.delete(path, { data: {} });
    else await api.put(path, {});
    await loadFavorite();
  } catch (e) {
    error.value = e.response?.data?.message || "Không thể cập nhật tủ sách.";
  }
}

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
      <button v-if="auth.user?.role === 'reader' && favorite !== null" type="button" class="secondary full-button" @click="toggleFavorite">
        {{ favorite ? "Bỏ lưu sách" : "Lưu sách" }}
      </button>
    </div>
  </article>

  <section v-if="book" class="section-rule" aria-labelledby="reviews-title">
    <header class="section-heading"><h2 id="reviews-title">Đánh giá của bạn đọc</h2></header>
    <p v-if="reviews.total"><strong>{{ reviews.average.toLocaleString("vi-VN", { maximumFractionDigits: 1 }) }}/5 sao</strong> · {{ reviews.total }} đánh giá</p>
    <p v-else class="empty">Chưa có đánh giá công khai.</p>
    <article v-for="item in reviews.reviews" :key="item._id" class="notice">
      <strong>{{ item.Diem }}/5 sao</strong> · {{ new Date(item.NgayDanhGia).toLocaleDateString("vi-VN") }}
      <p v-if="item.NhanXet" class="description">{{ item.NhanXet }}</p>
    </article>
    <form v-if="readerReview?.eligible" class="panel fields" @submit.prevent="saveReview">
      <h3 class="full">{{ readerReview.review ? "Chỉnh sửa đánh giá của bạn" : "Đánh giá sách" }}</h3>
      <p v-if="readerReview.review?.An" class="notice full">Đánh giá đang ẩn. Bạn vẫn có thể chỉnh sửa hoặc xóa.</p>
      <label>Điểm đánh giá
        <select v-model="reviewForm.Diem"><option v-for="score in 5" :key="score" :value="score">{{ score }} sao</option></select>
      </label>
      <label class="full">Nhận xét (không bắt buộc)
        <textarea v-model="reviewForm.NhanXet" rows="3" maxlength="1000"></textarea>
      </label>
      <div class="actions full">
        <button type="submit">Lưu đánh giá</button>
        <button v-if="readerReview.review" type="button" class="secondary" @click="removeReview">Xóa đánh giá</button>
      </div>
    </form>
    <p v-else-if="readerReview" class="muted">Bạn có thể đánh giá sau khi đã mượn và trả đầu sách này.</p>
  </section>

  <section v-if="related.length" class="section-rule related">
    <header class="section-heading">
      <h2>Sách liên quan</h2>
    </header>
    <div class="book-grid">
      <BookCard v-for="item in related" :key="item._id" :book="item" />
    </div>
  </section>
</template>
