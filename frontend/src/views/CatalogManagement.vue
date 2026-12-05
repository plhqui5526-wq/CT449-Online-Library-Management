<script setup>
import { computed, onMounted, ref } from "vue";
import { api } from "../services/api.js";

const tabs = {
  areas: "Khu sách", racks: "Kệ vật lý", bins: "Ngăn sách",
  subjects: "Chủ đề nội dung", shelves: "Kệ chủ đề", contributors: "Người đóng góp",
};
const group = ref("areas");
const catalogs = ref({ areas: [], racks: [], bins: [], subjects: [], shelves: [], contributors: [] });
const form = ref(null);
const error = ref("");
const formError = ref("");
const selectedArea = ref("");
const rows = computed(() => {
  if (group.value === "areas") return catalogs.value.areas;
  if (group.value === "racks") return catalogs.value.racks;
  if (group.value === "bins") return catalogs.value.bins;
  if (group.value === "subjects") return catalogs.value.subjects;
  if (group.value === "shelves") return catalogs.value.shelves;
  return catalogs.value.contributors;
});
const racks = computed(() => catalogs.value.racks.filter(row => row.maKhuSach === selectedArea.value));

async function load() {
  try {
    const { data } = await api.get("/staff/catalog");
    catalogs.value = data.data;
  } catch (e) {
    error.value = e.response?.data?.message || "Không thể tải danh mục.";
  }
}

function edit(row = {}) {
  formError.value = "";
  // Khi sửa một ngăn, tìm ngược kệ để ô chọn khu có ngay giá trị đúng.
  const rack = catalogs.value.racks.find(item => item._id === row.maKeSach);
  selectedArea.value = rack?.maKhuSach || "";
  form.value = {
    maKhuSach: "", maKeSach: "", Loai: "ChuaXacDinh",
    DangSuDung: true, DangHienThi: true, ...row,
  };
}

async function save() {
  formError.value = "";
  const body = { ...form.value };
  const id = body._id;
  delete body._id;
  const path = "/staff/catalog/" + group.value;
  try {
    if (id) await api.put(path + "/" + id, body);
    else await api.post(path, body);
    form.value = null;
    await load();
  } catch (e) {
    formError.value = e.response?.data?.message || "Không thể lưu danh mục.";
  }
}

function chooseGroup(key) {
  group.value = key;
  form.value = null;
}

function label(row) {
  if (group.value === "areas") {
    let name = "Khu " + row.MaKhu;
    if (row.TenKhu) name += " · " + row.TenKhu;
    return name;
  }
  if (group.value === "racks" || group.value === "bins") {
    let rack = row;
    if (group.value === "bins") rack = catalogs.value.racks.find(item => item._id === row.maKeSach);
    let position = "Khu — · Kệ —";
    if (rack) {
      const area = catalogs.value.areas.find(item => item._id === rack.maKhuSach);
      if (area) position = "Khu " + area.MaKhu + " · Kệ " + rack.SoKe;
      else position = "Khu — · Kệ " + rack.SoKe;
    }
    if (group.value === "bins") position += " · Ngăn " + row.SoNgan;
    return position;
  }
  return row.TenChuDe || row.TenKe || row.TenHienThi;
}

onMounted(load);
</script>

<template>
  <header class="page-heading"><h1>Danh mục thư viện</h1></header>
  <p v-if="error" class="error" role="alert">{{ error }}</p>
  <div class="tabs section-nav" aria-label="Nhóm danh mục">
    <button v-for="(title, key) in tabs" :key="key" type="button" :aria-pressed="group === key"
      @click="chooseGroup(key)">{{ title }}</button>
  </div>
  <div class="actions manage-toolbar"><button type="button" @click="edit()">Thêm</button></div>

  <form v-if="form" class="panel fields" @submit.prevent="save">
    <h2 class="full">{{ form._id ? "Chỉnh sửa" : "Thêm" }} {{ tabs[group].toLowerCase() }}</h2>
    <template v-if="group === 'areas'">
      <label>Mã khu <input v-model.trim="form.MaKhu" required /></label>
      <label>Tên khu <input v-model.trim="form.TenKhu" /></label>
    </template>
    <template v-else-if="group === 'racks'">
      <label>Khu
        <select v-model="form.maKhuSach" required>
          <option value="" disabled>Chọn khu</option>
          <option v-for="area in catalogs.areas" :key="area._id" :value="area._id">Khu {{ area.MaKhu }}</option>
        </select>
      </label>
      <label>Số kệ <input v-model.number="form.SoKe" type="number" min="1" step="1" required /></label>
    </template>
    <template v-else-if="group === 'bins'">
      <label>Khu
        <select v-model="selectedArea" required @change="form.maKeSach = ''">
          <option value="" disabled>Chọn khu</option>
          <option v-for="area in catalogs.areas" :key="area._id" :value="area._id">Khu {{ area.MaKhu }}</option>
        </select>
      </label>
      <label>Kệ vật lý
        <select v-model="form.maKeSach" required :disabled="!selectedArea">
          <option value="" disabled>Chọn kệ</option>
          <option v-for="rack in racks" :key="rack._id" :value="rack._id">Kệ {{ rack.SoKe }}</option>
        </select>
      </label>
      <label>Số ngăn <input v-model.number="form.SoNgan" type="number" min="1" step="1" required /></label>
    </template>
    <template v-else-if="group === 'subjects'">
      <label>Tên chủ đề <input v-model.trim="form.TenChuDe" required /></label>
      <label class="check"><input v-model="form.DangSuDung" type="checkbox" /> Đang sử dụng</label>
    </template>
    <template v-else-if="group === 'shelves'">
      <label>Mã kệ chủ đề <input v-model.trim="form.MaKe" required :readonly="Boolean(form._id)" placeholder="vi-du" /></label>
      <label>Tên kệ chủ đề <input v-model.trim="form.TenKe" required /></label>
      <label>Ghi chú <input v-model.trim="form.GhiChu" /></label>
      <label class="check"><input v-model="form.DangHienThi" type="checkbox" /> Hiển thị trên website</label>
    </template>
    <template v-else>
      <label>Tên người đóng góp <input v-model.trim="form.TenHienThi" required /></label>
      <label>Loại
        <select v-model="form.Loai">
          <option value="ChuaXacDinh">Chưa xác định</option>
          <option value="CaNhan">Cá nhân</option>
          <option value="ToChuc">Tổ chức</option>
        </select>
      </label>
    </template>
    <p v-if="formError" class="error full" role="alert">{{ formError }}</p>
    <div class="actions full">
      <button type="submit">Lưu</button>
      <button type="button" class="secondary" @click="form = null">Hủy</button>
    </div>
  </form>

  <p v-if="!rows.length" class="empty">Danh mục chưa có dữ liệu.</p>
  <div v-else class="table-scroll">
    <table>
      <thead><tr><th>{{ tabs[group] }}</th><th>Thao tác</th></tr></thead>
      <tbody>
        <tr v-for="row in rows" :key="row._id">
          <td>{{ label(row) }}<p v-if="row.DangSuDung === false || row.DangHienThi === false" class="muted">Đã ngừng hiển thị</p></td>
          <td><button type="button" @click="edit(row)">Sửa</button></td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
