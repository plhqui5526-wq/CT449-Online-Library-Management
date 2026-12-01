<script setup>
import { computed, onMounted, ref } from "vue";
import { api } from "../services/api.js";

const activity = ref({ requests: [], loans: [] });
const mode = ref("pending");
const query = ref("");
const error = ref("");

const rows = computed(() => {
  // Chọn yêu cầu chờ, lượt đang mượn, quá hạn hoặc đã trả tùy mục người dùng đang xem.
  const search = query.value.trim().toLowerCase();
  const source = mode.value === "pending" ? activity.value.requests : activity.value.loans;
  return source.filter((item) => {
    if (mode.value === "pending" && item.TrangThai !== "CHO_XU_LY") return false;
    if ((mode.value === "borrowing" || mode.value === "overdue") && item.ngayTra) return false;
    if (mode.value === "returned" && !item.ngayTra) return false;
    if (mode.value === "overdue" && (!item.ngayHenTra || new Date(item.ngayHenTra) >= new Date())) return false;

    // Tìm theo mã, tên độc giả hoặc tên sách trong bảng đang mở.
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
  <h1>Bàn thủ thư</h1>
  <div class="panel fields">
    <label>Danh sách
      <select v-model="mode">
        <option value="pending">Yêu cầu chờ</option>
        <option value="borrowing">Đang mượn</option>
        <option value="overdue">Quá hạn</option>
        <option value="returned">Đã trả</option>
      </select>
    </label>
    <label>Tìm độc giả hoặc sách <input v-model="query" type="search" /></label>
  </div>

  <p v-if="error" class="error" role="alert">{{ error }}</p>
  <p v-else-if="!rows.length">Chưa có bản ghi phù hợp.</p>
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
