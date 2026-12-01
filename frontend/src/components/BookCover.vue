<script setup>
import { ref } from "vue";

// Dùng đường dẫn ảnh thật do API trả. Tên sách làm nội dung thay thế của ảnh.
defineProps(["src", "title"]);

// Khi trình duyệt không tải được ảnh, hiện một thông báo trong khung bìa.
const failed = ref(false);
</script>

<template>
  <div class="cover">
    <img v-if="src && !failed" :src="src" :alt="'Bìa ' + title" @error="failed = true" />
    <span v-else>Chưa có ảnh bìa</span>
  </div>
</template>
