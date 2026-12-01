<script setup>
import BookCover from "./BookCover.vue";

// Nhận một sách từ danh mục, sách nổi bật hoặc danh sách cùng kệ.
defineProps(["book"]);
</script>

<template>
  <article class="book-card">
    <!-- Bìa và tiêu đề cùng mở một đường dẫn chi tiết sách. -->
    <RouterLink :to="`/sach/${book._id}`">
      <BookCover :src="book.AnhBia" :title="book.TenSach" />
      <p v-if="book.ChuDe" class="eyebrow">{{ book.ChuDe }}</p>
      <h3>{{ book.TenSach }}</h3>
    </RouterLink>
    <p class="muted">{{ book["NguonGoc/TacGia"] }}</p>
    <p class="stock" :class="{ unavailable: book.SoQuyenCon <= 0 }">
      {{ book.SoQuyenCon > 0 ? "Còn " + book.SoQuyenCon + " quyển" : "Tạm hết tại thư viện" }}
    </p>
  </article>
</template>
