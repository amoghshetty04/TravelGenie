
const Review = require("../models/Review");
const Destination = require("../models/Destination");
const mongoose = require("mongoose");

// ============================================
// CREATE REVIEW
// ============================================

const createReview = async (req, res) => {
  try {
    const { destinationId, rating, comment } = req.body;

    if (!destinationId || !rating || !comment) {
      return res.status(400).json({
        success: false,
        message: "Please provide destination, rating and comment.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(destinationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid destination ID.",
      });
    }

    if (!Number.isInteger(Number(rating)) || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: "Rating must be a whole number between 1 and 5.",
      });
    }

    if (typeof comment !== "string" || comment.trim().length < 5) {
      return res.status(400).json({
        success: false,
        message: "Review must contain at least 5 characters.",
      });
    }

    if (comment.trim().length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Review cannot exceed 1000 characters.",
      });
    }

    const destination = await Destination.findById(destinationId);

    if (!destination) {
      return res.status(404).json({
        success: false,
        message: "Destination not found.",
      });
    }

    const review = await Review.create({
      user: req.user._id,
      destination: destinationId,
      rating: Number(rating),
      comment: comment.trim(),
    });

    const populatedReview = await Review.findById(review._id)
      .populate("user", "name");

    return res.status(201).json({
      success: true,
      message: "Review submitted successfully!",
      data: populatedReview,
    });

  } catch (error) {
    console.error("Create review error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You have already reviewed this destination. You can update your existing review.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to submit review.",
    });
  }
};

// ============================================
// GET REVIEWS FOR A DESTINATION
// ============================================

const getDestinationReviews = async (req, res) => {
  try {
    const { destinationId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(destinationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid destination ID.",
      });
    }

    const destination = await Destination.findById(destinationId);

    if (!destination) {
      return res.status(404).json({
        success: false,
        message: "Destination not found.",
      });
    }

    const reviews = await Review.find({
      destination: destinationId,
    })
      .populate("user", "name")
      .sort({ createdAt: -1 });

    const totalReviews = reviews.length;

    const averageRating =
      totalReviews > 0
        ? Number(
            (
              reviews.reduce((sum, review) => sum + review.rating, 0) /
              totalReviews
            ).toFixed(1)
          )
        : 0;

    return res.status(200).json({
      success: true,
      destination: {
        id: destination._id,
        name: destination.name,
      },
      totalReviews,
      averageRating,
      data: reviews,
    });

  } catch (error) {
    console.error("Get reviews error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch reviews.",
    });
  }
};

// ============================================
// UPDATE OWN REVIEW
// ============================================

const updateReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { rating, comment } = req.body;

    if (!mongoose.Types.ObjectId.isValid(reviewId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid review ID.",
      });
    }

    if (rating === undefined && comment === undefined) {
      return res.status(400).json({
        success: false,
        message: "Provide a rating or comment to update.",
      });
    }

    const updates = {};

    if (rating !== undefined) {
      if (
        !Number.isInteger(Number(rating)) ||
        Number(rating) < 1 ||
        Number(rating) > 5
      ) {
        return res.status(400).json({
          success: false,
          message: "Rating must be a whole number between 1 and 5.",
        });
      }

      updates.rating = Number(rating);
    }

    if (comment !== undefined) {
      if (
        typeof comment !== "string" ||
        comment.trim().length < 5 ||
        comment.trim().length > 1000
      ) {
        return res.status(400).json({
          success: false,
          message: "Review must contain between 5 and 1000 characters.",
        });
      }

      updates.comment = comment.trim();
    }

    const review = await Review.findOneAndUpdate(
      {
        _id: reviewId,
        user: req.user._id,
      },
      updates,
      {
        new: true,
        runValidators: true,
      }
    ).populate("user", "name");

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found or you are not authorized to update it.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Review updated successfully!",
      data: review,
    });

  } catch (error) {
    console.error("Update review error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update review.",
    });
  }
};

// ============================================
// DELETE OWN REVIEW
// ============================================

const deleteReview = async (req, res) => {
  try {
    const { reviewId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(reviewId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid review ID.",
      });
    }

    const review = await Review.findOneAndDelete({
      _id: reviewId,
      user: req.user._id,
    });

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found or you are not authorized to delete it.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Review deleted successfully!",
    });

  } catch (error) {
    console.error("Delete review error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete review.",
    });
  }
};

// ============================================
// EXPORT CONTROLLERS
// ============================================

module.exports = {
  createReview,
  getDestinationReviews,
  updateReview,
  deleteReview,
};
