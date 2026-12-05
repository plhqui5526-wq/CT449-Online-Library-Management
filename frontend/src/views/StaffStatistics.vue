<script setup>
import { onMounted, ref } from "vue";
import { api } from "../services/api.js";

const report = ref(null);
const error = ref("");
const currentLabels = {
  titles: "Đầu sách đang sử dụng",
  copies: "Quyển trong danh mục đang sử dụng",
  readers: "Độc giả đang hoạt động",
  pending: "Yêu cầu đang chờ",
  borrowing: "Quyển đang được mượn",
  overdue: "Lượt mượn quá hạn",
  dueSoon: "Lượt sắp đến hạn trong 72 giờ",
  banned: "Độc giả đang bị cấm mượn",
};

onMounted(async () => {
  try {
    // API tính số liệu ở thời điểm mở trang, gồm cả lượt mượn đã trả.
    const { data } = await api.get("/staff/statistics");
    report.value = data.data;
  } catch (e) {
    error.value = e.response?.data?.message || "Không thể tải số liệu thư viện.";
  }
});
</script>

<template>
  <header class="page-heading">
    <h1>Thống kê thư viện</h1>
  </header>
  <p v-if="error" class="error" role="alert">{{ error }}</p>
  <template v-if="report">
    <section class="section-rule">
      <h2>Hiện tại</h2>
      <dl class="book-facts">
        <div v-for="(label, key) in currentLabels" :key="key">
          <dt>{{ label }}</dt><dd>{{ report.current[key] }}</dd>
        </div>
        <div><dt>Tiền phạt tạm tính của lượt chưa trả</dt><dd>{{ report.openFine.toLocaleString("vi-VN") }} đ</dd></div>
      </dl>
    </section>
    <section class="section-rule">
      <h2>Trong 30 ngày gần nhất</h2>
      <dl class="book-facts">
        <div><dt>Lượt giao sách</dt><dd>{{ report.period.borrowed }}</dd></div>
        <div><dt>Lượt trả sách</dt><dd>{{ report.period.returned }}</dd></div>
        <div><dt>Tiền phạt đã xác định của lượt đã kết thúc</dt><dd>{{ report.period.returnFine.toLocaleString("vi-VN") }} đ</dd></div>
      </dl>
      <h3>Sách được mượn nhiều nhất</h3>
      <p v-if="!report.ranking.length" class="empty">Chưa có lượt mượn trong kỳ.</p>
      <div v-else class="table-scroll">
        <table>
          <thead><tr><th>Hạng</th><th>Sách</th><th>Lượt mượn</th></tr></thead>
          <tbody>
            <tr v-for="(book, index) in report.ranking" :key="book._id">
              <td>{{ index + 1 }}</td><td>{{ book.TenSach }}</td><td>{{ book.count }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </template>
</template>
