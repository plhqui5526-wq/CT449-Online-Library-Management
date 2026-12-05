<script setup>
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import ReaderFields from "../components/ReaderFields.vue";
import { api } from "../services/api.js";

// Các danh mục dùng chung bảng và biểu mẫu. key trong App mở lại view khi đổi nhóm.
const kind = useRoute().params.kind;
let title = "";
let path = "";
if (kind === "publishers") {
  title = "Nhà xuất bản";
  path = "/staff/publishers";
} else if (kind === "readers") {
  title = "Độc giả";
  path = "/staff/readers";
} else if (kind === "employees") {
  title = "Nhân viên";
  path = "/staff/employees";
} else if (kind === "notices") {
  title = "Thông báo";
  path = "/staff/notices";
}

const records = ref([]);
const form = ref(null);
const query = ref("");
const error = ref("");
const formError = ref("");

function name(row) {
  if (kind === "publishers") return row.TenNXB;
  if (kind === "employees") return row.hoTenNV;
  if (kind === "notices") return row.TieuDe;
  return row.HoLot + " " + row.Ten;
}

function active(row) {
  // Sách và thông báo cùng dùng cờ hiển thị, mỗi bản ghi có thể tra cứu từ màn quản lý.
  if (kind === "notices") return row.DangHienThi;
  if (kind === "publishers") return !row.NgungSuDung;
  if (kind === "readers") return row.HoatDong;
  return true;
}

const rows = computed(() => {
  // Bộ lọc chỉ áp dụng cho bảng đã tải, theo mã, tên hoặc tên đăng nhập.
  const text = query.value.trim().toLowerCase();
  return records.value.filter((row) => {
    return [row._id, name(row), row.usernameNV, row.TenDangNhap].join(" ").toLowerCase().includes(text);
  });
});

async function load() {
  error.value = "";
  try {
    const { data } = await api.get(path);
    records.value = data.data;
  } catch (e) {
    error.value = e.response?.data?.message || "Không thể tải danh sách.";
  }
}

onMounted(() => {
  if (title) load();
});

function edit(row = {}) {
  formError.value = "";

  // Chỉ sao chép trường nhập. _id dùng cho URL PUT và được tách khỏi JSON khi lưu.
  const _id = row._id;
  if (kind === "publishers") {
    form.value = { _id, TenNXB: row.TenNXB || "", DiaChi: row.DiaChi || "" };
  } else if (kind === "readers") {
    const { HoLot, Ten, NgaySinh, Phai, DiaChi, DienThoai } = row;
    form.value = { _id, HoLot, Ten, NgaySinh: NgaySinh.slice(0, 10), Phai: Phai || "", DiaChi, DienThoai };
  } else if (kind === "notices") {
    form.value = { _id, TieuDe: row.TieuDe || "", NoiDung: row.NoiDung || "", DangHienThi: row.DangHienThi ?? true };
  } else {
    form.value = {
      _id,
      hoTenNV: row.hoTenNV || "",
      usernameNV: row.usernameNV || "",
      chucVu: row.chucVu || "",
      diaChi: row.diaChi || "",
      soDienThoai: row.soDienThoai || "",
      password: "",
    };
  }
}

async function save() {
  formError.value = "";
  const body = { ...form.value };
  const id = body._id;
  delete body._id;
  if (kind === "employees" && id && !body.password) delete body.password;

  try {
    if (id) await api.put(path + "/" + id, body);
    else await api.post(path, body);

    form.value = null;
    await load();
  } catch (e) {
    formError.value = e.response?.data?.message || "Không thể lưu thông tin.";
  }
}

async function archive(row) {
  if (!confirm("Ngừng sử dụng " + name(row) + "?")) return;

  try {
    // DELETE của dự án chỉ ngừng sử dụng, backend vẫn giữ dữ liệu và lịch sử.
    const { data } = await api.delete(`${path}/${row._id}`, { data: {} });
    alert(data.message);
    if (form.value?._id === row._id) form.value = null;
    await load();
  } catch (e) {
    alert(e.response?.data?.message || "Không thể ngừng sử dụng.");
  }
}
</script>

<template>
  <header class="page-heading">
    <h1>{{ title || "Không tìm thấy mục quản lý" }}</h1>
  </header>

  <template v-if="title">
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <div class="actions manage-toolbar">
      <input v-model="query" type="search" aria-label="Tìm bản ghi" placeholder="Tìm theo tên hoặc mã" />
      <!-- Độc giả do chính người dùng đăng ký, thủ thư chỉ chỉnh hồ sơ hiện có. -->
      <button v-if="kind !== 'readers'" @click="edit()">Thêm</button>
    </div>

    <form v-if="form" class="panel fields" @submit.prevent="save">
      <h2 class="full">{{ form._id ? "Chỉnh sửa" : "Thêm mới" }}</h2>

      <template v-if="kind === 'publishers'">
        <label>Tên nhà xuất bản <input v-model.trim="form.TenNXB" required /></label>
        <label>Địa chỉ <input v-model.trim="form.DiaChi" required /></label>
      </template>
      <ReaderFields v-else-if="kind === 'readers'" :form="form" />
      <template v-else-if="kind === 'notices'">
        <label class="full">Tiêu đề <input v-model.trim="form.TieuDe" maxlength="150" required /></label>
        <label class="full">Nội dung <textarea v-model.trim="form.NoiDung" maxlength="4000" rows="4" required></textarea></label>
        <label class="check"><input v-model="form.DangHienThi" type="checkbox" /> Hiển thị trên trang chủ</label>
      </template>
      <template v-else>
        <label>Họ và tên <input v-model.trim="form.hoTenNV" required /></label>
        <label>Tên đăng nhập <input v-model.trim="form.usernameNV" required /></label>
        <label>Chức vụ <input v-model.trim="form.chucVu" required /></label>
        <label>Địa chỉ <input v-model.trim="form.diaChi" required /></label>
        <label>Điện thoại <input v-model.trim="form.soDienThoai" type="tel" required /></label>
        <!-- Khi sửa hồ sơ, có thể để trống để giữ mật khẩu cũ. -->
        <label>{{ form._id ? "Mật khẩu mới (tùy chọn)" : "Mật khẩu" }}
          <input v-model="form.password" type="password" autocomplete="new-password" :required="!form._id" />
        </label>
      </template>

      <p v-if="formError" class="error full" role="alert">{{ formError }}</p>
      <div class="actions full">
        <button type="submit">Lưu</button>
        <button type="button" class="secondary" @click="form = null">Hủy</button>
      </div>
    </form>

    <p v-if="!rows.length" class="empty">Chưa có bản ghi phù hợp.</p>
    <div v-else class="table-scroll">
      <table>
        <thead><tr><th>{{ title }}</th><th>Thông tin</th><th>Thao tác</th></tr></thead>
        <tbody>
          <tr v-for="row in rows" :key="row._id">
            <td>
              <strong>{{ name(row) }}</strong>
              <p v-if="!active(row)">{{ kind === "notices" ? "Đang ẩn" : "Đã ngừng sử dụng" }}</p>
            </td>
            <td v-if="kind === 'publishers'">{{ row.DiaChi }}</td>
            <td v-else-if="kind === 'readers'">{{ row.DienThoai }} · {{ row.DiaChi }}</td>
            <td v-else-if="kind === 'notices'">
              {{ new Date(row.NgayDang).toLocaleDateString("vi-VN") }} · {{ row.maNhanVienDang?.hoTenNV || "Chưa ghi nhận" }}
            </td>
            <td v-else>{{ row.chucVu }} · {{ row.soDienThoai }} · {{ row.diaChi }}</td>
            <td>
              <div v-if="kind === 'notices' || active(row)" class="actions">
                <button @click="edit(row)">Sửa</button>
                <button v-if="kind !== 'employees' && kind !== 'notices'" class="secondary" @click="archive(row)">Ngừng sử dụng</button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </template>
</template>
