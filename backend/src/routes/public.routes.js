const { Router } = require("express");
const { bookDetails, browseBooks } = require("../controllers/books.controller.js");
const { health, shelves } = require("../controllers/public.controller.js");

const router = Router();
router.get("/health", health);
router.get("/shelves", shelves);
router.get("/books", browseBooks);
router.get("/books/:id", bookDetails);

module.exports = router;
