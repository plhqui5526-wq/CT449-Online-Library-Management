<script setup>
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import ReaderFields from "../components/ReaderFields.vue";
import { api } from "../services/api.js";
import { getShelves } from "../services/catalog.service.js";

// Một view dùng bốn nhóm CRUD của backend. key trong App mở lại view khi đổi nhóm.
const kind = useRoute().params.kind;
const titles = { books: "Sách", publishers: "Nhà xuất bản", readers: "Độc giả", employees: "Nhân viên" };
const title = Object.hasOwn(titles, kind) ? titles[kind] : "";
const path = `/staff/${kind}`;

const records = ref([]);
const publishers = ref([]);
const shelves = ref([]);
const form = ref(null);
const query = ref("");
const error = ref("");
const formError = ref("");

function name(row) {
  if (kind === "books") return row.TenSach;
  if (kind === "publishers") return row.TenNXB;
  if (kind === "employees") return row.hoTenNV;
  return row.HoLot + " " + row.Ten;
}

function active(row) {
  // Bốn API dùng các thuộc tính khác nhau để thể hiện một bản ghi còn sử dụng.
  if (kind === "books") return row.DangHienThi;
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

onMounted(async () => {
  if (!title) return;
  await load();
  if (kind !== "books") return;

  try {
    // Chỉ biểu mẫu sách cần danh sách nhà xuất bản và nhãn kệ.
    const { data } = await api.get("/staff/publishers");
    publishers.value = data.data.filter((item) => !item.NgungSuDung);
    shelves.value = (await getShelves()).filter((item) => item.id !== "tat-ca");
  } catch (e) {
    error.value = e.response?.data?.message || "Không thể tải nhà xuất bản hoặc kệ sách.";
  }
});

function edit(row = {}) {
  formError.value = "";

  // Chỉ sao chép trường nhập. _id dùng cho URL PUT và được tách khỏi JSON khi lưu.
  const _id = row._id;
  if (kind === "books") {
    form.value = {
      _id,
      TenSach: row.TenSach || "",
      "NguonGoc/TacGia": row["NguonGoc/TacGia"] || "",
      maNXB: row.maNXB || "",
      NamXuatBan: row.NamXuatBan ?? "",
      DonGia: row.DonGia ?? 0,
      SoQuyen: row.SoQuyen ?? 0,
      ChuDe: row.ChuDe || "",
      NhanKe: [...(row.NhanKe || [])],
      ViTriKe: row.ViTriKe || "",
      AnhBia: row.AnhBia || "",
      MoTa: row.MoTa || "",
    };
  } else if (kind === "publishers") {
    form.value = { _id, TenNXB: row.TenNXB || "", DiaChi: row.DiaChi || "" };
  } else if (kind === "readers") {
    const { HoLot, Ten, NgaySinh, Phai, DiaChi, DienThoai } = row;
    form.value = { _id, HoLot, Ten, NgaySinh: NgaySinh.slice(0, 10), Phai: Phai || "", DiaChi, DienThoai };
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
  // Giữ object form để người dùng sửa lại nếu backend báo lỗi.
  const { _id, ...body } = form.value;
  if (kind === "books" && body.NamXuatBan === "") delete body.NamXuatBan;
  if (kind === "employees" && _id && !body.password) delete body.password;

  try {
    // Có mã thì sửa bản ghi đó; chưa có mã thì yêu cầu backend tạo mới.
    if (_id) {
      await api.put(`${path}/${_id}`, body);
    } else {
      await api.post(path, body);
    }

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
    <p class="eyebrow accent">Mục Lục / Quản lý thư viện</p>
    <h1>{{ title ? title + "." : "Không tìm thấy mục quản lý" }}</h1>
    <p v-if="title" class="muted">Xem và cập nhật thông tin {{ title.toLowerCase() }} trong thư viện.</p>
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

      <!-- v-model.number gửi giá tiền, năm và số lượng dưới dạng số khi ô có giá trị. -->
      <template v-if="kind === 'books'">
        <label>Tên sách <input v-model.trim="form.TenSach" required /></label>
        <label>Nguồn gốc hoặc tác giả <input v-model.trim="form['NguonGoc/TacGia']" required /></label>
        <label>Nhà xuất bản
          <select v-model="form.maNXB" required>
            <option value="" disabled>Chọn nhà xuất bản</option>
            <option v-for="item in publishers" :key="item._id" :value="item._id">{{ item.TenNXB }}</option>
          </select>
        </label>
        <label>Năm xuất bản <input v-model.number="form.NamXuatBan" type="number" min="1" /></label>
        <label>Đơn giá <input v-model.number="form.DonGia" type="number" min="0" required /></label>
        <label>Số quyển <input v-model.number="form.SoQuyen" type="number" min="0" required /></label>
        <label>Chủ đề <input v-model.trim="form.ChuDe" /></label>
        <label>Vị trí kệ <input v-model.trim="form.ViTriKe" /></label>
        <label>Đường dẫn ảnh bìa <input v-model.trim="form.AnhBia" placeholder="/covers/ten-sach.jpg" /></label>
        <label>Mô tả <textarea v-model="form.MoTa" rows="3"></textarea></label>
        <fieldset class="full">
          <legend>Nhãn kệ</legend>
          <label v-for="shelf in shelves" :key="shelf.id" class="check">
            <input v-model="form.NhanKe" type="checkbox" :value="shelf.id" /> {{ shelf.name }}
          </label>
        </fieldset>
      </template>
      <template v-else-if="kind === 'publishers'">
        <label>Tên nhà xuất bản <input v-model.trim="form.TenNXB" required /></label>
        <label>Địa chỉ <input v-model.trim="form.DiaChi" required /></label>
      </template>
      <ReaderFields v-else-if="kind === 'readers'" :form="form" />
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
              <p v-if="!active(row)">Đã ngừng sử dụng</p>
            </td>
            <td v-if="kind === 'books'">Còn {{ row.SoQuyenCon }} / {{ row.SoQuyen }} quyển</td>
            <td v-else-if="kind === 'publishers'">{{ row.DiaChi }}</td>
            <td v-else-if="kind === 'readers'">{{ row.DienThoai }} · {{ row.DiaChi }}</td>
            <td v-else>{{ row.chucVu }} · {{ row.soDienThoai }} · {{ row.diaChi }}</td>
            <td>
              <div v-if="active(row)" class="actions">
                <button @click="edit(row)">Sửa</button>
                <button v-if="kind !== 'employees'" class="secondary" @click="archive(row)">Ngừng sử dụng</button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </template>
</template>
