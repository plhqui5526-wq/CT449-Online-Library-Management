const borrowing = require("../services/borrowing.service.js");

// Gửi dữ liệu yêu cầu và lượt mượn cho bàn thủ thư.
async function desk(_req, res) {
  res.json({ data: await borrowing.activity() });
}

// Gửi yêu cầu và lượt mượn của chính độc giả đã đăng nhập.
async function readerActivity(req, res) {
  res.json({ data: await borrowing.activity(req.user._id) });
}

// Kiểm tra điều kiện rồi gửi yêu cầu mượn sách.
async function createRequest(req, res) {
  const request = await borrowing.createRequest(req.user._id, req.body?.maSach);
  res.status(201).json({
    data: request,
    message: "Đã gửi yêu cầu. Yêu cầu chưa giữ chỗ trên kệ.",
  });
}

// Hủy yêu cầu mượn đang chờ.
async function cancel(req, res) {
  await borrowing.cancel(req.params.id, req.user._id);
  res.json({ message: "Đã hủy yêu cầu." });
}

// Từ chối yêu cầu kèm lý do thủ thư đã nhập.
async function reject(req, res) {
  await borrowing.reject(req.params.id, req.body?.reason);
  res.json({ message: "Đã từ chối yêu cầu." });
}

// Tạo lượt mượn và đánh dấu yêu cầu đã được giao.
async function handoff(req, res) {
  const _id = await borrowing.handoff(req.params.id, req.user._id);
  res.json({
    data: { _id },
    message: "Đã giao sách. Hạn trả là 14 ngày kể từ lúc nhận.",
  });
}

// Kết thúc lượt và ghi tình trạng sách, tiền phạt nếu có.
async function receiveReturn(req, res) {
  const { TinhTrangTra, DaDongPhat } = req.body ?? {};
  const data = await borrowing.receiveReturn(req.params.id, req.user._id, TinhTrangTra, DaDongPhat);
  let message = data.TinhTrangTra === "MAT_SACH" ? "Đã ghi nhận mất sách." : "Đã nhận trả sách.";
  if (data.tienPhat) message += " Tiền phạt: " + data.tienPhat.toLocaleString("vi-VN") + " đ.";
  res.json({ data, message });
}

async function confirmFinePaid(req, res) {
  await borrowing.confirmFinePaid(req.params.id);
  res.json({ message: "Đã xác nhận thu tiền phạt." });
}

async function renew(req, res) {
  const ngayHenTra = await borrowing.renew(req.params.id);
  res.json({ data: { ngayHenTra }, message: "Đã gia hạn thêm 7 ngày." });
}

module.exports = { desk, readerActivity, createRequest, cancel, reject, handoff, receiveReturn, confirmFinePaid, renew };
