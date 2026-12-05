<script setup>
import { onMounted, ref } from "vue";
import { api } from "../services/api.js";

const reviews = ref([]);
const error = ref("");

async function loadReviews() {
  try {
    const { data } = await api.get("/staff/reviews");
    reviews.value = data.data;
  } catch (e) {
    error.value = e.response?.data?.message || "Không thể tải đánh giá.";
  }
}

onMounted(loadReviews);

async function changeVisibility(review) {
  const An = !review.An;
  error.value = "";
  try {
    await api.put(`/staff/reviews/${review._id}/visibility`, { An });
    await loadReviews();
  } catch (e) {
    error.value = e.response?.data?.message || "Không thể cập nhật đánh giá.";
  }
}
</script>

<template>
  <header class="page-heading">
    <h1>Đánh giá sách</h1>
    <p class="muted">Khi ẩn, điểm và nhận xét được bỏ khỏi phần công khai.</p>
  </header>
  <p v-if="error" class="error" role="alert">{{ error }}</p>
  <p v-else-if="!reviews.length" class="empty">Chưa có đánh giá.</p>
  <div v-if="reviews.length" class="table-scroll">
    <table>
      <thead><tr><th>Sách</th><th>Độc giả</th><th>Đánh giá</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
      <tbody>
        <tr v-for="item in reviews" :key="item._id">
          <td>{{ item.maSach?.TenSach || "Chưa ghi nhận" }}</td>
          <td>{{ item.maDocGia ? item.maDocGia.HoLot + " " + item.maDocGia.Ten : "Chưa ghi nhận" }}</td>
          <td><strong>{{ item.Diem }}/5 sao</strong><p v-if="item.NhanXet">{{ item.NhanXet }}</p></td>
          <td>{{ item.An ? "Đang ẩn" : "Đang hiển thị" }}</td>
          <td><button type="button" class="secondary" @click="changeVisibility(item)">{{ item.An ? "Hiện" : "Ẩn" }}</button></td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
