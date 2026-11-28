
const mongoose = require("mongoose");

const tripSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    destination: {
      type: String,
      required: true,
      trim: true,
    },

    travelDate: {
      type: Date,
      required: true,
    },

    duration: {
      type: String,
      required: true,
    },

    travellers: {
      type: Number,
      required: true,
    },

    budget: {
      type: String,
      required: true,
    },

    interests: {
      type: [String],
      required: true,
    },

    itinerary: {
      type: String,
      required: true,
    },

    aiProvider: {
      type: String,
      default: "AI",
    },
  },
  {
    timestamps: true,
  }
);

// Index for efficiently finding a user's trips
tripSchema.index({ user: 1, createdAt: -1 });

const Trip = mongoose.model("Trip", tripSchema);

module.exports = Trip;
