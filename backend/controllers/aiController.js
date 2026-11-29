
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
// Weather condition helper
// =====================================

const getWeatherCondition = (code) => {
  if (code === 0) return "Clear sky";
  if ([1, 2, 3].includes(code)) return "Partly cloudy";
  if ([45, 48].includes(code)) return "Foggy";
  if ([51, 53, 55, 56, 57].includes(code)) return "Drizzle";
  if ([61, 63, 65, 66, 67].includes(code)) return "Rain";
  if ([71, 73, 75, 77].includes(code)) return "Snow";
  if ([80, 81, 82].includes(code)) return "Rain showers";
  if ([85, 86].includes(code)) return "Snow showers";
  if ([95, 96, 99].includes(code)) return "Thunderstorm";

  return "Unknown";
};

// =====================================
// Fetch weather for the planned trip
// =====================================

const getTripWeather = async (
  latitude,
  longitude,
  travelDate,
  numberOfDays
) => {
  try {
    // Coordinates are optional until the frontend sends them.
    if (latitude == null || longitude == null) {
      console.log(
        "Weather skipped: destination coordinates unavailable."
      );
      return null;
    }

    const lat = Number(latitude);
    const lon = Number(longitude);

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      lat < -90 ||
      lat > 90 ||
      lon < -180 ||
      lon > 180
    ) {
      console.log("Weather skipped: invalid destination coordinates.");
      return null;
    }

    const params = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lon),
      daily: [
        "weather_code",
        "temperature_2m_max",
        "temperature_2m_min",
        "precipitation_probability_max",
        "rain_sum",
      ].join(","),
      forecast_days: "16",
      timezone: "auto",
    });

    const response = await fetch(
      `https://api.open-meteo.com/v1/forecast?${params}`,
      {
        signal: AbortSignal.timeout(15000),
      }
    );

    if (!response.ok) {
      throw new Error("Weather provider request failed.");
    }

    const data = await response.json();

    if (!data.daily || !Array.isArray(data.daily.time)) {
      throw new Error("Weather forecast data is unavailable.");
    }

    // Match forecast dates with the requested trip dates.
    const tripWeather = [];

    for (let day = 0; day < numberOfDays; day++) {
      const date = new Date(`${travelDate}T00:00:00Z`);

      date.setUTCDate(date.getUTCDate() + day);

      const dateString = date.toISOString().slice(0, 10);

      const index = data.daily.time.indexOf(dateString);

      if (index === -1) {
        tripWeather.push({
          day: day + 1,
          date: dateString,
          available: false,
        });

        continue;
      }

      tripWeather.push({
        day: day + 1,
        date: dateString,
        available: true,
        condition: getWeatherCondition(
          data.daily.weather_code[index]
        ),
        weatherCode: data.daily.weather_code[index],
        maxTemperature: data.daily.temperature_2m_max[index],
        minTemperature: data.daily.temperature_2m_min[index],
        rainProbability:
          data.daily.precipitation_probability_max[index],
        expectedRain: data.daily.rain_sum[index],
      });
    }

    // =====================================
    // DEBUG: Display actual weather forecast
    // =====================================

    console.log(
      "Weather forecast used for itinerary:",
      JSON.stringify(tripWeather, null, 2)
    );

    return {
      source: "Open-Meteo",
      timezone: data.timezone,
      forecast: tripWeather,
    };

  } catch (error) {
    console.error("Trip weather error:", error.message);

    // Weather failure should not stop itinerary generation.
    return null;
  }
};

// =====================================
// Generate itinerary using Gemini
// =====================================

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
          "You are TravelGenie, an intelligent travel planning assistant. Generate practical, personalized and well-structured travel itineraries. Follow the requested Markdown format exactly. When weather data is supplied, use it carefully and never invent weather forecasts.",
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
      latitude,
      longitude,
    } = req.body;

    // =====================================
    // Validate user input
    // =====================================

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

    // Validate travel date format
    if (
      typeof travelDate !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(travelDate) ||
      Number.isNaN(Date.parse(`${travelDate}T00:00:00Z`)) ||
      new Date(`${travelDate}T00:00:00Z`)
        .toISOString()
        .slice(0, 10) !== travelDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid travel date in YYYY-MM-DD format.",
      });
    }

    // =====================================
    // Fetch destination weather
    // =====================================

    console.log("Checking weather for planned trip...");

    const weatherData = await getTripWeather(
      latitude,
      longitude,
      travelDate,
      numberOfDays
    );

    let weatherInstructions = `
WEATHER INFORMATION:

No reliable destination forecast is available for the requested trip dates.

Do not invent weather conditions, temperatures or rainfall.
Use general destination and seasonal knowledge only.
Clearly mention that actual weather should be checked closer to the travel date.
`;

    if (weatherData) {
      const availableForecasts = weatherData.forecast.filter(
        (day) => day.available
      );

      const unavailableForecasts = weatherData.forecast.filter(
        (day) => !day.available
      );

      if (availableForecasts.length > 0) {
        weatherInstructions = `
WEATHER INFORMATION FROM OPEN-METEO:

Destination timezone: ${weatherData.timezone}

Forecast information for the requested trip:

${JSON.stringify(availableForecasts, null, 2)}

Days without available forecasts:
${JSON.stringify(
  unavailableForecasts.map((day) => ({
    day: day.day,
    date: day.date,
    status: "Forecast unavailable",
  })),
  null,
  2
)}

WEATHER PLANNING RULES:

1. Use the supplied forecast for the corresponding travel day.
2. For rainy days, suggest suitable indoor alternatives where practical.
3. For high temperatures, prefer early morning and evening outdoor activities.
4. For thunderstorms, advise avoiding exposed viewpoints, trekking and unsafe outdoor activities.
5. For favourable weather, suggest suitable outdoor sightseeing and nature activities.
6. Consider rain probability and expected rainfall, not just the weather condition.
7. Do not claim that rain is certain simply because rain probability is non-zero.
8. Never invent forecasts for dates marked unavailable.
9. For unavailable dates, use general destination knowledge and clearly mention that forecasts are not yet available.
10. Weather forecasts can change. Advise users to check updated conditions before travelling.
11. Do not cancel the entire trip because of unfavourable weather. Suggest reasonable alternatives.
`;
      }
    }

    console.log(
      weatherData
        ? "Weather information prepared for itinerary."
        : "No forecast available. Using general travel recommendations."
    );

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

${weatherInstructions}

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
14. Use available weather information to adapt activities for each day.
15. Suggest indoor alternatives when weather conditions are unfavourable.
16. Do not claim that an activity is cancelled or unavailable based only on a weather forecast.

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

Include useful destination-specific travel advice and weather-related precautions.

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
        weatherAvailable: Boolean(
          weatherData?.forecast.some((day) => day.available)
        ),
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
        weatherAvailable: Boolean(
          weatherData?.forecast.some((day) => day.available)
        ),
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
