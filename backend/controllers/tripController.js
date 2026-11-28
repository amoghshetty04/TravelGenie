
const Trip = require("../models/Trip");

// SAVE A TRIP
const saveTrip = async (req, res) => {
  try {
    const {
      destination,
      travelDate,
      duration,
      travellers,
      budget,
      interests,
      itinerary,
      aiProvider,
    } = req.body;

    // Validate required fields
    if (
      !destination ||
      !travelDate ||
      !duration ||
      !travellers ||
      !budget ||
      !Array.isArray(interests) ||
      interests.length === 0 ||
      !itinerary
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all trip details.",
      });
    }

    const parsedDate = new Date(travelDate);

    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid travel date.",
      });
    }

    // Create trip for the logged-in user
    const trip = await Trip.create({
      user: req.user._id,
      destination,
      travelDate: parsedDate,
      duration,
      travellers,
      budget,
      interests,
      itinerary,
      aiProvider: aiProvider || "AI",
    });

    return res.status(201).json({
      success: true,
      message: "Trip saved successfully!",
      trip,
    });

  } catch (error) {
    console.error("Save trip error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to save trip.",
    });
  }
};

// GET ALL TRIPS OF LOGGED-IN USER
const getMyTrips = async (req, res) => {
  try {
    const trips = await Trip.find({
      user: req.user._id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: trips.length,
      trips,
    });

  } catch (error) {
    console.error("Get trips error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve trips.",
    });
  }
};

// DELETE A SAVED TRIP
const deleteTrip = async (req, res) => {
  try {
    const trip = await Trip.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: "Trip not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Trip deleted successfully!",
    });

  } catch (error) {
    console.error("Delete trip error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete trip.",
    });
  }
};

module.exports = {
  saveTrip,
  getMyTrips,
  deleteTrip,
};
