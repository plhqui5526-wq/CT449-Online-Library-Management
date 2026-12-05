const { isObjectIdOrHexString } = require("mongoose");
const { ApiError } = require("../lib/errors.js");
const KhuSach = require("../models/KhuSach.js");
const KeSach = require("../models/KeSach.js");
const NganSach = require("../models/NganSach.js");
const ChuDeSach = require("../models/ChuDeSach.js");
const KeChuDe = require("../models/KeChuDe.js");
const NguoiDongGop = require("../models/NguoiDongGop.js");
const Sach = require("../models/Sach.js");
const { roles } = require("../models/DongGopSach.js");

async function catalogOptions() {
  const areas = await KhuSach.find().sort("MaKhu");
  const racks = await KeSach.find().sort("SoKe");
  const bins = await NganSach.find().sort("SoNgan");
  const subjects = await ChuDeSach.find().sort("TenChuDe");
  const shelves = await KeChuDe.find().sort("TenKe");
  const contributors = await NguoiDongGop.find().sort("TenHienThi");
  return { areas, racks, bins, subjects, shelves, contributors, roles };
}

async function publicShelves() {
  const shelves = await KeChuDe.find({ DangHienThi: true }).sort("_id");
  const options = [{ id: "tat-ca", name: "Tất cả sách" }];
  for (const shelf of shelves) options.push({ id: shelf.MaKe, name: shelf.TenKe });
  return options;
}

function textField(value, label, required = true) {
  if (!required && value === undefined) return "";
  if (typeof value !== "string" || (required && !value.trim())) {
    throw new ApiError(400, label + " phải là văn bản hợp lệ.");
  }
  return value.trim();
}

function positiveInteger(value, label) {
  if (!Number.isInteger(value) || value < 1) throw new ApiError(400, label + " phải là số nguyên dương.");
  return value;
}

async function saveCatalog(kind, body, id) {
  let Model;
  if (kind === "areas") Model = KhuSach;
  else if (kind === "racks") Model = KeSach;
  else if (kind === "bins") Model = NganSach;
  else if (kind === "subjects") Model = ChuDeSach;
  else if (kind === "shelves") Model = KeChuDe;
  else if (kind === "contributors") Model = NguoiDongGop;
  else throw new ApiError(404, "Không tìm thấy danh mục.");
  let existing = null;
  if (id) {
    existing = await Model.findById(id);
    if (!existing) throw new ApiError(404, "Không tìm thấy bản ghi.");
  }

  let data;
  if (kind === "areas") {
    data = { MaKhu: textField(body.MaKhu, "Mã khu").toUpperCase(), TenKhu: textField(body.TenKhu, "Tên khu", false) };
  } else if (kind === "racks") {
    if (!isObjectIdOrHexString(body.maKhuSach) || !(await KhuSach.exists({ _id: body.maKhuSach }))) {
      throw new ApiError(400, "Hãy chọn một khu sách đang tồn tại.");
    }
    data = { maKhuSach: body.maKhuSach, SoKe: positiveInteger(body.SoKe, "Số kệ") };
  } else if (kind === "bins") {
    if (!isObjectIdOrHexString(body.maKeSach) || !(await KeSach.exists({ _id: body.maKeSach }))) {
      throw new ApiError(400, "Hãy chọn một kệ vật lý đang tồn tại.");
    }
    data = { maKeSach: body.maKeSach, SoNgan: positiveInteger(body.SoNgan, "Số ngăn") };
  } else if (kind === "subjects") {
    if (typeof body.DangSuDung !== "boolean") throw new ApiError(400, "Trạng thái chủ đề chưa hợp lệ.");
    data = { TenChuDe: textField(body.TenChuDe, "Tên chủ đề"), DangSuDung: body.DangSuDung };
  } else if (kind === "shelves") {
    const MaKe = existing ? existing.MaKe : textField(body.MaKe, "Mã kệ chủ đề").toLowerCase();
    if (MaKe === "tat-ca" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(MaKe)) {
      throw new ApiError(400, "Mã kệ chỉ dùng chữ thường, số và dấu gạch nối. Mã tat-ca được dành cho bộ lọc.");
    }
    if (typeof body.DangHienThi !== "boolean") throw new ApiError(400, "Trạng thái kệ chủ đề chưa hợp lệ.");
    data = {
      MaKe, TenKe: textField(body.TenKe, "Tên kệ"), GhiChu: textField(body.GhiChu, "Ghi chú", false),
      DangHienThi: body.DangHienThi,
    };
  } else {
    if (!["CaNhan", "ToChuc", "ChuaXacDinh"].includes(body.Loai)) throw new ApiError(400, "Loại người đóng góp chưa hợp lệ.");
    data = { TenHienThi: textField(body.TenHienThi, "Tên hiển thị"), Loai: body.Loai };
  }

  if (!existing) return Model.create(data);
  for (const field in data) existing[field] = data[field];
  await existing.save();
  if (kind === "contributors") {
    // $elemMatch yêu cầu mã người và LaChinh khớp trong cùng một dòng đóng góp.
    // $set chỉ sửa trường tác giả gốc, giữ nguyên người và vai trò của mỗi đầu sách.
    await Sach.updateMany(
      { DongGopSach: { $elemMatch: { maNguoiDongGop: existing._id, LaChinh: true } } },
      { $set: { "NguonGoc/TacGia": existing.TenHienThi } },
    );
  }
  return existing;
}

const catalogModels = [KhuSach, KeSach, NganSach, ChuDeSach, KeChuDe, NguoiDongGop];
module.exports = { catalogOptions, publicShelves, saveCatalog, catalogModels };
