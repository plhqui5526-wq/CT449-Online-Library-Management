<script setup>
import { computed, onMounted, ref } from "vue";
import { api } from "../services/api.js";

const activity = ref({ requests: [], loans: [] });
const mode = ref("pending");
const query = ref("");
const error = ref("");
const returnId = ref("");
const condition = ref("BINH_THUONG");
const paid = ref(false);
const conditions = { BINH_THUONG: "Bình thường", HU_HONG: "Hư hỏng", MAT_SACH: "Mất sách" };

// Chia dữ liệu theo trạng thái để số liệu tóm tắt và bảng dùng cùng một danh sách.
const pending = computed(() => activity.value.requests.filter((item) => item.TrangThai === "CHO_XU_LY"));
const borrowing = computed(() => activity.value.loans.filter((item) => !item.ngayTra));
const overdue = computed(() => borrowing.value.filter((item) =>
  item.ngayHenTra && new Date(item.ngayHenTra) < new Date(),
));

const summary = computed(() => [
  { mode: "pending", label: "Yêu cầu chờ", count: pending.value.length },
  { mode: "borrowing", label: "Đang mượn", count: borrowing.value.length },
  { mode: "overdue", label: "Quá hạn", count: overdue.value.length },
]);

const rows = computed(() => {
  let source = pending.value;
  if (mode.value === "borrowing") source = borrowing.value;
  else if (mode.value === "overdue") source = overdue.value;
  else if (mode.value === "returned") source = activity.value.loans.filter((item) => item.ngayTra);

  // Chỉ tìm theo từ khóa trong nhóm đang mở.
  const search = query.value.trim().toLowerCase();
  const matches = [];
  for (const item of source) {
    let fields = item.maDocGia + " " + item._id;
    if (item.DocGia) fields += " " + item.DocGia.HoLot + " " + item.DocGia.Ten;
    if (item.Sach) fields += " " + item.Sach.TenSach;
    if (fields.toLowerCase().includes(search)) matches.push(item);
  }
  return matches;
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
    // Các thao tác bàn thủ thư cùng dùng POST. Sau khi thành công, tải lại bảng.
    const { data } = await api.post(path, body);
    returnId.value = "";
    alert(data.message);
    await load();
  } catch (e) {
    alert(e.response?.data?.message || "Không thể thực hiện thao tác.");
  }
}

function openReturn(id) {
  returnId.value = id;
  condition.value = "BINH_THUONG";
  paid.value = false;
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
    <h1>Bàn thủ thư</h1>
  </header>

  <p class="notice">Yêu cầu đang chờ chưa giữ chỗ. Chỉ xác nhận giao khi đã đưa sách cho độc giả.</p>

  <!-- Các số liệu lấy từ cùng danh sách dùng cho bảng công việc. -->
  <div class="desk-summary">
    <button v-for="item in summary" :key="item.mode" type="button" :aria-pressed="mode === item.mode" @click="mode = item.mode">
      <span class="eyebrow">{{ item.label }}</span>
      <strong :class="{ accent: item.mode === 'overdue' }">{{ item.count }}</strong>
    </button>
  </div>

  <div class="filter-row desk-toolbar">
    <button type="button" class="secondary" :aria-pressed="mode === 'returned'" @click="mode = 'returned'">Đã kết thúc</button>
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
          <template v-else><th>Ngày mượn</th><th>Hạn trả</th><th>Kết thúc lượt</th><th>Nhân viên</th><th>Trễ hạn và tiền phạt</th></template>
          <th>Thao tác</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="item in rows" :key="item._id">
          <td>{{ item.DocGia ? item.DocGia.HoLot + " " + item.DocGia.Ten : item.maDocGia }}</td>
          <td>
            {{ item.Sach?.TenSach || item.maSach }}
            <details v-if="item.YeuCauGoc">
              <summary>Yêu cầu gốc</summary>
              <small>Gửi ngày {{ new Date(item.YeuCauGoc.NgayGui).toLocaleDateString("vi-VN") }} · {{ item.YeuCauGoc._id }}</small>
            </details>
          </td>
          <template v-if="mode === 'pending'">
            <td>{{ new Date(item.NgayGui).toLocaleDateString("vi-VN") }}</td>
            <td>{{ item.Sach?.SoQuyenCon ?? 0 }}</td>
          </template>
          <template v-else>
            <td>{{ new Date(item.ngayMuon).toLocaleDateString("vi-VN") }}</td>
            <td>
              {{ item.ngayHenTra ? new Date(item.ngayHenTra).toLocaleDateString("vi-VN") : "Chưa ghi" }}
              <p v-if="item.soLanGiaHan" class="muted">Đã gia hạn</p>
            </td>
            <td>
              {{ item.ngayTra ? new Date(item.ngayTra).toLocaleDateString("vi-VN") : "Chưa kết thúc" }}
              <p v-if="item.ngayTra">{{ conditions[item.TinhTrangTra] || "Đã trả" }}</p>
            </td>
            <td>
              Giao: {{ item.TenNhanVienGiao || "Chưa ghi nhận" }}
              <p v-if="item.ngayTra">Xử lý: {{ item.TenNhanVienNhan || "Chưa ghi nhận" }}</p>
            </td>
            <td>
              <p v-if="item.soNgayTre">Trễ {{ item.soNgayTre }} ngày</p>
              {{ item.tienPhat.toLocaleString("vi-VN") }} đ
              <p v-if="item.tienPhat" class="muted">
                {{ item.ngayTra ? (item.DaDongPhat ? "Đã thu" : "Chưa thu") : "Tạm tính" }}
              </p>
            </td>
          </template>
          <td>
            <div v-if="mode === 'pending'" class="actions">
              <button :disabled="!(item.Sach?.SoQuyenCon > 0)" @click="save(`/staff/requests/${item._id}/handoff`)">Giao sách</button>
              <button class="secondary" @click="reject(item._id)">Từ chối</button>
            </div>
            <form v-else-if="!item.ngayTra && returnId === item._id"
              @submit.prevent="save(`/staff/loans/${item._id}/return`, { TinhTrangTra: condition, DaDongPhat: paid })">
              <label>
                Tình trạng sách
                <select v-model="condition">
                  <option v-for="(label, value) in conditions" :key="value" :value="value">{{ label }}</option>
                </select>
              </label>
              <label><input v-model="paid" type="checkbox" /> Đã thu tiền phạt</label>
              <div class="actions">
                <button type="submit">Xác nhận</button>
                <button type="button" class="secondary" @click="returnId = ''">Hủy</button>
              </div>
            </form>
            <div v-else-if="!item.ngayTra" class="actions">
              <button @click="openReturn(item._id)">Xử lý trả sách</button>
              <button v-if="item.CoTheGiaHan" class="secondary" @click="save(`/staff/loans/${item._id}/renew`)">Gia hạn</button>
            </div>
            <button v-else-if="item.tienPhat > 0 && !item.DaDongPhat" class="secondary"
              @click="save(`/staff/loans/${item._id}/fine-paid`)">Xác nhận đã thu</button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
