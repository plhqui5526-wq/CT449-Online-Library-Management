<script setup>
import { onMounted, reactive, ref } from "vue";
import BookCard from "../components/BookCard.vue";
import { browseBooks, getShelves } from "../services/catalog.service.js";

// Các tên trường phải khớp query mà books.service.js của backend đọc.
const filters = reactive({
  q: "",
  shelf: "tat-ca",
  category: "",
  sort: "title-asc",
  available: false,
});

const shelves = ref([]);
const result = ref({ data: [], categories: [], page: 1, pages: 0, total: 0 });
const error = ref("");

async function load(page = 1) {
  // page mặc định là 1 khi mở trang hoặc đổi bộ lọc.
  error.value = "";
  try {
    // Backend lọc, sắp xếp và trả đúng số sách của trang yêu cầu.
    result.value = await browseBooks({ ...filters, page });
  } catch (e) {
    error.value = e.response?.data?.message || "Không thể tải danh mục sách.";
  }
}

onMounted(async () => {
  try {
    // API kệ trả id dùng để lọc và tên để hiển thị trong danh sách chọn.
    shelves.value = await getShelves();
  } catch (e) {
    alert(e.response?.data?.message || "Không thể tải các kệ sách.");
  }

  await load();
});
</script>

<template>
  <section class="intro">
    <div>
      <h1>Danh mục sách</h1>
      <p>Tìm sách theo tên, tác giả, nhà xuất bản hoặc ISBN.</p>
    </div>
    <!-- Chỉ hiện cuốn nổi bật khi API trả về một bản ghi. -->
    <aside v-if="result.featured">
      <h2>Sách nổi bật</h2>
      <BookCard :book="result.featured" />
    </aside>
  </section>

  <!-- Submit đặt lại về trang 1. Các ô nhập lưu đúng tên trường gửi API. -->
  <form class="panel fields" @submit.prevent="load()">
    <label>Tìm kiếm <input v-model.trim="filters.q" type="search" /></label>
    <label>Kệ
      <select v-model="filters.shelf">
        <option v-for="shelf in shelves" :key="shelf.id" :value="shelf.id">{{ shelf.name }}</option>
      </select>
    </label>
    <label>Chủ đề
      <select v-model="filters.category">
        <option value="">Tất cả chủ đề</option>
        <option v-for="category in result.categories" :key="category">{{ category }}</option>
      </select>
    </label>
    <label>Sắp xếp
      <select v-model="filters.sort">
        <option value="title-asc">Tên A đến Z</option>
        <option value="title-desc">Tên Z đến A</option>
        <option value="year-desc">Năm xuất bản mới nhất</option>
        <option value="available-desc">Nhiều quyển còn nhất</option>
      </select>
    </label>
    <label class="check"><input v-model="filters.available" type="checkbox" /> Chỉ hiện sách còn</label>
    <button type="submit">Áp dụng</button>
  </form>

  <p v-if="error" class="error" role="alert">{{ error }}</p>
  <p v-else>{{ result.total }} đầu sách</p>

  <div class="book-grid">
    <BookCard v-for="book in result.data" :key="book._id" :book="book" />
  </div>

  <!-- Dùng page do backend kiểm tra để nút không đi ra ngoài số trang hiện có. -->
  <nav v-if="result.pages > 1" class="actions pager" aria-label="Phân trang">
    <button :disabled="result.page <= 1" @click="load(result.page - 1)">Trang trước</button>
    <span>Trang {{ result.page }} / {{ result.pages }}</span>
    <button :disabled="result.page >= result.pages" @click="load(result.page + 1)">Trang sau</button>
  </nav>
</template>
