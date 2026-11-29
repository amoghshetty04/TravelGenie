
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

const getActivityRecommendation = (code, rainProbability, maxTemp) => {
  if ([95, 96, 99].includes(code)) {
    return {
      title: "Thunderstorm expected",
      message:
        "Avoid trekking, waterfalls and exposed viewpoints. Prefer indoor attractions and follow local weather warnings.",
      activities: ["Museums", "Indoor attractions", "Local food experiences"]
    };
  }

  if (rainProbability >= 60 || [61, 63, 65, 80, 81, 82].includes(code)) {
    return {
      title: "Rain likely",
      message:
        "Outdoor plans may be disrupted. Carry rain protection and consider indoor activities.",
      activities: ["Museums", "Cafes", "Cultural experiences"]
    };
  }

  if ([51, 53, 55, 56, 57].includes(code) || rainProbability >= 30) {
    return {
      title: "Possible light rain",
      message:
        "Keep your plans flexible. Carry an umbrella and check local conditions before outdoor activities.",
      activities: ["Short sightseeing trips", "Local markets", "Scenic drives"]
    };
  }

  if (maxTemp >= 35) {
    return {
      title: "Hot weather",
      message:
        "Plan outdoor activities during cooler morning or evening hours. Stay hydrated.",
      activities: ["Indoor attractions", "Early morning sightseeing", "Evening walks"]
    };
  }

  if ([0, 1, 2, 3].includes(code)) {
    return {
      title: "Good conditions for outdoor activities",
      message:
        "The forecast looks relatively favourable for sightseeing and outdoor exploration.",
      activities: ["Sightseeing", "Nature walks", "Viewpoints", "Photography"]
    };
  }

  return {
    title: "Check local conditions",
    message:
      "Weather conditions may vary. Check local updates before choosing outdoor activities.",
    activities: ["Flexible sightseeing", "Local attractions"]
  };
};

function WeatherCard({ latitude, longitude }) {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedDate, setSelectedDate] = useState("");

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

        if (result.data.daily?.time?.length) {
          setSelectedDate(result.data.daily.time[0]);
        }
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

  const selectedIndex = daily.time.indexOf(selectedDate);

  const selectedForecast =
    selectedIndex !== -1
      ? {
          code: daily.weather_code[selectedIndex],
          maxTemp: daily.temperature_2m_max[selectedIndex],
          minTemp: daily.temperature_2m_min[selectedIndex],
          rainProbability:
            daily.precipitation_probability_max[selectedIndex] ?? 0,
          rainSum: daily.rain_sum[selectedIndex] ?? 0
        }
      : null;

  const recommendation = selectedForecast
    ? getActivityRecommendation(
        selectedForecast.code,
        selectedForecast.rainProbability,
        selectedForecast.maxTemp
      )
    : null;

  return (
    <section className="weather-card">
      <div className="weather-header">
        <div>
          <h2>Destination Weather</h2>
          <p>Current conditions and travel forecast</p>
        </div>
        <span className="weather-icon">🌤️</span>
      </div>

      {/* Current weather */}
      <div className="current-weather">
        <div>
          <h3>{Math.round(current.temperature_2m)}°C</h3>
          <p>{getWeatherCondition(current.weather_code)}</p>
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

      {/* Travel date selector */}
      <div className="travel-weather-selector">
        <h3>Check Weather for Your Travel Date</h3>

        <select
          value={selectedDate}
          onChange={(event) => setSelectedDate(event.target.value)}
        >
          {daily.time.map((date) => (
            <option value={date} key={date}>
              {new Date(date + "T00:00:00").toLocaleDateString(
                "en-IN",
                {
                  weekday: "long",
                  day: "numeric",
                  month: "long"
                }
              )}
            </option>
          ))}
        </select>
      </div>

      {/* Selected date forecast */}
      {selectedForecast && (
        <>
          <div className="selected-date-weather">
            <h3>Forecast for Selected Date</h3>

            <div className="selected-weather-stats">
              <div>
                <span>🌡️</span>
                <strong>
                  {Math.round(selectedForecast.maxTemp)}°C
                </strong>
                <small>Maximum</small>
              </div>

              <div>
                <span>❄️</span>
                <strong>
                  {Math.round(selectedForecast.minTemp)}°C
                </strong>
                <small>Minimum</small>
              </div>

              <div>
                <span>🌧️</span>
                <strong>{selectedForecast.rainProbability}%</strong>
                <small>Rain probability</small>
              </div>

              <div>
                <span>💧</span>
                <strong>{selectedForecast.rainSum} mm</strong>
                <small>Expected rain</small>
              </div>
            </div>

            <p className="selected-weather-condition">
              {getWeatherCondition(selectedForecast.code)}
            </p>
          </div>

          {/* Activity recommendations */}
          <div className="weather-recommendation">
            <h3>🌍 Travel Recommendations</h3>
            <h4>{recommendation.title}</h4>
            <p>{recommendation.message}</p>

            <div className="weather-activities">
              <strong>Suggested activities:</strong>

              <ul>
                {recommendation.activities.map((activity) => (
                  <li key={activity}>{activity}</li>
                ))}
              </ul>
            </div>
          </div>
        </>
      )}

      {/* 7-day forecast */}
      <h3 className="forecast-title">7-Day Forecast</h3>

      <div className="forecast-list">
        {daily.time.map((date, index) => (
          <button
            type="button"
            className={`forecast-item ${
              selectedDate === date ? "selected" : ""
            }`}
            key={date}
            onClick={() => setSelectedDate(date)}
          >
            <p>
              {new Date(date + "T00:00:00").toLocaleDateString(
                "en-IN",
                {
                  weekday: "short",
                  day: "numeric"
                }
              )}
            </p>

            <span>🌤️</span>

            <p>
              {Math.round(daily.temperature_2m_max[index])}° /
              {Math.round(daily.temperature_2m_min[index])}°
            </p>

            <small>
              Rain: {daily.precipitation_probability_max[index] ?? 0}%
            </small>

            <small>
              {getWeatherCondition(daily.weather_code[index])}
            </small>
          </button>
        ))}
      </div>

      <p className="weather-source">
        Weather data provided by Open-Meteo. Forecast availability is limited
        to the dates returned by the provider.
      </p>
    </section>
  );
}

export default WeatherCard;
