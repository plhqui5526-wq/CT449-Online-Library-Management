import { api } from "./api.js";

export async function getShelves() {
  // Backend bọc danh sách kệ trong thuộc tính data của JSON.
  const { data } = await api.get("/shelves");
  return data.data;
}

export async function browseBooks(filters) {
  // Axios chuyển từng trường trong params thành tham số URL, ví dụ ?q=mat+biec&page=1.
  const { data } = await api.get("/books", { params: filters });
  return data;
}

export async function getBook(id) {
  // id lấy từ URL của Vue Router. JSON trả về gồm data là sách và related là các sách cùng kệ.
  const { data } = await api.get(`/books/${id}`);
  return data;
}
