<script setup>
import { computed, onMounted, ref } from "vue";
import { api } from "../services/api.js";

const activity = ref({ requests: [], loans: [] });
const mode = ref("pending");
const query = ref("");
const error = ref("");

// Chia dữ liệu theo trạng thái để số liệu tóm tắt và bảng dùng cùng một danh sách.
const pending = computed(() => activity.value.requests.filter((item) => item.TrangThai === "CHO_XU_LY"));
const borrowing = computed(() => activity.value.loans.filter((item) => !item.ngayTra));
const overdue = computed(() => borrowing.value.filter((item) =>
  item.ngayHenTra && new Date(item.ngayHenTra) < new Date(),
));

const summary = computed(() => [
  { mode: "pending", label: "Cần xem", count: pending.value.length, description: "yêu cầu đang chờ" },
  { mode: "borrowing", label: "Đang lưu hành", count: borrowing.value.length, description: "quyển đang được mượn" },
  { mode: "overdue", label: "Cần nhắc trả", count: overdue.value.length, description: "lượt đã quá hạn" },
]);

const rows = computed(() => {
  let source = pending.value;
  if (mode.value === "borrowing") source = borrowing.value;
  if (mode.value === "overdue") source = overdue.value;
  if (mode.value === "returned") source = activity.value.loans.filter((item) => item.ngayTra);

  // Chỉ tìm theo từ khóa trong nhóm đang mở.
  const search = query.value.trim().toLowerCase();
  return source.filter((item) => {
    const name = [item.DocGia?.HoLot, item.DocGia?.Ten, item.maDocGia, item.Sach?.TenSach, item._id].join(" ");
    return name.toLowerCase().includes(search);
  });
});

async function load() {
  error.value = "";
  try {
    // API của thủ thư trả yêu cầu và lượt mượn của mọi độc giả.
    const { data } = await api.get("/staff/desk");
    activity.value = data.data;
  } catch (e) {
    error.value = e.response?.data?.message || "Không thể tải bàn thủ thư.";
  }
}

async function save(path, body = {}) {
  try {
    // Ba thao tác dùng cùng kiểu POST. Backend xác nhận trước khi làm mới bảng.
    const { data } = await api.post(path, body);
    alert(data.message);
    await load();
  } catch (e) {
    alert(e.response?.data?.message || "Không thể thực hiện thao tác.");
  }
}

function reject(id) {
  // prompt trả null nếu người dùng đóng hộp thoại.
  const reason = prompt("Lý do từ chối yêu cầu");
  if (reason === null) return;
  if (!reason.trim()) {
    alert("Vui lòng nhập lý do từ chối.");
    return;
  }
  save(`/staff/requests/${id}/reject`, { reason });
}

onMounted(load);
</script>

<template>
  <header class="page-heading">
    <p class="eyebrow accent">Mục Lục / Khu vực nhân viên</p>
    <h1>Bàn thủ thư.</h1>
    <p class="muted">Một nơi để theo dõi những cuốn sách đang đi và về.</p>
  </header>

  <p class="notice">Yêu cầu đang chờ chưa giữ chỗ. Chỉ xác nhận giao khi đã đưa sách cho độc giả.</p>

  <!-- Các số liệu lấy từ cùng danh sách dùng cho bảng công việc. -->
  <div class="desk-summary">
    <button v-for="item in summary" :key="item.mode" type="button" :aria-pressed="mode === item.mode" @click="mode = item.mode">
      <span class="eyebrow">{{ item.label }}</span>
      <strong :class="{ accent: item.mode === 'overdue' }">{{ item.count }}</strong>
      <span class="muted">{{ item.description }}</span>
    </button>
    <p>Giao hôm nay,<br /><strong>hẹn lại sau 14 ngày.</strong></p>
  </div>

  <div class="filter-row desk-toolbar">
    <div class="tabs" aria-label="Danh sách công việc">
      <button type="button" :aria-pressed="mode === 'pending'" @click="mode = 'pending'">Yêu cầu chờ</button>
      <button type="button" :aria-pressed="mode === 'borrowing'" @click="mode = 'borrowing'">Đang mượn</button>
      <button type="button" :aria-pressed="mode === 'overdue'" @click="mode = 'overdue'">Quá hạn</button>
      <button type="button" :aria-pressed="mode === 'returned'" @click="mode = 'returned'">Đã trả</button>
    </div>
    <input v-model="query" type="search" aria-label="Tìm độc giả hoặc sách" placeholder="Tìm độc giả hoặc sách…" />
  </div>

  <p v-if="error" class="error" role="alert">{{ error }}</p>
  <p v-else-if="!rows.length" class="empty">Chưa có bản ghi phù hợp.</p>
  <div v-else class="table-scroll">
    <table>
      <thead>
        <tr>
          <th>Độc giả</th><th>Sách</th>
          <template v-if="mode === 'pending'"><th>Ngày gửi</th><th>Sách còn</th></template>
          <template v-else><th>Ngày mượn</th><th>Hạn trả</th><th>Ngày trả</th></template>
          <th>Thao tác</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="item in rows" :key="item._id">
          <td>{{ item.DocGia ? item.DocGia.HoLot + " " + item.DocGia.Ten : item.maDocGia }}</td>
          <td>{{ item.Sach?.TenSach || item.maSach }}</td>
          <template v-if="mode === 'pending'">
            <td>{{ new Date(item.NgayGui).toLocaleDateString("vi-VN") }}</td>
            <td>{{ item.Sach?.SoQuyenCon ?? 0 }}</td>
          </template>
          <template v-else>
            <td>{{ new Date(item.ngayMuon).toLocaleDateString("vi-VN") }}</td>
            <td>{{ item.ngayHenTra ? new Date(item.ngayHenTra).toLocaleDateString("vi-VN") : "Chưa ghi" }}</td>
            <td>{{ item.ngayTra ? new Date(item.ngayTra).toLocaleDateString("vi-VN") : "Chưa trả" }}</td>
          </template>
          <td>
            <div v-if="mode === 'pending'" class="actions">
              <button :disabled="!(item.Sach?.SoQuyenCon > 0)" @click="save(`/staff/requests/${item._id}/handoff`)">Giao sách</button>
              <button class="secondary" @click="reject(item._id)">Từ chối</button>
            </div>
            <button v-else-if="!item.ngayTra" @click="save(`/staff/loans/${item._id}/return`)">Nhận trả</button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
