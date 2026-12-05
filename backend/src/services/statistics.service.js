const Sach = require("../models/Sach.js");
const DocGia = require("../models/DocGia.js");
const YeuCauMuon = require("../models/YeuCauMuon.js");
const TheoDoiMuonSach = require("../models/TheoDoiMuonSach.js");
const { loanPenalty } = require("./borrowing.service.js");

async function getStatistics() {
  // Dùng cùng thời điểm cho toàn bộ số liệu trong một lần tải.
  const now = new Date();
  const day = 24 * 60 * 60 * 1000;
  const from = new Date(now.getTime() - 30 * day);
  const soon = new Date(now.getTime() + 3 * day);
  const books = await Sach.find().select("TenSach SoQuyen DangHienThi");
  const readers = await DocGia.countDocuments({ HoatDong: true });
  const pending = await YeuCauMuon.countDocuments({ TrangThai: "CHO_XU_LY" });
  const loans = await TheoDoiMuonSach.find().select(
    "maDocGia maSach ngayMuon ngayHenTra ngayTra camMuonDenNgay TinhTrangTra TienPhat",
  );

  const current = { titles: 0, copies: 0, readers, pending, borrowing: 0, overdue: 0, dueSoon: 0, banned: 0 };
  const period = { borrowed: 0, returned: 0, returnFine: 0 };
  let openFine = 0;
  const bannedReaders = [];
  const borrowCount = {};

  for (const book of books) {
    if (!book.DangHienThi) continue;
    current.titles++;
    current.copies += book.SoQuyen;
  }

  for (const loan of loans) {
    // Một độc giả có thể có nhiều lượt cùng tạo lệnh cấm.
    if (loan.camMuonDenNgay > now) {
      const id = String(loan.maDocGia);
      if (!bannedReaders.includes(id)) bannedReaders.push(id);
    }
    if (!loan.ngayTra) {
      current.borrowing++;
      if (loan.ngayHenTra) {
        if (loan.ngayHenTra < now) current.overdue++;
        else if (loan.ngayHenTra <= soon) current.dueSoon++;
      }
      openFine += loanPenalty(loan, now).tienPhat;
    } else if (loan.ngayTra >= from && loan.ngayTra <= now) {
      if (loan.TinhTrangTra !== "MAT_SACH") period.returned++;
      period.returnFine += loanPenalty(loan, now).tienPhat;
    }
    // Một lượt đã giao vẫn được tính dù sách đã được trả trong cùng kỳ.
    if (loan.ngayMuon >= from && loan.ngayMuon <= now) {
      period.borrowed++;
      const id = String(loan.maSach);
      borrowCount[id] = (borrowCount[id] || 0) + 1;
    }
  }

  current.banned = bannedReaders.length;
  const ranking = [];
  for (const book of books) {
    const count = borrowCount[String(book._id)];
    if (count) ranking.push({ _id: book._id, TenSach: book.TenSach, count });
  }
  ranking.sort((a, b) => {
    if (a.count !== b.count) return b.count - a.count;
    return a.TenSach.localeCompare(b.TenSach, "vi");
  });

  return { current, period, openFine, ranking: ranking.slice(0, 10) };
}

module.exports = { getStatistics };
