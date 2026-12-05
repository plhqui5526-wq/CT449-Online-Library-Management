<script setup>
import { computed, onMounted, ref } from "vue";
import { api } from "../services/api.js";

const contributorRoles = {
  TacGia: "Tác giả", DongTacGia: "Đồng tác giả", ChuBien: "Chủ biên", DichGia: "Dịch giả",
  BienSoan: "Biên soạn", MinhHoa: "Minh họa", Loi: "Lời", Tranh: "Tranh", ToMau: "Tô màu",
  ChuaXacDinh: "Chưa xác định",
};

const records = ref([]);
const publishers = ref([]);
const catalogs = ref({ areas: [], racks: [], bins: [], subjects: [], shelves: [], contributors: [], roles: [] });
const areaId = ref("");
const rackId = ref("");
const form = ref(null);
const cover = ref(null);
const query = ref("");
const error = ref("");
const formError = ref("");

const racks = computed(() => catalogs.value.racks.filter(row => row.maKhuSach === areaId.value));
const bins = computed(() => catalogs.value.bins.filter(row => row.maKeSach === rackId.value));
const rows = computed(() => {
  const text = query.value.trim().toLowerCase();
  return records.value.filter(row => {
    const searchable = row._id + " " + row.TenSach;
    return searchable.toLowerCase().includes(text);
  });
});

async function loadBooks() {
  error.value = "";
  try {
    const { data } = await api.get("/staff/books");
    records.value = data.data;
  } catch (errorResponse) {
    error.value = errorResponse.response?.data?.message || "Không thể tải danh sách.";
  }
}

async function loadOptions() {
  try {
    const { data } = await api.get("/staff/publishers");
    publishers.value = data.data.filter(item => !item.NgungSuDung);
    const { data: options } = await api.get("/staff/catalog");
    catalogs.value = options.data;
  } catch (errorResponse) {
    error.value = errorResponse.response?.data?.message || "Không thể tải danh mục dùng cho biểu mẫu sách.";
  }
}

onMounted(async () => {
  await loadBooks();
  await loadOptions();
});

function edit(row = {}) {
  formError.value = "";
  cover.value = null;
  // Sách chỉ lưu mã ngăn. Tìm ngược kệ và khu để điền hai ô chọn khi sửa.
  const bin = catalogs.value.bins.find(item => item._id === row.maNganSach);
  const rack = bin && catalogs.value.racks.find(item => item._id === bin.maKeSach);
  areaId.value = rack?.maKhuSach || "";
  rackId.value = rack?._id || "";

  const contributors = [];
  for (const credit of row.DongGopSach || []) {
    const { maNguoiDongGop, VaiTro, LaChinh } = credit;
    contributors.push({ maNguoiDongGop, VaiTro, LaChinh });
  }
  if (!contributors.length) {
    contributors.push({ maNguoiDongGop: "", VaiTro: "ChuaXacDinh", LaChinh: true });
  }

  form.value = {
    _id: row._id,
    TenSach: row.TenSach || "",
    maNXB: row.maNXB || "",
    NamXuatBan: row.NamXuatBan ?? "",
    DonGia: row.DonGia ?? 0,
    SoQuyen: row.SoQuyen ?? 0,
    maChuDeSach: row.maChuDeSach || "",
    NhanKe: [...(row.NhanKe || [])],
    maNganSach: bin?._id || "",
    DongGopSach: contributors,
    AnhBia: row.AnhBia || "",
    MoTa: row.MoTa || "",
  };
}

function changeArea() {
  rackId.value = "";
  form.value.maNganSach = "";
}

function chooseMainContributor(index) {
  const contributors = form.value.DongGopSach;
  for (let i = 0; i < contributors.length; i++) {
    contributors[i].LaChinh = i === index;
  }
}

function addContributor() {
  form.value.DongGopSach.push({ maNguoiDongGop: "", VaiTro: "ChuaXacDinh", LaChinh: false });
}

function removeContributor(index) {
  form.value.DongGopSach.splice(index, 1);
}

async function save() {
  formError.value = "";
  const book = form.value;
  const body = {
    TenSach: book.TenSach,
    maNXB: book.maNXB,
    NamXuatBan: book.NamXuatBan,
    DonGia: book.DonGia,
    SoQuyen: book.SoQuyen,
    maChuDeSach: book.maChuDeSach,
    NhanKe: book.NhanKe,
    maNganSach: book.maNganSach,
    DongGopSach: book.DongGopSach,
    MoTa: book.MoTa,
  };
  if (body.NamXuatBan === "") body.NamXuatBan = null;
  if (!body.maChuDeSach) body.maChuDeSach = null;

  let payload = body;
  if (cover.value) {
    // FormData gửi ảnh và dữ liệu trong một request. JSON giữ đúng kiểu số và mảng.
    payload = new FormData();
    payload.append("book", JSON.stringify(body));
    payload.append("cover", cover.value);
  }

  try {
    if (book._id) await api.put("/staff/books/" + book._id, payload);
    else await api.post("/staff/books", payload);

    form.value = null;
    await loadBooks();
  } catch (errorResponse) {
    formError.value = errorResponse.response?.data?.message || "Không thể lưu thông tin.";
  }
}

async function archive(row) {
  if (!confirm("Ngừng sử dụng " + row.TenSach + "?")) return;

  try {
    const { data } = await api.delete("/staff/books/" + row._id, { data: {} });
    alert(data.message);
    if (form.value?._id === row._id) form.value = null;
    await loadBooks();
  } catch (errorResponse) {
    alert(errorResponse.response?.data?.message || "Không thể ngừng sử dụng.");
  }
}
</script>

<template>
  <header class="page-heading">
    <h1>Sách</h1>
  </header>
  <p v-if="error" class="error" role="alert">{{ error }}</p>
  <div class="actions manage-toolbar">
    <input v-model="query" type="search" aria-label="Tìm bản ghi" placeholder="Tìm theo tên hoặc mã" />
    <button @click="edit()">Thêm</button>
  </div>

  <form v-if="form" class="panel fields" @submit.prevent="save">
    <h2 class="full">{{ form._id ? "Chỉnh sửa" : "Thêm mới" }}</h2>
      <label>Tên sách <input v-model.trim="form.TenSach" required /></label>
      <label>Nhà xuất bản
        <select v-model="form.maNXB" required>
          <option value="" disabled>Chọn nhà xuất bản</option>
          <option v-for="item in publishers" :key="item._id" :value="item._id">{{ item.TenNXB }}</option>
        </select>
      </label>
      <label>Năm xuất bản <input v-model.number="form.NamXuatBan" type="number" min="1" /></label>
      <label>Đơn giá <input v-model.number="form.DonGia" type="number" min="0" required /></label>
      <label>Số quyển <input v-model.number="form.SoQuyen" type="number" min="0" required /></label>
      <label>Chủ đề nội dung
        <select v-model="form.maChuDeSach">
          <option value="">Chưa phân loại</option>
          <option v-for="item in catalogs.subjects" :key="item._id" :value="item._id"
            :disabled="!item.DangSuDung && item._id !== form.maChuDeSach">{{ item.TenChuDe }}</option>
        </select>
      </label>
      <label>Khu sách
        <select v-model="areaId" required @change="changeArea">
          <option value="" disabled>Chọn khu</option>
          <option v-for="item in catalogs.areas" :key="item._id" :value="item._id">Khu {{ item.MaKhu }}</option>
        </select>
      </label>
      <label>Kệ vật lý
        <select v-model="rackId" required :disabled="!areaId" @change="form.maNganSach = ''">
          <option value="" disabled>Chọn kệ</option>
          <option v-for="item in racks" :key="item._id" :value="item._id">Kệ {{ item.SoKe }}</option>
        </select>
      </label>
      <label>Ngăn sách
        <select v-model="form.maNganSach" required :disabled="!rackId">
          <option value="" disabled>Chọn ngăn</option>
          <option v-for="item in bins" :key="item._id" :value="item._id">Ngăn {{ item.SoNgan }}</option>
        </select>
      </label>
      <label>Ảnh bìa JPG/JPEG
        <input type="file" accept=".jpg,.jpeg" @change="cover = $event.target.files[0] || null" />
        <small class="muted">Tối đa 2 MB. Khi sửa, để trống để giữ bìa hiện tại.</small>
        <a v-if="form.AnhBia" :href="form.AnhBia" target="_blank" rel="noopener">Xem ảnh hiện tại</a>
      </label>
      <label>Mô tả <textarea v-model="form.MoTa" rows="3"></textarea></label>
      <fieldset class="full">
        <legend>Kệ chủ đề trên website</legend>
        <label v-for="shelf in catalogs.shelves" :key="shelf._id" class="check">
          <input v-model="form.NhanKe" type="checkbox" :value="shelf.MaKe"
            :disabled="!shelf.DangHienThi && !form.NhanKe.includes(shelf.MaKe)" />
          {{ shelf.TenKe }}{{ shelf.DangHienThi ? "" : " (đang ẩn)" }}
        </label>
      </fieldset>
      <fieldset class="full">
        <legend>Người đóng góp</legend>
        <div v-for="(credit, index) in form.DongGopSach" :key="index" class="fields">
          <label>Người đóng góp
            <select v-model="credit.maNguoiDongGop" required>
              <option value="" disabled>Chọn người đóng góp</option>
              <option v-for="person in catalogs.contributors" :key="person._id" :value="person._id">{{ person.TenHienThi }}</option>
            </select>
          </label>
          <label>Vai trò
            <select v-model="credit.VaiTro" required>
              <option v-for="role in catalogs.roles" :key="role" :value="role">{{ contributorRoles[role] }}</option>
            </select>
          </label>
          <label class="check">
            <input type="radio" name="main-contributor" required :checked="credit.LaChinh"
              @change="chooseMainContributor(index)" />
            Người chính
          </label>
          <button v-if="form.DongGopSach.length > 1" type="button" class="secondary" @click="removeContributor(index)">Bỏ dòng</button>
        </div>
        <button type="button" class="secondary"
          @click="addContributor">Thêm người đóng góp</button>
      </fieldset>
    <p v-if="formError" class="error full" role="alert">{{ formError }}</p>
    <div class="actions full">
      <button type="submit">Lưu</button>
      <button type="button" class="secondary" @click="form = null">Hủy</button>
    </div>
  </form>

  <p v-if="!rows.length" class="empty">Chưa có bản ghi phù hợp.</p>
  <div v-else class="table-scroll">
    <table>
      <thead><tr><th>Sách</th><th>Thông tin</th><th>Thao tác</th></tr></thead>
      <tbody>
        <tr v-for="row in rows" :key="row._id">
          <td>
            <strong>{{ row.TenSach }}</strong>
            <p v-if="!row.DangHienThi">Đã ngừng sử dụng</p>
          </td>
          <td>
            Còn {{ row.SoQuyenCon }} / {{ row.SoQuyen }} quyển
            <p class="muted">{{ row.maNganSach ? row.ViTriKe : "Cần bổ sung ngăn sách" }}</p>
          </td>
          <td>
            <div v-if="row.DangHienThi" class="actions">
              <button @click="edit(row)">Sửa</button>
              <button class="secondary" @click="archive(row)">Ngừng sử dụng</button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
