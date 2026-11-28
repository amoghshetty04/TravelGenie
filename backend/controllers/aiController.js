
const { GoogleGenAI } = require("@google/genai");
const Groq = require("groq-sdk");

// =====================================
// Initialize AI providers
// =====================================

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// =====================================
// Generate itinerary using Gemini
// =====================================

const generateWithGemini = async (prompt) => {
  const response = await ai.models.generateContent({
    model: "gemini-3.8-flash",
    contents: prompt,
    config: {
      httpOptions: {
        timeout: 30000, // 30 seconds
      },
    },
  });

  if (!response.text) {
    throw new Error("Gemini returned an empty response.");
  }

  return response.text;
};

// =====================================
// Generate itinerary using Groq
// =====================================

const generateWithGroq = async (prompt) => {
  const response = await groq.chat.completions.create({
    model: "openai/gpt-oss-20b",
    messages: [
      {
        role: "system",
        content:
          "You are TravelGenie, an intelligent travel planning assistant. Generate practical, personalized and well-structured travel itineraries. Follow the requested Markdown format exactly.",
      },
      {
        role: "user",
        content: prompt,
      },
    ],
    temperature: 0.7,
  });

  const itinerary = response.choices?.[0]?.message?.content;

  if (!itinerary) {
    throw new Error("Groq returned an empty response.");
  }

  return itinerary;
};

// =====================================
// Main itinerary controller
// =====================================

const generateItinerary = async (req, res) => {
  try {
    const {
      destination,
      duration,
      travellers,
      budget,
      interests,
      travelDate,
    } = req.body;

    // Validate user input
    if (
      !destination ||
      !duration ||
      !travellers ||
      !budget ||
      !Array.isArray(interests) ||
      interests.length === 0 ||
      !travelDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all trip details.",
      });
    }

    // Extract number of days from duration
    const durationMatch = String(duration).match(/\d+/);
    const numberOfDays = durationMatch
      ? Number(durationMatch[0])
      : 3;

    if (numberOfDays < 1 || numberOfDays > 10) {
      return res.status(400).json({
        success: false,
        message: "Trip duration must be between 1 and 10 days.",
      });
    }

    // =====================================
    // Standardized AI prompt
    // =====================================

    const prompt = `
You are TravelGenie, an intelligent travel planning assistant.

Create a personalized ${numberOfDays}-day travel itinerary for ${destination}.

TRIP DETAILS:
- Destination: ${destination}
- Travel date: ${travelDate}
- Duration: ${numberOfDays} days
- Number of travellers: ${travellers}
- Total budget: ${budget}
- Interests: ${interests.join(", ")}

REQUIREMENTS:

1. Create exactly ${numberOfDays} days of itinerary.
2. Divide activities into Morning, Afternoon and Evening.
3. Suggest geographically relevant places.
4. Include local food recommendations.
5. Suggest activities based on the user's interests.
6. Provide estimated daily costs.
7. Keep the plan practical and realistic.
8. Include an overall budget summary.
9. Include useful travel tips.
10. Never invent exact opening hours, prices or activity availability.
11. Clearly label estimated prices and mention when details require verification.
12. Consider travel time between attractions.
13. Avoid recommending geographically distant places as if they are nearby.

IMPORTANT OUTPUT FORMAT:

Start with a short introduction and trip overview.

For EVERY day, use exactly this heading structure:

## Day 1 - Day Title

### Morning
- Activities and places to visit.

### Afternoon
- Activities and places to visit.

### Evening
- Activities and places to visit.

### Food Recommendations
- Local food suggestions.

### Estimated Daily Budget
- Estimated costs for the day.

Continue using the same format for every day.

For example:
## Day 2 - Day Title
## Day 3 - Day Title

Continue numbering until Day ${numberOfDays}.

AFTER THE FINAL DAY:

Use this exact heading:

## Trip Summary

Include:
- Accommodation cost
- Transportation cost
- Food cost
- Activities and entry fees
- Miscellaneous expenses
- Total estimated budget

Then use:

## Travel Tips

Include useful destination-specific travel advice.

IMPORTANT FORMATTING RULES:

- Do not combine multiple days under one heading.
- Do not put day headings inside tables.
- Every day must start with a separate level-two Markdown heading.
- Use Markdown headings and bullet points consistently.
- Do not omit any day.
- Do not include a separate day beyond the requested duration.
`;

    // =====================================
    // First attempt: Gemini
    // =====================================

    try {
      console.log("Trying Gemini...");

      const itinerary = await generateWithGemini(prompt);

      console.log("Itinerary generated using Gemini.");

      return res.status(200).json({
        success: true,
        provider: "Gemini",
        message: "Itinerary generated successfully!",
        itinerary,
      });

    } catch (geminiError) {
      console.error("Gemini failed:", geminiError.message);

      // Do not use fallback for invalid credentials
      const errorMessage = geminiError.message || "";
      const status = Number(
        geminiError.status || geminiError.code
      );

      if (
        status === 400 ||
        status === 401 ||
        status === 403 ||
        errorMessage.includes("API_KEY_INVALID")
      ) {
        throw geminiError;
      }

      // =====================================
      // Second attempt: Groq fallback
      // =====================================

      console.log("Gemini unavailable. Trying Groq fallback...");

      const itinerary = await generateWithGroq(prompt);

      console.log("Itinerary generated using Groq.");

      return res.status(200).json({
        success: true,
        provider: "Groq",
        message: "Itinerary generated successfully using fallback AI!",
        itinerary,
      });
    }

  } catch (error) {
    console.error("AI itinerary generation failed:", error.message);

    return res.status(500).json({
      success: false,
      message: "AI itinerary generation failed.",
      error: error.message,
    });
  }
};

// =====================================
// Export controller
// =====================================

module.exports = {
  generateItinerary,
};
