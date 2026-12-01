<script setup>
// Ba biểu mẫu truyền object cần sửa. v-model đưa dữ liệu từ ô nhập vào object đó.
defineProps(["form"]);
</script>

<template>
  <label>Họ lót <input v-model.trim="form.HoLot" required /></label>
  <label>Tên <input v-model.trim="form.Ten" required /></label>
  <label>Ngày sinh <input v-model="form.NgaySinh" type="date" required /></label>
  <label>Phái
    <select v-model="form.Phai">
      <option value="">Không khai báo</option>
      <option>Nam</option>
      <option>Nữ</option>
      <option>Khác</option>
    </select>
  </label>
  <!-- Kiểu tel vẫn trả chuỗi để giữ chữ số 0 ở đầu. -->
  <label>Điện thoại <input v-model.trim="form.DienThoai" type="tel" required /></label>
  <label>Địa chỉ <input v-model.trim="form.DiaChi" required /></label>
</template>
