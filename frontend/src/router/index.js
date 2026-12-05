import { createRouter, createWebHistory } from "vue-router";
import HomeView from "../views/HomeView.vue";
import BookDetail from "../views/BookDetail.vue";
import Auth from "../views/Auth.vue";
import ReaderAccount from "../views/ReaderAccount.vue";
import StaffDesk from "../views/StaffDesk.vue";
import StaffStatistics from "../views/StaffStatistics.vue";
import StaffReviews from "../views/StaffReviews.vue";
import BookManagement from "../views/BookManagement.vue";
import Management from "../views/Management.vue";
import CatalogManagement from "../views/CatalogManagement.vue";
import { auth } from "../services/auth.service.js";

const router = createRouter({
  history: createWebHistory(),
  // Cuộn đến đúng mục khi điều hướng đi kèm dấu #.
  scrollBehavior(to) {
    if (to.hash) return { el: to.hash };
    return { top: 0 };
  },
  routes: [
    { path: "/", component: HomeView },
    { path: "/sach/:id", component: BookDetail },
    { path: "/dang-nhap", component: Auth },
    { path: "/dang-ky", component: Auth },
    { path: "/tai-khoan", component: ReaderAccount, meta: { role: "reader" } },
    { path: "/thu-thu", component: StaffDesk, meta: { role: "staff" } },
    { path: "/thong-ke", component: StaffStatistics, meta: { role: "staff" } },
    { path: "/quan-ly/reviews", component: StaffReviews, meta: { role: "staff" } },
    { path: "/quan-ly/danh-muc", component: CatalogManagement, meta: { role: "staff" } },
    { path: "/quan-ly/books", component: BookManagement, meta: { role: "staff" } },
    { path: "/quan-ly/:kind", component: Management, meta: { role: "staff" } },
  ],
});

router.beforeEach((to) => {
  // Các trang quản lý hoặc tài khoản cần đúng vai trò. API vẫn kiểm tra quyền ở backend.
  const role = to.meta.role;
  if (!role) return;
  if (!auth.user) return { path: "/dang-nhap", query: { role } };
  if (auth.user.role !== role) return "/";
});

export default router;
