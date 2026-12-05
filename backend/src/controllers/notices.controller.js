const notices = require("../services/notices.service.js");

async function publicNotices(_req, res) {
  res.json({ data: await notices.publicNotices() });
}

async function listNotices(_req, res) {
  res.json({ data: await notices.listNotices() });
}

async function createNotice(req, res) {
  res.status(201).json({ data: await notices.createNotice(req.body, req.user._id) });
}

async function updateNotice(req, res) {
  res.json({ data: await notices.updateNotice(req.params.id, req.body) });
}

module.exports = { publicNotices, listNotices, createNotice, updateNotice };
