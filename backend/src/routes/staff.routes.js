const { Router } = require("express");
const { desk, handoff, receiveReturn, reject } = require("../controllers/borrowing.controller.js");
const { archiveBook, createBook, listBooks, updateBook } = require("../controllers/books.controller.js");
const { archivePublisher, createPublisher, listPublishers, updatePublisher } = require("../controllers/publisher.controller.js");
const { archiveReader, listReaders, updateReader } = require("../controllers/reader.controller.js");
const { createEmployee, listEmployees, updateEmployee } = require("../controllers/employee.controller.js");

const router = Router();
router.get("/desk", desk);
router.post("/requests/:id/handoff", handoff);
router.post("/requests/:id/reject", reject);
router.post("/loans/:id/return", receiveReturn);
router.get("/books", listBooks);
router.post("/books", createBook);
router.put("/books/:id", updateBook);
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

module.exports = router;
