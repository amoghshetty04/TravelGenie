
const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
  saveTrip,
  getMyTrips,
  deleteTrip,
} = require("../controllers/tripController");

// All trip routes require authentication
router.use(protect);

// Save a new trip
router.post("/", saveTrip);

// Get logged-in user's trips
router.get("/", getMyTrips);

// Delete a saved trip
router.delete("/:id", deleteTrip);

module.exports = router;
