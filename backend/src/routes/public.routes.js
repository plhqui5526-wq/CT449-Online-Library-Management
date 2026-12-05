const { Router } = require("express");
const { bookDetails, browseBooks } = require("../controllers/books.controller.js");
const { health, shelves } = require("../controllers/public.controller.js");
const { publicNotices } = require("../controllers/notices.controller.js");
const { publicReviews } = require("../controllers/reviews.controller.js");

const router = Router();
router.get("/health", health);
router.get("/shelves", shelves);
router.get("/notices", publicNotices);
router.get("/books", browseBooks);
router.get("/books/:id", bookDetails);
router.get("/books/:id/reviews", publicReviews);

module.exports = router;
