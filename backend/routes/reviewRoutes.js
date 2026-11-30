
const express = require("express");
const router = express.Router();

const {
  createReview,
  getDestinationReviews,
  updateReview,
  deleteReview,
} = require("../controllers/reviewController");

const protect = require("../middleware/authMiddleware");

// Public route: Get reviews for a destination
router.get("/destination/:destinationId", getDestinationReviews);

// Protected route: Submit a review
router.post("/", protect, createReview);

// Protected route: Update your own review
router.put("/:reviewId", protect, updateReview);

// Protected route: Delete your own review
router.delete("/:reviewId", protect, deleteReview);

module.exports = router;
