
const express = require("express");
const router = express.Router();

const {
  chatWithAssistant,
} = require("../controllers/travelAssistantController");

// POST /api/assistant/chat
router.post("/chat", chatWithAssistant);

module.exports = router;
