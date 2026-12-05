const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const { connectDB } = require("../config/database.js");
const sample = require("../data/seed-catalog.json");
const KhuSach = require("../models/KhuSach.js");
const KeSach = require("../models/KeSach.js");
const NganSach = require("../models/NganSach.js");
const ChuDeSach = require("../models/ChuDeSach.js");
const KeChuDe = require("../models/KeChuDe.js");
const NguoiDongGop = require("../models/NguoiDongGop.js");
const NhanVien = require("../models/NhanVien.js");
const NhaXuatBan = require("../models/NhaXuatBan.js");
const Sach = require("../models/Sach.js");

async function seed() {
  const password = process.env.DEMO_STAFF_PASSWORD;
  if (!password?.trim()) throw new Error("Hãy đặt DEMO_STAFF_PASSWORD trước khi chạy seed.");

  try {
    await connectDB();
    const db = mongoose.connection.db;
    // Model có thể tạo collection rỗng lúc kết nối. Chỉ từ chối khi đã có document.
    const collections = await db.listCollections({ type: "collection" }, { nameOnly: true }).toArray();
    for (const collection of collections) {
      if (collection.name.startsWith("system.")) continue;
      const firstDocument = await db.collection(collection.name).findOne({}, { projection: { _id: 1 } });
      if (firstDocument) throw new Error("Seed chỉ chạy trên database trống: " + db.databaseName);
    }

    // Khóa trong JSON chỉ để liên kết dữ liệu mẫu. Database dùng _id do Mongoose tạo.
    // Mỗi object tra mã MongoDB từ khóa trong tệp seed-catalog.json.
    const areaIds = {};
    for (const MaKhu of sample.areas) {
      const area = await KhuSach.create({ MaKhu });
      areaIds[MaKhu] = area._id;
    }

    const rackIds = {};
    for (const rack of sample.racks) {
      const saved = await KeSach.create({ maKhuSach: areaIds[rack.MaKhu], SoKe: rack.SoKe });
      rackIds[rack.key] = saved._id;
    }

    const binIds = {};
    for (const bin of sample.bins) {
      const saved = await NganSach.create({ maKeSach: rackIds[bin.ke], SoNgan: bin.SoNgan });
      binIds[bin.key] = saved._id;
    }

    const subjectIds = {};
    for (const TenChuDe of sample.subjects) {
      const subject = await ChuDeSach.create({ TenChuDe });
      subjectIds[TenChuDe] = subject._id;
    }
    await KeChuDe.create(sample.shelves);

    const contributors = {};
    for (const { key, TenHienThi, Loai } of sample.people) {
      const person = await NguoiDongGop.create({ TenHienThi, Loai });
      contributors[key] = person;
    }

    const publisherIds = {};
    for (const publisher of sample.publishers) {
      const saved = await NhaXuatBan.create(publisher);
      publisherIds[publisher.TenNXB] = saved._id;
    }

    for (const row of sample.books) {
      const { TenNXB, ChuDe, ngan, DongGopSach, ...book } = row;
      book.maNXB = publisherIds[TenNXB];
      book.maNganSach = binIds[ngan];
      book.maChuDeSach = subjectIds[ChuDe] || null;
      book.DongGopSach = [];
      for (const credit of DongGopSach) {
        const person = contributors[credit.person];
        const { VaiTro, LaChinh } = credit;
        book.DongGopSach.push({ maNguoiDongGop: person._id, VaiTro, LaChinh });
        if (LaChinh) book["NguonGoc/TacGia"] = person.TenHienThi;
      }
      await Sach.create(book);
    }

    await NhanVien.create({
      usernameNV: "nv_demo",
      hoTenNV: "Thủ thư Quí Quí",
      chucVu: "Thủ thư",
      diaChi: "Cần Thơ",
      soDienThoai: "0947902065",
      passwordNV: await bcrypt.hash(password, 12),
    });
    console.log("Đã tạo " + sample.books.length + " đầu sách và tài khoản nv_demo.");
  } finally {
    await mongoose.disconnect();
  }
}

seed().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
