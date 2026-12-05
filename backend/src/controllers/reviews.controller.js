const reviews = require("../services/reviews.service.js");

async function publicReviews(req, res) {
  res.json({ data: await reviews.publicReviews(req.params.id) });
}

async function myReview(req, res) {
  res.json({ data: await reviews.myReview(req.user._id, req.params.idSach) });
}

async function saveReview(req, res) {
  res.json({ data: await reviews.saveReview(req.user._id, req.params.idSach, req.body) });
}

async function removeReview(req, res) {
  await reviews.removeReview(req.user._id, req.params.idSach);
  res.json({ message: "Đã xóa đánh giá." });
}

async function listReviews(_req, res) {
  res.json({ data: await reviews.listReviews() });
}

async function changeVisibility(req, res) {
  await reviews.changeVisibility(req.params.id, req.body?.An);
  res.json({ message: "Đã cập nhật trạng thái hiển thị." });
}

module.exports = { publicReviews, myReview, saveReview, removeReview, listReviews, changeVisibility };
