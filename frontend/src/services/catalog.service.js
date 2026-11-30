import { api } from "./api.js";

// Gọi API lấy danh sách kệ.
export async function getShelves() {
  const { data } = await api.get("/shelves");

  return data.data;
}

// Lọc danh mục theo tham số tìm kiếm, sắp xếp và chia trang.
export async function browseBooks(filters) {
  const { data } = await api.get("/books", { params: filters });

  return data;
}

// Gọi API lấy chi tiết một cuốn sách theo mã trên URL.
export async function getBook(id, signal) {
  // Chèn mã sách đã mã hóa vào URL chi tiết. signal cho phép BookDetail hủy lần tải cũ khi đổi sách. data lấy JSON gồm sách hiện tại và danh sách gợi ý.
  const { data } = await api.get(`/books/${encodeURIComponent(id)}`, {
    signal,
  });
  // Trả JSON gồm đầu sách và danh sách gợi ý để BookDetail hiển thị.
  return data;
}
