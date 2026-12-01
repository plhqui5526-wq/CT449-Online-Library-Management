<script setup>
import { onMounted, reactive, ref } from "vue";
import BookCard from "../components/BookCard.vue";
import BookCover from "../components/BookCover.vue";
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
  <section class="hero" aria-labelledby="hero-title">
    <div class="hero-copy">
      <p class="eyebrow">Ghé lại. Chọn một cuốn.</p>
      <h1 id="hero-title">Có một cuốn sách<br />đang <em>chờ bạn.</em></h1>
      <p class="muted">Một câu chuyện mới, một điều chưa biết,<br />hay chỉ là một khoảng lặng cho riêng mình.</p>
      <a class="text-link" href="#ke-sach">Tìm cuốn sách tiếp theo <span aria-hidden="true">→</span></a>
    </div>

    <!-- Dùng bìa thật của cuốn sách backend chọn làm nổi bật. -->
    <RouterLink v-if="result.featured" class="featured" :to="`/sach/${result.featured._id}`">
      <p class="eyebrow">Trên kệ hôm nay</p>
      <div class="featured-body">
        <BookCover :src="result.featured.AnhBia" :title="result.featured.TenSach" />
        <div>
          <p v-if="result.featured.ChuDe" class="eyebrow">{{ result.featured.ChuDe }}</p>
          <h2>{{ result.featured.TenSach === "Mắt biếc" ? "Những ngày mắt còn biếc." : result.featured.TenSach }}</h2>
          <p class="muted">{{ result.featured.LoiGioiThieu || result.featured.MoTa }}</p>
          <p class="featured-author">{{ result.featured["NguonGoc/TacGia"] }}</p>
        </div>
      </div>
      <span class="featured-link">Mở cuốn sách <span aria-hidden="true">→</span></span>
    </RouterLink>
  </section>

  <section id="ke-sach" class="section-rule" aria-labelledby="catalog-title">
    <header class="section-heading">
      <p class="eyebrow accent">Mục lục thư viện</p>
      <h2 id="catalog-title">Bạn muốn đọc gì hôm nay?</h2>
    </header>

    <!-- Submit tải trang đầu với từ khóa và các bộ lọc đang chọn. -->
    <form @submit.prevent="load()">
      <div class="search-bar">
        <input v-model.trim="filters.q" type="search" aria-label="Tìm sách" placeholder="Tên sách, tác giả, nhà xuất bản hoặc ISBN…" />
        <button type="submit">Tìm sách <span aria-hidden="true">→</span></button>
      </div>

      <div class="filter-row">
        <div class="tabs" aria-label="Kệ sách chủ đề">
          <!-- Chọn kệ và gửi bộ lọc ngay, dùng chính id mà backend trả về. -->
          <button
            v-for="shelf in shelves"
            :key="shelf.id"
            type="button"
            :aria-pressed="filters.shelf === shelf.id"
            @click="filters.shelf = shelf.id; load()"
          >{{ shelf.name }}</button>
        </div>
        <label class="check"><input v-model="filters.available" type="checkbox" @change="load()" /> Chỉ hiện sách còn</label>
      </div>

      <div class="result-bar">
        <p aria-live="polite">{{ result.total }} đầu sách</p>
        <label class="inline-field">Chủ đề
          <select v-model="filters.category" @change="load()">
            <option value="">Tất cả</option>
            <option v-for="category in result.categories" :key="category">{{ category }}</option>
          </select>
        </label>
        <label class="inline-field">Sắp xếp
          <select v-model="filters.sort" @change="load()">
            <option value="title-asc">Tên A đến Z</option>
            <option value="title-desc">Tên Z đến A</option>
            <option value="year-desc">Năm xuất bản mới nhất</option>
            <option value="available-desc">Nhiều quyển còn nhất</option>
          </select>
        </label>
      </div>
    </form>

    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-else-if="!result.data.length" class="empty">Chưa tìm thấy cuốn sách phù hợp.</p>

    <div class="book-grid">
      <BookCard v-for="book in result.data" :key="book._id" :book="book" />
    </div>

    <nav v-if="result.pages > 1" class="actions pager" aria-label="Phân trang">
      <button class="secondary" :disabled="result.page <= 1" @click="load(result.page - 1)">Trang trước</button>
      <span>Trang {{ result.page }} / {{ result.pages }}</span>
      <button class="secondary" :disabled="result.page >= result.pages" @click="load(result.page + 1)">Trang sau</button>
    </nav>
  </section>

  <section id="huong-dan-muon" class="reading-note">
    <strong aria-hidden="true">14</strong>
    <div>
      <p class="eyebrow">Hướng dẫn mượn</p>
      <h2>Hai tuần cho một cuộc gặp mới.</h2>
      <p class="muted">Mỗi lượt mượn có hạn 14 ngày. Bạn có thể mượn tối đa 3 quyển cùng lúc.</p>
    </div>
  </section>
</template>
