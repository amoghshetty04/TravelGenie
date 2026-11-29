
const getWeather = async (req, res) => {
  try {
    const { lat, lon } = req.query;

    const latitude = Number(lat);
    const longitude = Number(lon);

    // Validate coordinates
    if (
      lat === undefined ||
      lon === undefined ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid latitude and longitude."
      });
    }

    const params = new URLSearchParams({
      latitude: latitude.toString(),
      longitude: longitude.toString(),
      current: [
        "temperature_2m",
        "apparent_temperature",
        "relative_humidity_2m",
        "precipitation",
        "weather_code",
        "wind_speed_10m"
      ].join(","),
      daily: [
        "weather_code",
        "temperature_2m_max",
        "temperature_2m_min",
        "precipitation_probability_max",
        "rain_sum",
        "sunrise",
        "sunset"
      ].join(","),
      forecast_days: "7",
      timezone: "auto"
    });

    const apiUrl = `https://api.open-meteo.com/v1/forecast?${params}`;

    const response = await fetch(apiUrl, {
      signal: AbortSignal.timeout(15000)
    });

    if (!response.ok) {
      throw new Error("Weather provider request failed.");
    }

    const weatherData = await response.json();

    return res.status(200).json({
      success: true,
      source: "Open-Meteo",
      data: weatherData
    });

  } catch (error) {
    console.error("Weather API Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch weather information. Please try again."
    });
  }
};

module.exports = { getWeather };
