const { Router } = require("express");
const multer = require("multer");
const { checkJson } = require("../middleware/auth.js");
const { desk, handoff, receiveReturn, confirmFinePaid, reject, renew } = require("../controllers/borrowing.controller.js");
const { statistics } = require("../controllers/statistics.controller.js");
const { archiveBook, createBook, listBooks, updateBook } = require("../controllers/books.controller.js");
const { archivePublisher, createPublisher, listPublishers, updatePublisher } = require("../controllers/publisher.controller.js");
const { archiveReader, listReaders, updateReader } = require("../controllers/reader.controller.js");
const { createEmployee, listEmployees, updateEmployee } = require("../controllers/employee.controller.js");
const { listNotices, createNotice, updateNotice } = require("../controllers/notices.controller.js");
const { listReviews, changeVisibility } = require("../controllers/reviews.controller.js");
const catalog = require("../controllers/catalog.controller.js");

const router = Router();
// Router này chỉ chạy sau requireRole("staff"). Multer đọc một trường book và tối đa một ảnh cover.
const uploadCover = multer({
  limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 1, fieldSize: 32 * 1024 },
}).single("cover");

// Chỉ hai tuyến ghi sách được nhận multipart. Các tuyến ghi còn lại nhận JSON.
function checkBookForm(req, res, next) {
  if (req.is("multipart/form-data")) return next();
  return checkJson(req, res, next);
}

router.post("/books", checkBookForm, uploadCover, createBook);
router.put("/books/:id", checkBookForm, uploadCover, updateBook);
router.use(checkJson);

router.get("/desk", desk);
router.get("/statistics", statistics);
router.get("/catalog", catalog.options);
router.post("/catalog/:kind", catalog.create);
router.put("/catalog/:kind/:id", catalog.update);
router.post("/requests/:id/handoff", handoff);
router.post("/requests/:id/reject", reject);
router.post("/loans/:id/return", receiveReturn);
router.post("/loans/:id/fine-paid", confirmFinePaid);
router.post("/loans/:id/renew", renew);
router.get("/books", listBooks);
router.delete("/books/:id", archiveBook);
router.get("/publishers", listPublishers);
router.post("/publishers", createPublisher);
router.put("/publishers/:id", updatePublisher);
router.delete("/publishers/:id", archivePublisher);
router.get("/readers", listReaders);
router.put("/readers/:id", updateReader);
router.delete("/readers/:id", archiveReader);
router.get("/employees", listEmployees);
router.post("/employees", createEmployee);
router.put("/employees/:id", updateEmployee);
router.get("/notices", listNotices);
router.post("/notices", createNotice);
router.put("/notices/:id", updateNotice);
router.get("/reviews", listReviews);
router.put("/reviews/:id/visibility", changeVisibility);

module.exports = router;
