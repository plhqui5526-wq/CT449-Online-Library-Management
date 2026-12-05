const { Router } = require("express");
const { profile, saveProfile, listFavorites, addFavorite, removeFavorite } = require("../controllers/reader.controller.js");
const { cancel, createRequest, readerActivity } = require("../controllers/borrowing.controller.js");
const { myReview, saveReview, removeReview } = require("../controllers/reviews.controller.js");

const router = Router();
router.get("/profile", profile);
router.put("/profile", saveProfile);
router.get("/activity", readerActivity);
router.post("/requests", createRequest);
router.post("/requests/:id/cancel", cancel);
router.get("/favorites", listFavorites);
router.put("/favorites/:idSach", addFavorite);
router.delete("/favorites/:idSach", removeFavorite);
router.get("/reviews/:idSach", myReview);
router.put("/reviews/:idSach", saveReview);
router.delete("/reviews/:idSach", removeReview);

module.exports = router;
