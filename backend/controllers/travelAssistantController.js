
const { GoogleGenAI } = require("@google/genai");
const Groq = require("groq-sdk");

// Initialize AI providers
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// Generate response using Gemini
const generateWithGemini = async (prompt) => {
  const response = await ai.models.generateContent({
    model: "gemini-3.8-flash",
    contents: prompt,
    config: {
      httpOptions: {
        timeout: 30000,
      },
    },
  });

  if (!response.text) {
    throw new Error("Gemini returned an empty response.");
  }

  return response.text;
};

// Generate response using Groq
const generateWithGroq = async (prompt) => {
  const response = await groq.chat.completions.create({
    model: "openai/gpt-oss-20b",
    messages: [
      {
        role: "system",
        content:
          "You are TravelGenie, a helpful and knowledgeable travel assistant. Give practical, friendly, accurate and well-structured travel advice. Never invent real-time information.",
      },
      {
        role: "user",
        content: prompt,
      },
    ],
    temperature: 0.7,
  });

  const answer = response.choices?.[0]?.message?.content;

  if (!answer) {
    throw new Error("Groq returned an empty response.");
  }

  return answer;
};

// Main Travel Assistant controller
const chatWithAssistant = async (req, res) => {
  try {
    const { message, conversationHistory = [], destination = "" } =
      req.body;

    // Validate message
    if (
      typeof message !== "string" ||
      !message.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a message.",
      });
    }

    if (message.trim().length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Message cannot exceed 2000 characters.",
      });
    }

    // Validate conversation history
    if (
      !Array.isArray(conversationHistory) ||
      conversationHistory.length > 10
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation history.",
      });
    }

    const validHistory = conversationHistory.every(
      (item) =>
        item &&
        ["user", "assistant"].includes(item.role) &&
        typeof item.content === "string" &&
        item.content.length <= 2000
    );

    if (!validHistory) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation history format.",
      });
    }

    const historyText = conversationHistory
      .map((item) => {
        const role =
          item.role === "user" ? "User" : "Assistant";

        return `${role}: ${item.content}`;
      })
      .join("\n");

    // Travel Assistant prompt
    const prompt = `
You are TravelGenie, an intelligent AI travel assistant.

Your purpose is to help users plan better trips and make informed travel decisions.

${destination ? `CURRENT DESTINATION: ${destination}` : ""}

PREVIOUS CONVERSATION:
${historyText || "No previous conversation."}

CURRENT USER MESSAGE:
${message.trim()}

INSTRUCTIONS:

1. Answer the user's question clearly and helpfully.
2. Give destination-specific travel suggestions whenever relevant.
3. Consider budget, duration, interests and travel preferences when provided.
4. Suggest practical activities, attractions and local experiences.
5. Provide useful packing, transportation and accommodation advice.
6. Use headings and bullet points where appropriate.
7. Keep answers friendly, natural and easy to understand.
8. If the user asks for a travel plan, organize it into a practical schedule.
9. Never invent exact prices, opening hours, weather conditions or availability.
10. Clearly identify estimates and recommend verifying time-sensitive details.
11. If the question is unrelated to travel, politely explain that you specialize in travel assistance.
12. Never claim to have checked live information unless a live data source was actually used.

Respond directly to the user's latest message while considering the conversation history.
`;

    // First attempt: Gemini
    try {
      console.log("Travel Assistant: Trying Gemini...");

      const answer = await generateWithGemini(prompt);

      console.log("Travel Assistant: Gemini response generated.");

      return res.status(200).json({
        success: true,
        provider: "Gemini",
        answer,
      });

    } catch (geminiError) {
      console.error(
        "Travel Assistant Gemini error:",
        geminiError.message
      );

      const errorMessage = geminiError.message || "";
      const status = Number(
        geminiError.status || geminiError.code
      );

      // Do not fallback for invalid credentials
      if (
        status === 400 ||
        status === 401 ||
        status === 403 ||
        errorMessage.includes("API_KEY_INVALID")
      ) {
        throw geminiError;
      }

      // Second attempt: Groq
      console.log("Gemini unavailable. Trying Groq...");

      const answer = await generateWithGroq(prompt);

      console.log("Travel Assistant: Groq response generated.");

      return res.status(200).json({
        success: true,
        provider: "Groq",
        answer,
      });
    }

  } catch (error) {
    console.error(
      "Travel Assistant error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message: "Unable to generate a response. Please try again.",
    });
  }
};

module.exports = {
  chatWithAssistant,
};
