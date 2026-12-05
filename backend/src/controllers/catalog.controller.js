const catalog = require("../services/catalog.service.js");

async function options(_req, res) {
  res.json({ data: await catalog.catalogOptions() });
}

async function create(req, res) {
  res.status(201).json({ data: await catalog.saveCatalog(req.params.kind, req.body || {}) });
}

async function update(req, res) {
  res.json({ data: await catalog.saveCatalog(req.params.kind, req.body || {}, req.params.id) });
}

module.exports = { options, create, update };
