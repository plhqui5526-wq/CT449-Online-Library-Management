const { readFileSync, writeFileSync } = require("node:fs");
const { MongoClient, BSON, ObjectId } = require("mongodb");
const sampleBooks = require("../data/catalog-books.json");
const shelfSource = require("../data/shelves.json");

const creditField = "NguonGoc/TacGia";
const catalogNames = ["KhuSach", "KeSach", "NganSach", "ChuDeSach", "KeChuDe", "NguoiDongGop"];
const seedShelves = shelfSource.filter(item => item.id !== "tat-ca");
const sampleCredits = new Set(sampleBooks.map(book => book[creditField]));
const roles = require("../models/DongGopSach.js").roles;

// Chỉ tách những dòng đã đọc trong dữ liệu mẫu. Vai trò không ghi rõ được giữ là chưa xác định.
const knownMultiple = {
  "Lawrence G.McDonald , James Patrick Robinson": [["Lawrence G.McDonald"], ["James Patrick Robinson"]],
  "Carlo Ancelotti, Chris Brady": [["Carlo Ancelotti"], ["Chris Brady"]],
  "Nguyễn Hạnh - Nguyễn Duy Linh": [["Nguyễn Hạnh"], ["Nguyễn Duy Linh"]],
  "Ngọc Bích biên soạn - Nguyên Khôi minh họa": [["Ngọc Bích", "BienSoan"], ["Nguyên Khôi", "MinhHoa"]],
  "Chủ biên: Trần Bạch Đằng; Lời: Đinh Văn Liên; Tranh: Lê Tường Thanh; Tô màu: Nguyễn Thùy Linh": [
    ["Trần Bạch Đằng", "ChuBien"], ["Đinh Văn Liên", "Loi"], ["Lê Tường Thanh", "Tranh"], ["Nguyễn Thùy Linh", "ToMau"],
  ],
};

function bookPlan(books, input, catalogs = {}) {
  const planned = [], missing = [], assigned = [];
  const shelves = new Set([...seedShelves.map(row => row.id), ...(catalogs.KeChuDe || []).map(row => row.MaKe)]);
  const positions = [];
  const occupied = new Map();
  for (const book of books) {
    const key = book._id ? String(book._id) : book.TenSach;
    const specified = input.books?.[key] || {};
    const label = typeof book.ViTriKe === "string" ? book.ViTriKe.trim() : "";
    const previousPosition = /^Khu\s+(.+?)\s*[·,;/|]\s*Kệ\s+(\d+)(?:\s*[·,;/|]\s*Ngăn\s+(\d+))?$/iu.exec(label);
    const position = {
      MaKhu: previousPosition?.[1] ?? specified.MaKhu,
      SoKe: previousPosition ? Number(previousPosition[2]) : specified.SoKe,
      SoNgan: previousPosition?.[3] ? Number(previousPosition[3]) : specified.SoNgan,
    };
    if (book.maNganSach) {
      // Ưu tiên vị trí đang tham chiếu trong MongoDB nếu sách đã được chuyển đổi.
      const bin = (catalogs.NganSach || []).find(row => String(row._id) === String(book.maNganSach));
      const rack = bin && (catalogs.KeSach || []).find(row => String(row._id) === String(bin.maKeSach));
      const area = rack && (catalogs.KhuSach || []).find(row => String(row._id) === String(rack.maKhuSach));
      position.MaKhu = area?.MaKhu;
      position.SoKe = rack?.SoKe;
      position.SoNgan = bin?.SoNgan;
    }
    const rackKey = typeof position.MaKhu === "string" && position.MaKhu.trim() &&
      Number.isInteger(position.SoKe) && position.SoKe > 0
      ? JSON.stringify([position.MaKhu.trim().toUpperCase(), position.SoKe]) : null;
    positions.push({ book, key, specified, position, rackKey });
    if (rackKey && Number.isInteger(position.SoNgan) && position.SoNgan > 0) {
      if (!occupied.has(rackKey)) occupied.set(rackKey, new Map());
      const bins = occupied.get(rackKey);
      bins.set(position.SoNgan, (bins.get(position.SoNgan) || 0) + 1);
    }
  }

  for (const { book, key, specified, position, rackKey } of positions) {
    const errors = [];
    if (!book.maNganSach && rackKey && position.SoNgan == null) {
      // Tính cả sách đã có ngăn. Chọn ngăn đầu tiên có dưới ba đầu sách khi bổ sung vị trí giả lập.
      if (!occupied.has(rackKey)) occupied.set(rackKey, new Map());
      const bins = occupied.get(rackKey);
      let number = 1;
      while ((bins.get(number) || 0) >= 3) number++;
      position.SoNgan = number;
      bins.set(number, (bins.get(number) || 0) + 1);
      assigned.push({ key, TenSach: book.TenSach, ...position });
    }
    if (!book.maNganSach && (typeof position.MaKhu !== "string" || !position.MaKhu.trim() ||
        !Number.isSafeInteger(position.SoKe) || position.SoKe < 1 || !Number.isSafeInteger(position.SoNgan) || position.SoNgan < 1)) {
      errors.push("Không đọc được vị trí khu–kệ hoặc số ngăn đã ghi không hợp lệ.");
    }

    const raw = book[creditField];
    let credits = specified.contributors;
    if (!credits && !book.DongGopSach?.length && (sampleCredits.has(raw) ||
        (typeof raw === "string" && raw.trim() && !/[,;/|·:&+]|\s[-–—]\s/u.test(raw)))) {
      // Nếu dòng cũ chỉ ghi một tên, giữ nguyên tên đó. Chưa có căn cứ để gán vai trò hay loại người.
      const names = Object.hasOwn(knownMultiple, raw) ? knownMultiple[raw] : [[raw]];
      credits = names.map(([name, role], index) => ({
        TenHienThi: name, Loai: raw === "Award Publications Ltd" ? "ToChuc" : sampleCredits.has(raw) ? "CaNhan" : "ChuaXacDinh",
        VaiTro: role || "ChuaXacDinh", LaChinh: index === 0,
      }));
    }
    if (!credits && book.DongGopSach?.length) {
      credits = book.DongGopSach.map(row => {
        const saved = (catalogs.NguoiDongGop || []).find(person => String(person._id) === String(row.maNguoiDongGop));
        return { ...row, TenHienThi: saved?.TenHienThi, Loai: saved?.Loai };
      });
    }
    if (!Array.isArray(credits) || credits.some(row => typeof row?.TenHienThi !== "string" || !row.TenHienThi.trim() ||
        !roles.includes(row.VaiTro) || !["CaNhan", "ToChuc", "ChuaXacDinh"].includes(row.Loai) || typeof row.LaChinh !== "boolean") ||
        credits.filter(row => row.LaChinh).length !== 1) {
      errors.push("Cần xác nhận người đóng góp và chọn đúng một người chính.");
    } else if (new Set(credits.map(row => JSON.stringify([row.maNguoiDongGop || row.TenHienThi.trim(), row.Loai, row.VaiTro]))).size !== credits.length) {
      errors.push("Dòng đóng góp bị lặp.");
    }

    if (book.maNganSach && !(catalogs.NganSach || []).some(row => String(row._id) === String(book.maNganSach))) {
      errors.push("Mã ngăn hiện tại không tồn tại.");
    } else if (book.maNganSach) {
      const bin = catalogs.NganSach.find(row => String(row._id) === String(book.maNganSach));
      const rack = catalogs.KeSach.find(row => String(row._id) === String(bin.maKeSach));
      if (!rack || !catalogs.KhuSach.some(row => String(row._id) === String(rack.maKhuSach))) {
        errors.push("Ngăn hiện tại thiếu kệ hoặc khu.");
      }
    }
    if (book.maChuDeSach && !(catalogs.ChuDeSach || []).some(row => String(row._id) === String(book.maChuDeSach))) {
      errors.push("Mã chủ đề hiện tại không tồn tại.");
    }
    if (book.ChuDe != null && typeof book.ChuDe !== "string") errors.push("Chủ đề cũ không phải văn bản.");
    if (book.NhanKe != null && (!Array.isArray(book.NhanKe) || book.NhanKe.some(code => !shelves.has(code)))) {
      errors.push("Có mã kệ chủ đề chưa tồn tại trong danh mục.");
    }
    if (!Number.isInteger(book.SoQuyen) || book.SoQuyen < 0 ||
        (book.NamXuatBan != null && (!Number.isInteger(book.NamXuatBan) || book.NamXuatBan < 1))) {
      errors.push("Cần xác nhận số quyển hoặc năm xuất bản theo kiểu số nguyên.");
    }
    if (Array.isArray(credits) && credits.some(row => row?.maNguoiDongGop &&
        (!(catalogs.NguoiDongGop || []).some(person => String(person._id) === String(row.maNguoiDongGop))))) {
      errors.push("Mã người đóng góp chỉ định không tồn tại.");
    }
    if (Array.isArray(credits) && credits.some(row => typeof row?.TenHienThi === "string" && !row.maNguoiDongGop &&
        (catalogs.NguoiDongGop || []).filter(person => person.TenHienThi === row.TenHienThi.trim() && person.Loai === row.Loai).length > 1)) {
      errors.push("Trùng tên người đóng góp. Cần nhập maNguoiDongGop để chọn đúng hồ sơ.");
    }
    if (errors.length) missing.push({ key, TenSach: book.TenSach, ViTriKe: book.ViTriKe, errors });
    else planned.push({ book, position, credits });
  }
  return { planned, missing, assigned };
}

async function createShelves(db) {
  for (const shelf of seedShelves) {
    await db.collection("KeChuDe").updateOne({ MaKe: shelf.id }, {
      $setOnInsert: { TenKe: shelf.name, GhiChu: shelf.note, DangHienThi: true },
    }, { upsert: true });
  }
}

async function findOrCreate(db, collection, key, defaults = {}, collation) {
  // Một khu, kệ hoặc ngăn có thể được nhiều đầu sách dùng chung.
  return db.collection(collection).findOneAndUpdate(key, { $setOnInsert: { ...key, ...defaults } }, {
    upsert: true, returnDocument: "after", collation,
  });
}

async function references(db, { book, position, credits }) {
  let maNganSach = book.maNganSach;
  if (!maNganSach) {
    const area = await findOrCreate(db, "KhuSach", { MaKhu: position.MaKhu.trim().toUpperCase() });
    const rack = await findOrCreate(db, "KeSach", { maKhuSach: area._id, SoKe: position.SoKe });
    const bin = await findOrCreate(db, "NganSach", { maKeSach: rack._id, SoNgan: position.SoNgan });
    maNganSach = bin._id;
  }
  let maChuDeSach = book.maChuDeSach;
  if (maChuDeSach === undefined && book.ChuDe?.trim()) {
    const subject = await findOrCreate(db, "ChuDeSach", { TenChuDe: book.ChuDe.trim() }, { DangSuDung: true }, { locale: "vi", strength: 2 });
    maChuDeSach = subject._id;
  }
  const fields = { maNganSach, maChuDeSach: maChuDeSach ?? null, NhanKe: [...new Set(book.NhanKe || [])], DongGopSach: [] };
  const tuples = new Set();
  for (const row of credits) {
    const person = row.maNguoiDongGop
      ? await db.collection("NguoiDongGop").findOne({ _id: new ObjectId(row.maNguoiDongGop) })
      : await findOrCreate(db, "NguoiDongGop", { TenHienThi: row.TenHienThi.trim(), Loai: row.Loai });
    if (!person) throw new Error("Không tìm thấy người đóng góp của " + book.TenSach);
    const tuple = person._id + ":" + row.VaiTro;
    if (tuples.has(tuple)) throw new Error("Dòng đóng góp bị lặp sau khi xác định mã người của " + book.TenSach);
    tuples.add(tuple);
    fields.DongGopSach.push({ maNguoiDongGop: person._id, VaiTro: row.VaiTro, LaChinh: row.LaChinh });
    if (row.LaChinh) fields[creditField] = person.TenHienThi;
  }
  return fields;
}

async function main() {
  const { values } = require("node:util").parseArgs({ options: {
    input: { type: "string" }, backup: { type: "string" },
    apply: { type: "boolean" }, "seed-check": { type: "boolean" },
    database: { type: "string" }, "test-copy": { type: "string" },
  } });
  const input = values.input ? JSON.parse(readFileSync(values.input, "utf8")) : {};
  if (values["seed-check"]) {
    if (values.apply || values.database || values["test-copy"]) throw new Error("--seed-check chỉ đọc dữ liệu mẫu.");
    const { planned, missing, assigned } = bookPlan(sampleBooks, input);
    console.log(JSON.stringify({ planned: planned.length, assigned, missing }, null, 2));
    if (missing.length || assigned.length) process.exitCode = 2;
    return;
  }
  if (values.apply && (!values.backup || !process.env.MONGODB_URI)) {
    throw new Error("Khi ghi, phải đặt MONGODB_URI và chỉ định đường dẫn --backup mới.");
  }
  for (const name of [values["test-copy"], values.database]) {
    if (name !== undefined && !/^qui_qui_catalog_test_[a-zA-Z0-9_]+$/.test(name)) {
      throw new Error("Tên database thử nghiệm phải bắt đầu bằng qui_qui_catalog_test_.");
    }
  }
  if (values["test-copy"] && (values.apply || values.database || values.backup || values.input)) {
    throw new Error("Chạy --test-copy riêng để tạo database thử nghiệm.");
  }
  if (values["test-copy"] && !process.env.MONGODB_URI) throw new Error("Hãy đặt MONGODB_URI của database nguồn.");

  const client = new MongoClient(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/hq_demo", { serverSelectionTimeoutMS: 5000 });
  try {
    const source = client.db();
    if (values["test-copy"]) {
      const destination = client.db(values["test-copy"]);
      if (source.databaseName === destination.databaseName || (await destination.listCollections().toArray()).length) {
        throw new Error("Hãy chọn tên mới cho database thử nghiệm.");
      }
      const collections = await source.listCollections({ type: "collection" }, { nameOnly: true }).toArray();
      if (!collections.some(row => row.name === "Sach")) throw new Error("Database nguồn chưa có collection Sach.");
      for (const { name } of collections) {
        if (name.startsWith("system.") || name === "PhienDangNhap") continue;
        const original = source.collection(name);
        const rows = await original.find().toArray();
        const copy = await destination.createCollection(name);
        if (rows.length) await copy.insertMany(rows);
        // Giữ ràng buộc của database nguồn để lần thử có cùng kiểu xung đột chỉ mục.
        for (const { key, v, ns, ...options } of await original.listIndexes().toArray()) {
          if (options.name !== "_id_") await copy.createIndex(key, options);
        }
      }
      console.log("Đã tạo database thử nghiệm " + destination.databaseName);
      return;
    }
    const db = values.database ? client.db(values.database) : source;
    if (values.apply && ["admin", "local", "config", "test"].includes(db.databaseName)) {
      throw new Error("Hãy chỉ rõ tên database của Quí Quí trong MONGODB_URI.");
    }
    const snapshot = {};
    for (const name of ["Sach", "NhanVien", ...catalogNames]) snapshot[name] = await db.collection(name).find().sort({ _id: 1 }).toArray();
    if (!snapshot.Sach.length) throw new Error("Database đích chưa có sách để chuyển đổi.");
    const { planned, missing, assigned } = bookPlan(snapshot.Sach, input, snapshot);
    const usernames = new Map();
    const employeeUpdates = [];
    for (const employee of snapshot.NhanVien) {
      const key = String(employee._id);
      const supplied = input.employees?.[key] ?? employee.usernameNV;
      const username = typeof supplied === "string" ? supplied.trim().toLowerCase() : "";
      if (!username || usernames.has(username)) {
        missing.push({ employeeId: key, matches: usernames.get(username), errors: ["Tên đăng nhập nhân viên thiếu hoặc trùng."] });
      } else {
        usernames.set(username, key);
        if (username !== employee.usernameNV) employeeUpdates.push([employee._id, username]);
      }
    }
    console.log(JSON.stringify({ database: db.databaseName, planned: planned.length, assigned, missing }, null, 2));
    if (missing.length) { process.exitCode = 2; return; }
    if (!values.apply) return;

    // Lưu cả giá trị ghi công nguyên văn và kiểu BSON. Chế độ wx ngăn ghi đè bản sao đã có.
    writeFileSync(values.backup, BSON.EJSON.stringify({ database: db.databaseName, collections: snapshot }, { relaxed: false }), { flag: "wx", mode: 0o600 });
    await createShelves(db);
    for (const [id, usernameNV] of employeeUpdates) await db.collection("NhanVien").updateOne({ _id: id }, { $set: { usernameNV } });
    for (const plan of planned) {
      const fields = await references(db, plan);
      const result = await db.collection("Sach").updateOne({ _id: plan.book._id }, { $set: fields });
      if (!result.matchedCount) throw new Error("Không tìm thấy sách để cập nhật: " + plan.book.TenSach);
    }
    console.log("Đã chuyển đổi " + planned.length + " đầu sách. Các mã sách và dữ liệu mượn trả được giữ lại.");
  } finally {
    await client.close();
  }
}

if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 1; });

module.exports = { bookPlan, createShelves, references };
