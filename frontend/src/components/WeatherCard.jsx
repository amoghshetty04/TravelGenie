
import { useEffect, useState } from "react";
import "./WeatherCard.css";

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

const getActivityRecommendation = (code) => {
  if ([0, 1, 2].includes(code)) {
    return "Good conditions for sightseeing, trekking and outdoor activities.";
  }

  if ([3, 45, 48].includes(code)) {
    return "Consider nearby sightseeing. Carry a light jacket if needed.";
  }

  if (
    [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)
  ) {
    return "Rain is possible. Consider indoor attractions and carry an umbrella.";
  }

  if ([95, 96, 99].includes(code)) {
    return "Thunderstorms are possible. Avoid outdoor activities and trekking.";
  }

  return "Check local conditions before planning outdoor activities.";
};

function WeatherCard({ latitude, longitude }) {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (latitude == null || longitude == null) {
      setError("Weather coordinates are unavailable.");
      setLoading(false);
      return;
    }

    const fetchWeather = async () => {
      try {
        setLoading(true);
        setError("");

        const params = new URLSearchParams({
          lat: latitude,
          lon: longitude
        });

        const response = await fetch(
          `http://localhost:8000/api/weather?${params}`
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to fetch weather.");
        }

        setWeather(result.data);
      } catch (err) {
        setError(err.message || "Unable to load weather.");
      } finally {
        setLoading(false);
      }
    };

    fetchWeather();
  }, [latitude, longitude]);

  if (loading) {
    return <div className="weather-card">Loading weather...</div>;
  }

  if (error) {
    return <div className="weather-card weather-error">{error}</div>;
  }

  if (!weather) return null;

  const current = weather.current;
  const daily = weather.daily;
  const weatherCode = current.weather_code;

  return (
    <section className="weather-card">
      <div className="weather-header">
        <div>
          <h2>Destination Weather</h2>
          <p>Current conditions and 7-day forecast</p>
        </div>
        <span className="weather-icon">🌤️</span>
      </div>

      <div className="current-weather">
        <div>
          <h3>{Math.round(current.temperature_2m)}°C</h3>
          <p>{getWeatherCondition(weatherCode)}</p>
        </div>

        <div className="weather-details">
          <p>
            Feels like: {Math.round(current.apparent_temperature)}°C
          </p>
          <p>Humidity: {current.relative_humidity_2m}%</p>
          <p>Wind: {current.wind_speed_10m} km/h</p>
          <p>Precipitation: {current.precipitation} mm</p>
        </div>
      </div>

      <div className="weather-recommendation">
        <h3>Travel Recommendation</h3>
        <p>{getActivityRecommendation(weatherCode)}</p>
      </div>

      <h3 className="forecast-title">7-Day Forecast</h3>

      <div className="forecast-list">
        {daily.time.map((date, index) => (
          <div className="forecast-item" key={date}>
            <p>{new Date(date + "T00:00:00").toLocaleDateString("en-IN", {
              weekday: "short",
              day: "numeric"
            })}</p>

            <span>🌤️</span>

            <p>
              {Math.round(daily.temperature_2m_max[index])}° /
              {Math.round(daily.temperature_2m_min[index])}°
            </p>

            <small>
              Rain: {daily.precipitation_probability_max[index] ?? 0}%
            </small>

            <small>{getWeatherCondition(daily.weather_code[index])}</small>
          </div>
        ))}
      </div>

      <p className="weather-source">
        Weather data provided by Open-Meteo
      </p>
    </section>
  );
}

export default WeatherCard;
