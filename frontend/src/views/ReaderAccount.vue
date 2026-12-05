<script setup>
import { onMounted, ref } from "vue";
import BookCard from "../components/BookCard.vue";
import ReaderFields from "../components/ReaderFields.vue";
import { api } from "../services/api.js";

const profile = ref(null);
const activity = ref({ requests: [], loans: [] });
const error = ref("");
const favorites = ref([]);
const favoritesError = ref("");
const conditions = { BINH_THUONG: "Bình thường", HU_HONG: "Hư hỏng", MAT_SACH: "Mất sách" };

// Đổi mã trạng thái lưu trong MongoDB thành nhãn dễ đọc trên trang.
const status = {
  CHO_XU_LY: "Đang chờ",
  DA_THUC_HIEN: "Đã giao sách",
  DA_HUY: "Đã hủy",
  TU_CHOI: "Đã từ chối",
};

async function loadAccount() {
  try {
    const { data } = await api.get("/me/profile");
    const { HoLot, Ten, NgaySinh, Phai, DiaChi, DienThoai } = data.data;
    // Ô date nhận năm-tháng-ngày, nên lấy 10 ký tự đầu của ngày ISO.
    profile.value = { HoLot, Ten, NgaySinh: NgaySinh.slice(0, 10), Phai: Phai || "", DiaChi, DienThoai };
    await loadActivity();
  } catch (e) {
    error.value = e.response?.data?.message || "Không thể tải tài khoản.";
  }
}

async function loadFavorites() {
  try {
    const { data } = await api.get("/me/favorites");
    favorites.value = data.data;
  } catch (e) {
    favoritesError.value = e.response?.data?.message || "Không thể tải tủ sách.";
  }
}

onMounted(async () => {
  await loadAccount();
  if (profile.value) await loadFavorites();
});

async function removeFavorite(bookId) {
  favoritesError.value = "";
  try {
    await api.delete(`/me/favorites/${bookId}`, { data: {} });
    await loadFavorites();
  } catch (e) {
    favoritesError.value = e.response?.data?.message || "Không thể bỏ lưu sách.";
  }
}

async function loadActivity() {
  // Danh sách chỉ chứa hoạt động của độc giả nhận diện từ cookie.
  const { data } = await api.get("/me/activity");
  activity.value = data.data;
}

async function saveProfile() {
  try {
    // Gửi các trường người dùng vừa nhập. Backend kiểm tra và lưu hồ sơ.
    const { data } = await api.put("/me/profile", profile.value);
    alert(data.message);
  } catch (e) {
    alert(e.response?.data?.message || "Không thể lưu hồ sơ.");
  }
}

async function cancelRequest(id) {
  if (!confirm("Hủy yêu cầu mượn này?")) return;
  try {
    // Chỉ cần mã yêu cầu trên URL. Object rỗng giữ POST ở định dạng JSON.
    const { data } = await api.post(`/me/requests/${id}/cancel`, {});
    alert(data.message);
    await loadActivity();
  } catch (e) {
    alert(e.response?.data?.message || "Không thể cập nhật yêu cầu.");
  }
}
</script>

<template>
  <header class="page-heading">
    <h1>Tài khoản độc giả</h1>
  </header>
  <p v-if="error" class="error" role="alert">{{ error }}</p>
  <p v-if="activity.camMuonDenNgay" class="notice">
    Bạn đang bị cấm mượn do trả sách trễ. Thời hạn kết thúc
    <strong>{{ new Date(activity.camMuonDenNgay).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) }}</strong>.
  </p>

  <nav v-if="profile" class="tabs section-nav" aria-label="Phiếu mượn">
    <RouterLink :to="{ path: '/tai-khoan', hash: '#yeu-cau' }">Yêu cầu mượn</RouterLink>
    <RouterLink :to="{ path: '/tai-khoan', hash: '#lich-su' }">Mượn và trả</RouterLink>
    <RouterLink :to="{ path: '/tai-khoan', hash: '#ho-so' }">Thông tin bạn đọc</RouterLink>
    <RouterLink :to="{ path: '/tai-khoan', hash: '#tu-sach' }">Sách yêu thích</RouterLink>
  </nav>

  <form v-if="profile" id="ho-so" class="panel fields" @submit.prevent="saveProfile">
    <h2 class="full">Thông tin bạn đọc</h2>
    <ReaderFields :form="profile" />
    <button type="submit">Lưu hồ sơ</button>
  </form>

  <section v-if="profile" id="yeu-cau" class="section-rule">
    <header class="section-heading"><h2>Yêu cầu mượn</h2></header>
    <p v-if="!activity.requests.length" class="empty">Chưa có yêu cầu mượn.</p>
    <div v-else class="table-scroll">
      <table>
        <thead><tr><th>Sách</th><th>Ngày gửi</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
        <tbody>
          <tr v-for="item in activity.requests" :key="item._id">
            <td>{{ item.Sach?.TenSach || item.maSach }}</td>
            <td>{{ new Date(item.NgayGui).toLocaleDateString("vi-VN") }}</td>
            <td>{{ status[item.TrangThai] }}<p v-if="item.LyDoTuChoi">{{ item.LyDoTuChoi }}</p></td>
            <td><button v-if="item.TrangThai === 'CHO_XU_LY'" @click="cancelRequest(item._id)">Hủy</button></td>
          </tr>
        </tbody>
      </table>
    </div>

  </section>

  <section v-if="profile" id="lich-su" class="section-rule">
    <header class="section-heading"><h2>Lịch sử mượn và trả</h2></header>
    <p v-if="!activity.loans.length" class="empty">Chưa có lượt mượn.</p>
    <div v-else class="table-scroll">
      <table>
        <thead><tr><th>Sách</th><th>Ngày mượn</th><th>Hạn trả</th><th>Kết thúc lượt</th><th>Trễ hạn và tiền phạt</th></tr></thead>
        <tbody>
          <tr v-for="loan in activity.loans" :key="loan._id">
            <td>{{ loan.Sach?.TenSach || loan.maSach }}</td>
            <td>{{ new Date(loan.ngayMuon).toLocaleDateString("vi-VN") }}</td>
            <td>
              {{ loan.ngayHenTra ? new Date(loan.ngayHenTra).toLocaleDateString("vi-VN") : "Chưa ghi" }}
              <p v-if="loan.soLanGiaHan" class="muted">Đã gia hạn</p>
              <strong v-if="!loan.ngayTra && loan.ngayHenTra && new Date(loan.ngayHenTra) < new Date()" class="error">Quá hạn</strong>
            </td>
            <td>
              {{ loan.ngayTra ? new Date(loan.ngayTra).toLocaleDateString("vi-VN") : "Chưa kết thúc" }}
              <p v-if="loan.ngayTra">{{ conditions[loan.TinhTrangTra] || "Đã trả" }}</p>
            </td>
            <td>
              <p v-if="loan.soNgayTre">Trễ {{ loan.soNgayTre }} ngày</p>
              {{ loan.tienPhat.toLocaleString("vi-VN") }} đ
              <p v-if="loan.tienPhat" class="muted">
                {{ loan.ngayTra ? (loan.DaDongPhat ? "Đã đóng" : "Chưa đóng") : "Tạm tính" }}
              </p>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
  <section v-if="profile" id="tu-sach" class="section-rule">
    <header class="section-heading"><h2>Sách yêu thích</h2></header>
    <p v-if="favoritesError" class="error" role="alert">{{ favoritesError }}</p>
    <p v-else-if="!favorites.length" class="empty">Bạn chưa lưu sách nào.</p>
    <div v-if="favorites.length" class="book-grid">
      <div v-for="book in favorites" :key="book._id">
        <BookCard :book="book" />
        <button type="button" class="secondary" @click="removeFavorite(book._id)">Bỏ lưu</button>
      </div>
    </div>
  </section>
</template>
