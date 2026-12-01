const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const { connectDB } = require("../config/database.js");
const books = require("../data/catalog-books.json");
const NhanVien = require("../models/NhanVien.js");
const NhaXuatBan = require("../models/NhaXuatBan.js");
const Sach = require("../models/Sach.js");

async function seed() {
  const password = process.env.DEMO_STAFF_PASSWORD;

  if (!password?.trim()) {
    throw new Error(
      "Hãy đặt DEMO_STAFF_PASSWORD trong .env trước khi chạy seed.",
    );
  }

  try {
    await connectDB();

    const publisherIds = {};
    for (const publisher of [
      { TenNXB: "NXB Trẻ", DiaChi: "TP. Hồ Chí Minh" },
      { TenNXB: "NXB Kim Đồng", DiaChi: "Hà Nội" },
    ]) {
      // create() ghi một document mới và trả về document có _id.
      const saved = await NhaXuatBan.create(publisher);

      publisherIds[publisher.TenNXB] = saved._id;
    }

    for (const source of books) {
      const { TenNXB, ...book } = source;

      await Sach.create({ ...book, maNXB: publisherIds[TenNXB] });
    }

    await NhanVien.create({
      usernameNV: "nv_demo",
      hoTenNV: "Thủ thư Mục Lục",
      chucVu: "Thủ thư",
      diaChi: "Cần Thơ",
      soDienThoai: "0947902065", // Dùng chuỗi để giữ các chữ số 0 ở đầu.
      passwordNV: await bcrypt.hash(password, 12),
    });

    console.log(
      `Đã tạo ${books.length} đầu sách, 2 nhà xuất bản và tài khoản nv_demo.`,
    );
  } finally {
    await mongoose.disconnect();
  }
}

seed().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
