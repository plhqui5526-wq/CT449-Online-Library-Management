<script setup>
import { onMounted, reactive, ref } from "vue";
import BookCard from "../components/BookCard.vue";
import BookCover from "../components/BookCover.vue";
import { api } from "../services/api.js";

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
const newBooks = ref([]);
const notices = ref([]);

async function load(page = 1) {
  // Backend áp dụng bộ lọc và trả về đúng trang được yêu cầu.
  error.value = "";
  try {
    const response = await api.get("/books", {
      params: {
        q: filters.q, shelf: filters.shelf, category: filters.category,
        sort: filters.sort, available: filters.available, page,
      },
    });
    result.value = response.data;
  } catch (e) {
    error.value = e.response?.data?.message || "Không thể tải danh mục sách.";
  }
}

function chooseShelf(id) {
  filters.shelf = id;
  load();
}

onMounted(async () => {
  // Từng mục dùng một endpoint, dữ liệu đã tải vẫn hiển thị nếu mục tiếp theo lỗi.
  try {
    const shelfResponse = await api.get("/shelves");
    shelves.value = shelfResponse.data.data;
    await load();
    if (error.value) return;

    const recentResponse = await api.get("/books", { params: { new: true } });
    newBooks.value = recentResponse.data.data.slice(0, 4);
    const noticeResponse = await api.get("/notices");
    notices.value = noticeResponse.data.data;
  } catch (e) {
    error.value = e.response?.data?.message || "Không thể tải dữ liệu thư viện.";
  }
});
</script>

<template>
  <section class="hero" aria-labelledby="hero-title">
    <div class="hero-copy">
      <h1 id="hero-title">Thư viện Quí Quí</h1>
      <p class="muted">Tra cứu sách, kiểm tra số quyển còn và gửi yêu cầu mượn trực tuyến.</p>
      <a class="text-link" href="#ke-sach">Tìm sách <span aria-hidden="true">→</span></a>
    </div>

    <!-- Dùng bìa thật của cuốn sách backend chọn làm nổi bật. -->
    <RouterLink v-if="result.featured" class="featured" :to="`/sach/${result.featured._id}`">
      <p class="eyebrow">Sách nổi bật</p>
      <div class="featured-body">
        <BookCover :src="result.featured.AnhBia" :title="result.featured.TenSach" />
        <div>
          <p v-if="result.featured.ChuDe" class="eyebrow">{{ result.featured.ChuDe }}</p>
          <h2>{{ result.featured.TenSach }}</h2>
          <p class="featured-author">{{ result.featured["NguonGoc/TacGia"] }}</p>
        </div>
      </div>
      <span class="featured-link">Xem chi tiết <span aria-hidden="true">→</span></span>
    </RouterLink>
  </section>

  <section v-if="notices.length" class="section-rule" aria-labelledby="notice-title">
    <header class="section-heading"><h2 id="notice-title">Thông báo thư viện</h2></header>
    <article v-for="notice in notices" :key="notice._id" class="notice">
      <h3>{{ notice.TieuDe }}</h3>
      <small class="muted">{{ new Date(notice.NgayDang).toLocaleDateString("vi-VN") }}</small>
      <p class="description">{{ notice.NoiDung }}</p>
    </article>
  </section>

  <section v-if="newBooks.length" class="section-rule" aria-labelledby="new-books-title">
    <header class="section-heading"><h2 id="new-books-title">Sách mới bổ sung</h2></header>
    <div class="book-grid">
      <BookCard v-for="book in newBooks" :key="book._id" :book="book" />
    </div>
  </section>

  <section id="ke-sach" class="section-rule" aria-labelledby="catalog-title">
    <header class="section-heading">
      <h2 id="catalog-title">Danh mục sách</h2>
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
            @click="chooseShelf(shelf.id)"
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

  <section id="huong-dan-muon" class="section-rule reading-note" aria-labelledby="guide-title">
    <header class="section-heading"><h2 id="guide-title">Hướng dẫn mượn sách</h2></header>
    <ol>
      <li><strong>Đăng ký và đăng nhập.</strong> Nếu chưa có tài khoản, hãy <RouterLink to="/dang-ky">đăng ký độc giả</RouterLink>. Nếu đã có tài khoản, hãy <RouterLink to="/dang-nhap">đăng nhập</RouterLink> với loại tài khoản “Độc giả”.</li>
      <li><strong>Tìm sách.</strong> Vào <a href="#ke-sach">danh mục sách</a> để tìm theo tên sách, tác giả, nhà xuất bản hoặc ISBN. Có thể chọn kệ, chủ đề và bật “Chỉ hiện sách còn”. Mở chi tiết để xem số quyển còn trên kệ.</li>
      <li><strong>Gửi yêu cầu mượn.</strong> Bấm “Gửi yêu cầu mượn” ở trang chi tiết và vào <RouterLink :to="{ path: '/tai-khoan', hash: '#yeu-cau' }">Phiếu mượn › Yêu cầu mượn</RouterLink> để xem trạng thái. Gửi yêu cầu chưa giữ chỗ và chưa bắt đầu lượt mượn.</li>
      <li><strong>Nhận sách tại thư viện.</strong> Đến quầy để nhân viên kiểm tra yêu cầu và giao sách nếu còn đủ điều kiện. Thời hạn 14 ngày bắt đầu khi nhân viên xác nhận giao sách.</li>
      <li><strong>Theo dõi và gia hạn.</strong> Xem hạn trả trong <RouterLink :to="{ path: '/tai-khoan', hash: '#lich-su' }">Phiếu mượn › Mượn và trả</RouterLink>. Đến quầy khi sách chưa trả, chưa quá hạn và chưa từng gia hạn lượt đó.</li>
      <li><strong>Trả sách.</strong> Mang sách đến quầy để nhân viên nhận sách và ghi ngày trả. Ngày trả và tiền phạt nếu có sẽ xuất hiện trong phiếu mượn.</li>
    </ol>

    <h3>Quy định mượn và trả</h3>
    <ul>
      <li><strong>Số lượng và hạn trả.</strong> Một độc giả được giữ tối đa 3 quyển cùng lúc. Mỗi lượt mượn có hạn 14 ngày và được gia hạn một lần, thêm 7 ngày vào hạn trả đang có.</li>
      <li><strong>Điều kiện gửi yêu cầu.</strong> Tài khoản phải đang hoạt động, chưa đủ 3 quyển, không giữ sách quá hạn và không trong thời gian cấm mượn. Đầu sách phải đang hiển thị và còn quyển. Bạn không thể gửi thêm nếu đã mượn đầu sách đó hoặc có yêu cầu đang chờ cho đầu sách đó.</li>
      <li><strong>Hủy yêu cầu.</strong> Bạn chỉ có thể hủy yêu cầu của mình khi yêu cầu còn chờ xử lý.</li>
      <li><strong>Tiền phạt.</strong> Mỗi ngày quá hạn tính 5.000 đồng, làm tròn lên. Ví dụ, trễ 10 phút tính 1 ngày, trễ 25 giờ tính 2 ngày. Tính từ hạn trả sau gia hạn nếu có đến ngày trả thực tế, hoặc đến thời điểm hiện tại nếu chưa trả.</li>
      <li><strong>Cấm mượn.</strong> Khi trả trễ, bạn bị cấm mượn 3 tháng theo tháng lịch kể từ lúc trả. Nếu có nhiều lượt trả trễ, áp dụng mốc kết thúc muộn nhất. Hết thời hạn cấm, bạn có thể mượn lại khi đáp ứng các điều kiện gửi yêu cầu.</li>
      <li><strong>Thời điểm áp dụng.</strong> Tiền phạt và cấm mượn sau khi trả trễ áp dụng cho các lượt được giao từ 11:37:28 ngày 02/12/2026, giờ Việt Nam.</li>
    </ul>
  </section>
</template>
