<script setup>
import BookCover from "./BookCover.vue";

// Nhận một sách từ danh mục, sách nổi bật hoặc danh sách cùng kệ.
defineProps(["book"]);
</script>

<template>
  <article class="book-card">
    <!-- Dùng _id của MongoDB để mở đúng trang chi tiết. -->
    <RouterLink :to="`/sach/${book._id}`">
      <BookCover :src="book.AnhBia" :title="book.TenSach" />
      <h3>{{ book.TenSach }}</h3>
    </RouterLink>
    <p>{{ book["NguonGoc/TacGia"] }}</p>
    <p>{{ book.SoQuyenCon > 0 ? 'Còn ' + book.SoQuyenCon + ' quyển' : 'Hết sách' }}</p>
  </article>
</template>
