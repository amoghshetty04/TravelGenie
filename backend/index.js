
const express = require("express");
const cors = require("cors");
require("dotenv").config();

// =====================================
// Import Routes
// =====================================

const osmRoutes = require("./routes/osmRoutes");
const destinationRoutes = require("./routes/destinationRoutes");
const aiRoutes = require("./routes/aiRoutes");
const authRoutes = require("./routes/authRoutes");
const tripRoutes = require("./routes/tripRoutes");
const budgetRoutes = require("./routes/budgetRoutes");
const travelAssistantRoutes = require("./routes/travelAssistantRoutes");
const weatherRoutes = require("./routes/weatherRoutes");
const favoriteRoutes = require("./routes/favoriteRoutes");
const reviewRoutes = require("./routes/reviewRoutes");

// =====================================
// Import Database and Middleware
// =====================================

const connectDB = require("./config/db");
const protect = require("./middleware/authMiddleware");

// =====================================
// Initialize Express App
// =====================================

const app = express();

// =====================================
// Global Middleware
// =====================================

app.use(cors());
app.use(express.json());

// =====================================
// API Routes
// =====================================

app.use("/api/auth", authRoutes);

app.use("/api/trips", tripRoutes);

app.use("/api/destinations", destinationRoutes);

app.use("/api/osm", osmRoutes);

app.use("/api/ai", aiRoutes);

app.use("/api/budget", budgetRoutes);

app.use("/api/assistant", travelAssistantRoutes);

app.use("/api/weather", weatherRoutes);

// Favorites API
app.use("/api/favorites", favoriteRoutes);
app.use("/api/reviews", reviewRoutes);

// =====================================
// Health Check API
// =====================================

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "TravelGenie API is running!",
    version: "1.0.0",
  });
});

// =====================================
// User Profile API
// =====================================

app.get("/api/auth/profile", protect, (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
});

// =====================================
// Start Server After Database Connection
// =====================================

const PORT = process.env.PORT || 8000;

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`TravelGenie server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
