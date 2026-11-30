
const express = require("express");
const router = express.Router();

const Favorite = require("../models/Favorite");
const Destination = require("../models/Destination");
const protect = require("../middleware/authMiddleware");

// =====================================
// GET: Get logged-in user's favorites
// =====================================

router.get("/", protect, async (req, res) => {
  try {
    const favorites = await Favorite.find({
      user: req.user._id,
    })
      .populate("destination")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      total: favorites.length,
      data: favorites,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// =====================================
// POST: Add destination to favorites
// =====================================

router.post("/", protect, async (req, res) => {
  try {
    const { destinationId } = req.body;

    if (!destinationId || !/^[0-9a-fA-F]{24}$/.test(destinationId)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid destination ID.",
      });
    }

    const destination = await Destination.findById(destinationId);

    if (!destination) {
      return res.status(404).json({
        success: false,
        message: "Destination not found.",
      });
    }

    const existingFavorite = await Favorite.findOne({
      user: req.user._id,
      destination: destinationId,
    });

    if (existingFavorite) {
      return res.status(409).json({
        success: false,
        message: "Destination is already in your favorites.",
      });
    }

    const favorite = await Favorite.create({
      user: req.user._id,
      destination: destinationId,
    });

    const populatedFavorite = await favorite.populate("destination");

    res.status(201).json({
      success: true,
      message: "Destination added to favorites!",
      data: populatedFavorite,
    });
  } catch (error) {
    // Handles duplicate requests reaching the database together.
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Destination is already in your favorites.",
      });
    }

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// =====================================
// DELETE: Remove destination from favorites
// =====================================

router.delete("/:destinationId", protect, async (req, res) => {
  try {
    const { destinationId } = req.params;

    if (!/^[0-9a-fA-F]{24}$/.test(destinationId)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid destination ID.",
      });
    }

    const favorite = await Favorite.findOneAndDelete({
      user: req.user._id,
      destination: destinationId,
    });

    if (!favorite) {
      return res.status(404).json({
        success: false,
        message: "Favorite not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Destination removed from favorites.",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

module.exports = router;
