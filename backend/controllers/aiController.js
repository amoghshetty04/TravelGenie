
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
    if (latitude == null || longitude == null) {
      console.log("Weather skipped: coordinates unavailable.");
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
      console.log("Weather skipped: invalid coordinates.");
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
      { signal: AbortSignal.timeout(15000) }
    );

    if (!response.ok) {
      throw new Error("Weather provider request failed.");
    }

    const data = await response.json();

    if (!data.daily || !Array.isArray(data.daily.time)) {
      throw new Error("Weather forecast data unavailable.");
    }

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

    return {
      source: "Open-Meteo",
      timezone: data.timezone,
      forecast: tripWeather,
    };
  } catch (error) {
    console.error("Trip weather error:", error.message);
    return null;
  }
};

// =====================================
// Fetch nearby attractions from OSM API
// =====================================

const getNearbyAttractions = async (latitude, longitude) => {
  try {
    if (latitude == null || longitude == null) {
      console.log("Attractions skipped: coordinates unavailable.");
      return [];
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
      console.log("Attractions skipped: invalid coordinates.");
      return [];
    }

    const baseUrl =
      process.env.API_BASE_URL ||
      `http://127.0.0.1:${process.env.PORT || 8000}`;

    const url = new URL("/api/osm/attractions", baseUrl);
    url.searchParams.set("lat", String(lat));
    url.searchParams.set("lon", String(lon));
    url.searchParams.set("radius", "10000");

    console.log("Fetching nearby OpenStreetMap attractions...");

    const response = await fetch(url, {
      signal: AbortSignal.timeout(95000),
    });

    if (!response.ok) {
      throw new Error(
        `OSM attractions API returned ${response.status}.`
      );
    }

    const result = await response.json();

    if (!result.success || !Array.isArray(result.data)) {
      throw new Error("Invalid OSM attractions response.");
    }

    const attractions = result.data
      .filter((place) =>
        place.name &&
        Number.isFinite(Number(place.latitude)) &&
        Number.isFinite(Number(place.longitude))
      )
      .slice(0, 30)
      .map((place) => ({
        name: place.name,
        category: place.category || "Attraction",
        latitude: Number(place.latitude),
        longitude: Number(place.longitude),
        osmType: place.osmType,
        osmId: place.osmId,
      }));

    console.log(
      `Retrieved ${attractions.length} OSM attractions.`
    );

    return attractions;
  } catch (error) {
    console.error("Nearby attractions error:", error.message);
    return [];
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
      maxOutputTokens: 8192,
      temperature: 0.7,
      httpOptions: {
        timeout: 60000,
      },
    },
  });

  if (!response.text) {
    throw new Error("Gemini returned an empty response.");
  }

  console.log(
    "Gemini itinerary generated. Characters:",
    response.text.length
  );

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
        content: `You are TravelGenie, an intelligent travel planning assistant.

Generate practical, personalized and well-structured travel itineraries.

Follow all instructions in the user's prompt, especially the rules
about OpenStreetMap attraction data and weather accuracy.

Never invent weather forecasts or claim that an attraction was
retrieved from OpenStreetMap unless it appears in the supplied data.

IMPORTANT:
Complete every requested day.
Never stop halfway through a sentence.
Include the trip summary and travel tips after the final day.`,
      },
      {
        role: "user",
        content: prompt,
      },
    ],

    temperature: 0.7,
    max_completion_tokens: 8192,
  });

  const choice = response.choices?.[0];
  const itinerary = choice?.message?.content;

  console.log("Groq finish reason:", choice?.finish_reason);
  console.log(
    "Groq itinerary characters:",
    itinerary?.length || 0
  );

  if (!itinerary) {
    throw new Error("Groq returned an empty response.");
  }

  if (choice.finish_reason === "length") {
    throw new Error(
      "Groq stopped because the output token limit was reached."
    );
  }

  return itinerary;
};

// =====================================
// Deterministic budget calculation
// =====================================

const createBudgetPlan = (budget, numberOfDays, travellers) => {
  const budgetText = String(budget).trim();

  const amounts = [...budgetText.matchAll(/\d[\d,]*/g)]
    .map((match) => Number(match[0].replace(/,/g, "")))
    .filter(Number.isFinite);

  if (amounts.length === 0) {
    throw new Error("Unable to read the selected budget range.");
  }

  const lowerText = budgetText.toLowerCase();

  let minimumBudget;
  let maximumBudget;
  let estimatedTotal;

  if (lowerText.includes("below") || lowerText.includes("under")) {
    minimumBudget = 0;
    maximumBudget = amounts[0];
    estimatedTotal = Math.round(maximumBudget * 0.9);
  } else if (lowerText.includes("above") || lowerText.includes("over")) {
    minimumBudget = amounts[0];
    maximumBudget = null;
    estimatedTotal = minimumBudget;
  } else if (amounts.length >= 2) {
    minimumBudget = Math.min(amounts[0], amounts[1]);
    maximumBudget = Math.max(amounts[0], amounts[1]);

    estimatedTotal = Math.round(
      (minimumBudget + maximumBudget) / 2
    );
  } else {
    minimumBudget = amounts[0];
    maximumBudget = amounts[0];
    estimatedTotal = amounts[0];
  }

  const percentages = {
    accommodation: 25,
    transportation: 20,
    food: 25,
    activities: 20,
    miscellaneous: 10,
  };

  const categoryCosts = {};
  let allocated = 0;

  const categories = Object.keys(percentages);

  categories.forEach((category, index) => {
    if (index === categories.length - 1) {
      categoryCosts[category] = estimatedTotal - allocated;
    } else {
      const amount = Math.round(
        (estimatedTotal * percentages[category]) / 100
      );

      categoryCosts[category] = amount;
      allocated += amount;
    }
  });

  // Distribute category costs across all trip days.

  const dailyCosts = Array.from(
    { length: numberOfDays },
    (_, index) => {
      const day = {};

      categories.forEach((category) => {
        const total = categoryCosts[category];
        const base = Math.floor(total / numberOfDays);
        const remainder = total % numberOfDays;

        day[category] =
          base + (index < remainder ? 1 : 0);
      });

      day.total = categories.reduce(
        (sum, category) => sum + day[category],
        0
      );

      return {
        day: index + 1,
        ...day,
      };
    }
  );

  const dailyTotal = dailyCosts.reduce(
    (sum, day) => sum + day.total,
    0
  );

  return {
    currency: "INR",
    selectedRange: budgetText,
    minimumBudget,
    maximumBudget,
    estimatedTotal,

    estimatedPerTraveller: Math.round(
      estimatedTotal / travellers
    ),

    dailyCosts,
    categoryCosts,

    withinSelectedRange:
      estimatedTotal >= minimumBudget &&
      (maximumBudget === null ||
        estimatedTotal <= maximumBudget),

    remainingFromMaximum:
      maximumBudget === null
        ? null
        : maximumBudget - estimatedTotal,

    dailyTotal,

    note:
      "Illustrative budget allocation. Actual expenses may vary.",
  };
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

    const numberOfDaysMatch = String(duration).match(/\d+/);

    const numberOfDays = numberOfDaysMatch
      ? Number(numberOfDaysMatch[0])
      : 3;

    const numberOfTravellers = Number(travellers);

    if (
      !Number.isInteger(numberOfTravellers) ||
      numberOfTravellers < 1 ||
      numberOfTravellers > 20
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid number of travellers.",
      });
    }

    if (numberOfDays < 1 || numberOfDays > 10) {
      return res.status(400).json({
        success: false,
        message: "Trip duration must be between 1 and 10 days.",
      });
    }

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
        message:
          "Please provide a valid travel date in YYYY-MM-DD format.",
      });
    }

    // =====================================
    // Calculate official budget plan
    // =====================================

    const budgetPlan = createBudgetPlan(
      budget,
      numberOfDays,
      numberOfTravellers
    );

    console.log(
      "Calculated budget plan:",
      JSON.stringify(budgetPlan, null, 2)
    );

    // =====================================
    // Fetch weather and attractions
    // =====================================

    console.log(
      "Fetching trip weather and nearby attractions..."
    );

    const [weatherData, nearbyAttractions] = await Promise.all([
      getTripWeather(
        latitude,
        longitude,
        travelDate,
        numberOfDays
      ),

      getNearbyAttractions(latitude, longitude),
    ]);

    // =====================================
    // Prepare weather instructions
    // =====================================

    let weatherInstructions = `
WEATHER INFORMATION:

No reliable destination forecast is available for the requested trip dates.

Do not invent weather conditions, temperatures or rainfall.

Use general destination and seasonal knowledge only.

Clearly mention that actual weather should be checked closer
to the travel date.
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
2. For rainy days, suggest suitable indoor alternatives.
3. For high temperatures, prefer early morning and evening activities.
4. For thunderstorms, advise avoiding exposed viewpoints and unsafe outdoor activities.
5. Consider rain probability and expected rainfall.
6. Do not claim rain is certain simply because rain probability is non-zero.
7. Never invent forecasts for dates marked unavailable.
8. For unavailable dates, use general destination knowledge.
9. Weather forecasts can change. Advise users to check updated conditions.
10. Do not cancel the entire trip because of unfavourable weather.
`;
      }
    }

    // =====================================
    // Prepare attraction instructions
    // =====================================

    let attractionInstructions = `
ATTRACTION DATA:

No attractions were retrieved from OpenStreetMap.

You may provide general destination suggestions, but:

1. Label every suggested place as an unverified suggestion.
2. Do not invent coordinates.
3. Do not claim that a place was retrieved from OpenStreetMap.
4. Recommend checking the place and its details before travelling.
`;

    if (nearbyAttractions.length > 0) {
      attractionInstructions = `
ATTRACTION DATA FROM OPENSTREETMAP:

The following attraction records were retrieved from the
TravelGenie OpenStreetMap attractions API.

These records are the ONLY attractions that may be described
as retrieved from OpenStreetMap.

${JSON.stringify(nearbyAttractions, null, 2)}

STRICT ATTRACTION ACCURACY RULES:

1. Treat only the places in this list as OpenStreetMap-sourced attractions.
2. Use their exact names as provided.
3. Never invent, change or modify their coordinates.
4. Never attach coordinates to any other suggested place.
5. Never claim that an unlisted place is listed in OpenStreetMap.
6. Additional suggestions must be labelled:
   "Unverified suggestion - check details before visiting."
7. Do not invent opening hours, entry fees or availability.
8. Do not describe a place as nearby unless its location supports that claim.
9. Avoid repeating the same attraction across multiple days.
10. If there are too few mapped attractions, do not fabricate more.
11. An OSM record does not confirm current public access or opening status.
12. Do not invent distances or travel times between attractions.
13. Include this attribution:
    © OpenStreetMap contributors (ODbL).
`;
    }

    console.log(
      `Weather available: ${Boolean(
        weatherData?.forecast.some((day) => day.available)
      )}`
    );

    console.log(
      `OSM attractions available: ${nearbyAttractions.length}`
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
- Number of travellers: ${numberOfTravellers}
- Total budget range: ${budget}
- Interests: ${interests.join(", ")}

${weatherInstructions}

${attractionInstructions}

GENERAL REQUIREMENTS:

1. Create exactly ${numberOfDays} days of itinerary.
2. Divide activities into Morning, Afternoon and Evening.
3. Suggest geographically relevant places.
4. Include local food recommendations.
5. Suggest activities based on the user's interests.
6. Keep the plan practical and realistic.
7. Include an overall budget summary.
8. Include useful travel tips.
9. Never invent exact opening hours, prices or activity availability.
10. Clearly label estimated prices and mention when details require verification.
11. Consider travel time between attractions.
12. Avoid recommending geographically distant places as if they are nearby.
13. Use available weather information to adapt activities for each day.
14. Suggest indoor alternatives when weather conditions are unfavourable.
15. Do not claim that an activity is cancelled based only on weather.
16. Prioritize attractions retrieved from OpenStreetMap.
17. Only identify supplied attractions as OSM-sourced.
18. Never invent attraction coordinates, distances, opening hours or routes.
19. Clearly label every attraction not in the OSM list as an unverified suggestion.

BUDGET REQUIREMENTS:

The backend has calculated the official budget allocation.

Use these exact figures. Do not recalculate, modify,
increase or invent any budget amounts.

OFFICIAL BACKEND BUDGET PLAN:

${JSON.stringify(budgetPlan, null, 2)}

Rules:

1. Use the exact daily totals supplied by the backend.
2. Use the exact category totals supplied by the backend.
3. Daily totals must add up to the estimated trip total.
4. Category totals must add up to the estimated trip total.
5. Do not add extra expenses outside the supplied allocation.
6. Clearly state that these are illustrative estimates.
7. Mention the selected budget range.
8. If the range is "Above", explain that the estimate uses
   the lower end of the selected range as a reference.
9. Do not claim that these are confirmed market prices.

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
- Use the exact daily budget figures from the backend.

Continue using the same format for every day.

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

Use the exact backend category costs.

Then use:

## Travel Tips

Include useful destination-specific travel advice and weather-related precautions.

IMPORTANT FORMATTING RULES:

- Do not combine multiple days under one heading.
- Do not put day headings inside tables.
- Every day must start with a separate level-two Markdown heading.
- Use Markdown headings and bullet points consistently.
- Do not omit any day.
- Do not include an extra day.
- Clearly distinguish OSM-sourced attractions from unverified suggestions.
- Never fabricate OpenStreetMap attribution for unlisted places.

FINAL COMPLETION CHECK:

Before finishing your response, verify that you have included
all ${numberOfDays} requested day headings.

The final response must include:
${Array.from(
  { length: numberOfDays },
  (_, index) => `## Day ${index + 1} - Day Title`
).join("\n")}

After Day ${numberOfDays}, include Trip Summary and Travel Tips.

Do not end the response before completing all requested sections.
`;

    // =====================================
    // Common response metadata
    // =====================================

    const responseMetadata = {
      weatherAvailable: Boolean(
        weatherData?.forecast.some((day) => day.available)
      ),

      attractionsAvailable: nearbyAttractions.length > 0,

      attractionCount: nearbyAttractions.length,

      attractionSource:
        nearbyAttractions.length > 0
          ? "OpenStreetMap"
          : null,

      attractionAttribution:
        nearbyAttractions.length > 0
          ? "© OpenStreetMap contributors"
          : null,

      attractionLicense:
        nearbyAttractions.length > 0
          ? "ODbL"
          : null,
    };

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
        ...responseMetadata,
        budgetPlan,
        message: "Itinerary generated successfully!",
        itinerary,
      });

    } catch (geminiError) {
      console.error("Gemini failed:", geminiError.message);

      // Do not use fallback for invalid credentials.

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
        ...responseMetadata,
        budgetPlan,
        message:
          "Itinerary generated successfully using fallback AI!",
        itinerary,
      });
    }

  } catch (error) {
    console.error(
      "AI itinerary generation failed:",
      error.message
    );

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
