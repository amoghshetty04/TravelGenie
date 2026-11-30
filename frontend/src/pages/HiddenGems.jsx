
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import WeatherCard from "../components/WeatherCard";

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  CircleMarker,
  useMap,
} from "react-leaflet";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./HiddenGems.css";

const API_URL = "http://localhost:8000";

// Fix Leaflet marker icons
delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

// Update map center
function MapUpdater({ latitude, longitude }) {
  const map = useMap();

  useEffect(() => {
    map.setView([latitude, longitude], 12);
  }, [latitude, longitude, map]);

  return null;
}

// Category icons
function getCategoryIcon(category = "") {
  const value = category.toLowerCase();

  if (value.includes("waterfall")) return "💧";
  if (value.includes("beach")) return "🏖️";
  if (value.includes("viewpoint")) return "🏔️";
  if (value.includes("historic")) return "🏛️";
  if (value.includes("nature")) return "🌿";
  if (value.includes("peak")) return "⛰️";
  if (value.includes("spring")) return "♨️";
  if (value.includes("reserve")) return "🌳";

  return "📍";
}

// Extract attractions from different API response formats
function extractAttractions(data) {
  if (Array.isArray(data)) return data;

  if (!data || typeof data !== "object") return [];

  const possibleKeys = [
    "attractions",
    "gems",
    "hiddenGems",
    "results",
    "places",
    "data",
  ];

  for (const key of possibleKeys) {
    if (Array.isArray(data[key])) {
      return data[key];
    }

    if (data[key] && typeof data[key] === "object") {
      const nested = extractAttractions(data[key]);
      if (nested.length > 0) return nested;
    }
  }

  return [];
}

// Clean HTML metadata from Wikimedia
function cleanHtml(value) {
  if (!value) return "";

  const element = document.createElement("div");
  element.innerHTML = value;

  return element.textContent || element.innerText || "";
}

// Get image information from Wikimedia
async function getCommonsFileImage(fileTitle) {
  try {
    const title = fileTitle.startsWith("File:")
      ? fileTitle
      : `File:${fileTitle}`;

    const params = new URLSearchParams({
      action: "query",
      titles: title,
      prop: "imageinfo",
      iiprop: "url|extmetadata",
      iiurlwidth: "640",
      format: "json",
      origin: "*",
    });

    const response = await fetch(
      `https://commons.wikimedia.org/w/api.php?${params}`
    );

    if (!response.ok) return null;

    const data = await response.json();
    const pages = Object.values(data.query?.pages || {});

    for (const page of pages) {
      const info = page.imageinfo?.[0];

      if (!info?.thumburl) continue;

      const metadata = info.extmetadata || {};

      return {
        imageUrl: info.thumburl,
        imagePage: info.descriptionurl || "",
        author: cleanHtml(metadata.Artist?.value),
        license: cleanHtml(metadata.LicenseShortName?.value),
        licenseUrl: metadata.LicenseUrl?.value || "",
      };
    }
  } catch (error) {
    console.error("Wikimedia file error:", error);
  }

  return null;
}

// Search Wikimedia Commons category
async function searchCommonsCategory(category) {
  if (!category) return null;

  try {
    const categoryName = category.startsWith("Category:")
      ? category
      : `Category:${category}`;

    const params = new URLSearchParams({
      action: "query",
      generator: "categorymembers",
      gcmtitle: categoryName,
      gcmtype: "file",
      gcmlimit: "10",
      prop: "imageinfo",
      iiprop: "url|extmetadata",
      iiurlwidth: "640",
      format: "json",
      origin: "*",
    });

    const response = await fetch(
      `https://commons.wikimedia.org/w/api.php?${params}`
    );

    if (!response.ok) return null;

    const data = await response.json();
    const pages = Object.values(data.query?.pages || {});

    for (const page of pages) {
      const info = page.imageinfo?.[0];

      if (!info?.thumburl) continue;

      const metadata = info.extmetadata || {};

      return {
        imageUrl: info.thumburl,
        imagePage: info.descriptionurl || "",
        author: cleanHtml(metadata.Artist?.value),
        license: cleanHtml(metadata.LicenseShortName?.value),
        licenseUrl: metadata.LicenseUrl?.value || "",
      };
    }
  } catch (error) {
    console.error("Commons category error:", error);
  }

  return null;
}

// Get image using Wikidata ID
async function searchWikidataImage(wikidataId) {
  if (!wikidataId) return null;

  try {
    const response = await fetch(
      `https://www.wikidata.org/wiki/Special:EntityData/${wikidataId}.json`
    );

    if (!response.ok) return null;

    const data = await response.json();
    const entity = data.entities?.[wikidataId];

    const imageName =
      entity?.claims?.P18?.[0]?.mainsnak?.datavalue?.value;

    if (!imageName) return null;

    return await getCommonsFileImage(imageName);
  } catch (error) {
    console.error("Wikidata image error:", error);
  }

  return null;
}

// Search Wikimedia Commons by attraction name
async function searchCommonsByName(
  placeName,
  destinationName,
  stateName
) {
  const queries = [
    `${placeName} ${destinationName} ${stateName} India`,
    `${placeName} ${destinationName} India`,
    `${placeName} ${stateName} India`,
    `${placeName} India`,
    placeName,
  ];

  for (const query of queries) {
    try {
      const params = new URLSearchParams({
        action: "query",
        generator: "search",
        gsrsearch: query,
        gsrnamespace: "6",
        gsrlimit: "8",
        prop: "imageinfo",
        iiprop: "url|extmetadata",
        iiurlwidth: "640",
        format: "json",
        origin: "*",
      });

      const response = await fetch(
        `https://commons.wikimedia.org/w/api.php?${params}`
      );

      if (!response.ok) continue;

      const data = await response.json();
      const pages = Object.values(data.query?.pages || {});

      for (const page of pages) {
        const info = page.imageinfo?.[0];

        if (!info?.thumburl) continue;

        const metadata = info.extmetadata || {};

        return {
          imageUrl: info.thumburl,
          imagePage: info.descriptionurl || "",
          author: cleanHtml(metadata.Artist?.value),
          license: cleanHtml(metadata.LicenseShortName?.value),
          licenseUrl: metadata.LicenseUrl?.value || "",
        };
      }
    } catch (error) {
      console.error("Commons search error:", error);
    }
  }

  return null;
}

// Get the best available attraction image
async function fetchGemImage(gem, destinationName, stateName) {
  const tags = gem.tags || {};

  // 1. OpenStreetMap Wikimedia Commons tag
  if (tags.wikimedia_commons) {
    const image = await searchCommonsCategory(
      tags.wikimedia_commons
    );

    if (image) return image;
  }

  // 2. Wikidata image
  const wikidataId = String(tags.wikidata || "").match(/Q\d+/i)?.[0];

  if (wikidataId) {
    const image = await searchWikidataImage(
      wikidataId.toUpperCase()
    );

    if (image) return image;
  }

  // 3. Wikimedia Commons name search
  return await searchCommonsByName(
    gem.name,
    destinationName,
    stateName
  );
}

// Normalize attraction coordinates
function normalizeGem(gem) {
  const latitude = Number(
    gem.latitude ?? gem.lat ?? gem.center?.lat
  );

  const longitude = Number(
    gem.longitude ?? gem.lon ?? gem.lng ?? gem.center?.lon
  );

  if (
    !gem.name ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return null;
  }

  return {
    ...gem,
    latitude,
    longitude,
    category: gem.category || gem.type || "Attraction",
  };
}

export default function HiddenGems() {
  const { destinationId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const destination = location.state || {};

  const destinationName = destination.name || "Your Destination";
  const stateName = destination.state || "";

  const latitude = Number(destination.latitude);
  const longitude = Number(destination.longitude);

  const hasCoordinates =
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180;

  const [gems, setGems] = useState([]);
  const [gemImages, setGemImages] = useState({});
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [imagesLoading, setImagesLoading] = useState(false);
  const [error, setError] = useState("");

  // Reviews and ratings for the main destination
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewLoading, setReviewLoading] = useState(true);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [reviewMessage, setReviewMessage] = useState("");
  const [reviewError, setReviewError] = useState("");

  const token = localStorage.getItem("token");
  const storedUser = (() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  })();

  const currentUserId = storedUser?.id || storedUser?._id || null;

  // Fetch hidden gems from backend
  useEffect(() => {
    if (!hasCoordinates) {
      setError(
        "Destination coordinates are missing. Please open this page from Explore."
      );
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    async function fetchHiddenGems() {
      setLoading(true);
      setError("");
      setGems([]);
      setGemImages({});

      try {
        const params = new URLSearchParams({
          lat: String(latitude),
          lon: String(longitude),
          radius: "10000",
        });

        const response = await fetch(
          `${API_URL}/api/osm/hidden-gems?${params}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error(
            `Server returned ${response.status}. Check the backend.`
          );
        }

        const data = await response.json();

        console.log("Hidden Gems API Response:", data);

        const rawAttractions = extractAttractions(data);

        console.log("Extracted Attractions:", rawAttractions);

        const normalized = rawAttractions
          .map(normalizeGem)
          .filter(Boolean);

        // Remove duplicate attractions
        const unique = [];
        const seen = new Set();

        normalized.forEach((gem) => {
          const wikidataId = String(
            gem.tags?.wikidata || ""
          ).match(/Q\d+/i)?.[0];

          const key = wikidataId
            ? `wikidata-${wikidataId.toUpperCase()}`
            : `${gem.name.toLowerCase().trim()}-${gem.category.toLowerCase().trim()}`;

          if (!seen.has(key)) {
            seen.add(key);
            unique.push(gem);
          }
        });

        setGems(unique);
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Hidden Gems API error:", err);
          setError(err.message || "Unable to load attractions.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchHiddenGems();

    return () => controller.abort();
  }, [latitude, longitude, hasCoordinates]);

  // Fetch attraction images one by one
  useEffect(() => {
    if (gems.length === 0) {
      setImagesLoading(false);
      return;
    }

    let cancelled = false;

    async function loadImages() {
      setImagesLoading(true);

      const imageMap = {};

      for (let index = 0; index < gems.length; index++) {
        if (cancelled) return;

        const gem = gems[index];

        const key = gem.osmId
          ? String(gem.osmId)
          : `${gem.name}-${index}`;

        try {
          const image = await fetchGemImage(
            gem,
            destinationName,
            stateName
          );

          if (image && !cancelled) {
            imageMap[key] = image;
            setGemImages({ ...imageMap });
          }
        } catch (err) {
          console.error(`Image error for ${gem.name}:`, err);
        }
      }

      if (!cancelled) {
        setImagesLoading(false);
      }
    }

    loadImages();

    return () => {
      cancelled = true;
    };
  }, [gems, destinationName, stateName]);

  // Category list
  const categories = useMemo(() => {
    const values = [
      ...new Set(gems.map((gem) => gem.category)),
    ];

    return ["All", ...values];
  }, [gems]);

  // Filter attractions
  const filteredGems = useMemo(() => {
    if (selectedCategory === "All") return gems;

    return gems.filter(
      (gem) => gem.category === selectedCategory
    );
  }, [gems, selectedCategory]);

  // Get attraction image
  function getGemImage(gem) {
    const index = gems.indexOf(gem);

    const key = gem.osmId
      ? String(gem.osmId)
      : `${gem.name}-${index}`;

    return gemImages[key];
  }

  // Get directions from current location
  function handleGetDirections(gem) {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const userLat = position.coords.latitude;
        const userLon = position.coords.longitude;

        const destinationLat = gem.latitude;
        const destinationLon = gem.longitude;

        const directionsUrl =
          `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${userLat},${userLon}%3B${destinationLat},${destinationLon}`;

        window.open(directionsUrl, "_blank", "noopener,noreferrer");
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          alert("Please allow location access to get directions.");
        } else if (error.code === error.TIMEOUT) {
          alert("Location request timed out. Please try again.");
        } else {
          alert("Unable to retrieve your current location.");
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  }

  // Fetch reviews for this destination
  useEffect(() => {
    if (!destinationId) {
      setReviewLoading(false);
      return;
    }

    const controller = new AbortController();

    async function fetchReviews() {
      setReviewLoading(true);
      setReviewError("");

      try {
        const response = await fetch(
          `${API_URL}/api/reviews/destination/${destinationId}`,
          { signal: controller.signal }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Unable to load reviews.");
        }

        setReviews(Array.isArray(result.data) ? result.data : []);
        setAverageRating(Number(result.averageRating) || 0);
        setTotalReviews(Number(result.totalReviews) || 0);
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Reviews fetch error:", err);
          setReviewError(err.message || "Unable to load reviews.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setReviewLoading(false);
        }
      }
    }

    fetchReviews();

    return () => controller.abort();
  }, [destinationId]);

  // Find the logged-in user's review, if one exists
  const myReview = currentUserId
    ? reviews.find((review) => {
        const reviewUserId =
          typeof review.user === "object"
            ? review.user?._id
            : review.user;

        return String(reviewUserId) === String(currentUserId);
      })
    : null;

  // Submit a new review or update the existing one
  async function handleReviewSubmit(event) {
    event.preventDefault();
    setReviewMessage("");
    setReviewError("");

    if (!token) {
      navigate("/login", {
        state: { message: "Please log in to write a review." },
      });
      return;
    }

    if (!Number.isInteger(Number(reviewRating)) || reviewRating < 1 || reviewRating > 5) {
      setReviewError("Please select a rating between 1 and 5.");
      return;
    }

    if (reviewComment.trim().length < 5) {
      setReviewError("Your review must contain at least 5 characters.");
      return;
    }

    try {
      setReviewSubmitting(true);

      const isEditing = Boolean(editingReviewId);
      const url = isEditing
        ? `${API_URL}/api/reviews/${editingReviewId}`
        : `${API_URL}/api/reviews`;

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(
          isEditing
            ? { rating: Number(reviewRating), comment: reviewComment.trim() }
            : {
                destinationId,
                rating: Number(reviewRating),
                comment: reviewComment.trim(),
              }
        ),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to submit review.");
      }

      setReviewMessage(result.message || "Review saved successfully.");
      setReviewComment("");
      setReviewRating(5);
      setEditingReviewId(null);

      // Refresh review list and average rating
      const refreshResponse = await fetch(
        `${API_URL}/api/reviews/destination/${destinationId}`
      );
      const refreshed = await refreshResponse.json();

      if (refreshResponse.ok) {
        setReviews(Array.isArray(refreshed.data) ? refreshed.data : []);
        setAverageRating(Number(refreshed.averageRating) || 0);
        setTotalReviews(Number(refreshed.totalReviews) || 0);
      }
    } catch (err) {
      setReviewError(err.message);
    } finally {
      setReviewSubmitting(false);
    }
  }

  // Load an existing review into the form for editing
  function handleEditReview(review) {
    setEditingReviewId(review._id);
    setReviewRating(review.rating);
    setReviewComment(review.comment);
    setReviewMessage("");
    setReviewError("");

    document
      .getElementById("destination-review-form")
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  // Delete the logged-in user's review
  async function handleDeleteReview(reviewId) {
    if (!window.confirm("Are you sure you want to delete your review?")) {
      return;
    }

    setReviewMessage("");
    setReviewError("");

    try {
      const response = await fetch(
        `${API_URL}/api/reviews/${reviewId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to delete review.");
      }

      setReviewMessage(result.message || "Review deleted successfully.");
      setEditingReviewId(null);
      setReviewComment("");
      setReviewRating(5);

      const refreshResponse = await fetch(
        `${API_URL}/api/reviews/destination/${destinationId}`
      );
      const refreshed = await refreshResponse.json();

      if (refreshResponse.ok) {
        setReviews(Array.isArray(refreshed.data) ? refreshed.data : []);
        setAverageRating(Number(refreshed.averageRating) || 0);
        setTotalReviews(Number(refreshed.totalReviews) || 0);
      }
    } catch (err) {
      setReviewError(err.message);
    }
  }

  return (
    <div className="hidden-gems-page">

      {/* Header */}
      <section className="hidden-gems-header">
        <button
          className="back-button"
          onClick={() => navigate("/explore")}
        >
          ← Back to Explore
        </button>

        <p className="section-label">
          DISCOVER SOMETHING DIFFERENT
        </p>

        <h1>
          Hidden Gems in <span>{destinationName}</span>
        </h1>

        <p className="header-description">
          Explore nearby waterfalls, viewpoints, historic places,
          beaches and other interesting destinations.
        </p>

        <div className="hidden-gems-stats">
          <div className="stat-card">
            <strong>{gems.length}</strong>
            <span>Places discovered</span>
          </div>

          <div className="stat-card">
            <strong>{Math.max(categories.length - 1, 0)}</strong>
            <span>Categories</span>
          </div>

          <div className="stat-card">
            <strong>10 KM</strong>
            <span>Search radius</span>
          </div>
        </div>
      </section>

      {/* Destination Weather */}
      {hasCoordinates && (
        <section className="hidden-gems-weather-section">
          <WeatherCard
            latitude={latitude}
            longitude={longitude}
          />
        </section>
      )}

      {/* Nearby discoveries */}
      <section className="hidden-gems-content">

        <div className="hidden-gems-section-heading">
          <div>
            <h2>Nearby Discoveries</h2>
            <p>
              Potential hidden gems around {destinationName}
            </p>
          </div>

          {imagesLoading && (
            <span className="image-loading-label">
              Finding images...
            </span>
          )}
        </div>

        {/* Category filters */}
        {categories.length > 1 && (
          <div className="gem-category-filters">
            {categories.map((category) => (
              <button
                key={category}
                className={
                  selectedCategory === category ? "active" : ""
                }
                onClick={() => setSelectedCategory(category)}
              >
                {category === "All"
                  ? "🌍 All Places"
                  : `${getCategoryIcon(category)} ${category}`}
              </button>
            ))}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="gems-message">
            <div className="loading-spinner"></div>
            <h3>Discovering nearby places...</h3>
            <p>Please wait while we find attractions.</p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="gems-message error-message">
            <h3>Unable to load hidden gems</h3>
            <p>{error}</p>

            <button onClick={() => navigate("/explore")}>
              Back to Explore
            </button>
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && filteredGems.length === 0 && (
          <div className="gems-message">
            <h3>No places found</h3>
            <p>
              No attractions were returned for this destination.
              Try another destination or check the API response.
            </p>
          </div>
        )}

        {/* Attraction cards */}
        {!loading && !error && filteredGems.length > 0 && (
          <div className="hidden-gems-grid">
            {filteredGems.map((gem) => {
              const image = getGemImage(gem);

              return (
                <article
                  className="hidden-gem-card"
                  key={
                    gem.osmType && gem.osmId
                      ? `${gem.osmType}-${gem.osmId}`
                      : `${gem.name}-${gem.latitude}-${gem.longitude}`
                  }
                >
                  {/* Image */}
                  <div className="gem-image-container">
                    {image?.imageUrl ? (
                      <>
                        <img
                          src={image.imageUrl}
                          alt={gem.name}
                          className="gem-place-image"
                          loading="lazy"
                          onError={(event) => {
                            event.currentTarget.style.display = "none";
                          }}
                        />

                        <div className="gem-image-credit">
                          {image.author && (
                            <span>Photo: {image.author}</span>
                          )}

                          {image.license && (
                            <span> · {image.license}</span>
                          )}

                          {image.imagePage && (
                            <a
                              href={image.imagePage}
                              target="_blank"
                              rel="noreferrer"
                            >
                              Source
                            </a>
                          )}
                        </div>
                      </>
                    ) : (
                      <div className="gem-image-placeholder">
                        {getCategoryIcon(gem.category)}
                      </div>
                    )}
                  </div>

                  {/* Details */}
                  <div className="gem-card-content">
                    <span className="gem-category">
                      {getCategoryIcon(gem.category)}{" "}
                      {gem.category}
                    </span>

                    <h3>{gem.name}</h3>

                    <p>
                      Discover this interesting place near{" "}
                      {destinationName}.
                    </p>

                    <div className="gem-coordinates">
                      <span>Latitude</span>
                      {gem.latitude.toFixed(5)}
                    </div>

                    <div className="gem-coordinates">
                      <span>Longitude</span>
                      {gem.longitude.toFixed(5)}
                    </div>

                    {/* Map and directions buttons */}
                    <div className="gem-card-actions">
                      <a
                        className="gem-map-link"
                        href={`https://www.openstreetmap.org/?mlat=${gem.latitude}&mlon=${gem.longitude}#map=16/${gem.latitude}/${gem.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        View Map
                      </a>

                      <button
                        className="gem-directions-button"
                        onClick={() => handleGetDirections(gem)}
                      >
                        Get Directions →
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Interactive map */}
      {!loading && !error && hasCoordinates && (
        <section className="hidden-gems-map-section">

          <div className="hidden-gems-section-heading">
            <div>
              <h2>Explore on Map</h2>
              <p>
                Find {destinationName} and nearby discoveries.
              </p>
            </div>
          </div>

          <div className="hidden-gems-map">
            <MapContainer
              center={[latitude, longitude]}
              zoom={12}
              scrollWheelZoom={true}
              style={{
                height: "450px",
                width: "100%",
              }}
            >
              <MapUpdater
                latitude={latitude}
                longitude={longitude}
              />

              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              {/* Main destination */}
              <Marker position={[latitude, longitude]}>
                <Popup>
                  <strong>{destinationName}</strong>
                  <br />
                  Main destination
                </Popup>
              </Marker>

              {/* Attraction markers */}
              {filteredGems.map((gem, index) => (
                <CircleMarker
                  key={
                    gem.osmType && gem.osmId
                      ? `${gem.osmType}-${gem.osmId}`
                      : `${gem.name}-${index}`
                  }
                  center={[
                    gem.latitude,
                    gem.longitude,
                  ]}
                  radius={8}
                  pathOptions={{
                    color: "#15803d",
                    fillColor: "#22c55e",
                    fillOpacity: 0.8,
                  }}
                >
                  <Popup>
                    <strong>{gem.name}</strong>
                    <br />
                    {gem.category}
                    <br />
                    <a
                      href={`https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${latitude},${longitude}%3B${gem.latitude},${gem.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Get directions
                    </a>
                  </Popup>
                </CircleMarker>
              ))}
            </MapContainer>
          </div>

          <p className="map-attribution">
            Map data © OpenStreetMap contributors.
          </p>
        </section>
      )}

      {/* Destination Reviews and Ratings */}
      <section className="destination-reviews-section">
        <div className="hidden-gems-section-heading">
          <div>
            <h2>Reviews & Ratings</h2>
            <p>Share your experience of {destinationName}.</p>
          </div>
        </div>

        <div className="reviews-summary">
          <div className="reviews-average">
            <strong>{averageRating.toFixed(1)}</strong>
            <span className="reviews-stars">
              {"★".repeat(Math.round(averageRating))}
              {"☆".repeat(5 - Math.round(averageRating))}
            </span>
            <small>Based on {totalReviews} {totalReviews === 1 ? "review" : "reviews"}</small>
          </div>
        </div>

        {reviewMessage && (
          <div className="review-success-message">{reviewMessage}</div>
        )}

        {reviewError && (
          <div className="review-error-message">{reviewError}</div>
        )}

        <div className="review-form-card" id="destination-review-form">
          <h3>{editingReviewId ? "Edit Your Review" : myReview ? "Your Review" : "Write a Review"}</h3>

          {!token ? (
            <p>
              Please <button type="button" className="review-inline-button" onClick={() => navigate("/login")}>log in</button> to rate and review this destination.
            </p>
          ) : myReview && !editingReviewId ? (
            <div>
              <p>You have already reviewed this destination. You can edit your review below.</p>
              <button
                type="button"
                className="review-action-button"
                onClick={() => handleEditReview(myReview)}
              >
                Edit My Review
              </button>
            </div>
          ) : (
            <form onSubmit={handleReviewSubmit}>
              <label className="review-field-label">Your Rating</label>
              <div className="review-star-picker" role="radiogroup" aria-label="Select rating">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    className={star <= reviewRating ? "review-star selected" : "review-star"}
                    onClick={() => setReviewRating(star)}
                    aria-label={`${star} star${star > 1 ? "s" : ""}`}
                    aria-pressed={reviewRating === star}
                  >
                    ★
                  </button>
                ))}
              </div>

              <label className="review-field-label" htmlFor="review-comment">
                Your Experience
              </label>
              <textarea
                id="review-comment"
                value={reviewComment}
                onChange={(event) => setReviewComment(event.target.value)}
                placeholder="Tell other travellers about your experience..."
                minLength={5}
                maxLength={1000}
                rows={4}
                required
              />

              <div className="review-form-actions">
                <button
                  type="submit"
                  className="review-action-button"
                  disabled={reviewSubmitting}
                >
                  {reviewSubmitting
                    ? "Submitting..."
                    : editingReviewId
                    ? "Update Review"
                    : "Submit Review"}
                </button>

                {editingReviewId && (
                  <button
                    type="button"
                    className="review-cancel-button"
                    onClick={() => {
                      setEditingReviewId(null);
                      setReviewComment("");
                      setReviewRating(5);
                      setReviewError("");
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          )}
        </div>

        <div className="destination-reviews-list">
          <h3>Traveller Reviews ({totalReviews})</h3>

          {reviewLoading ? (
            <p className="reviews-empty-message">Loading reviews...</p>
          ) : reviews.length === 0 ? (
            <p className="reviews-empty-message">
              No reviews yet. Be the first to share your experience!
            </p>
          ) : (
            reviews.map((review) => {
              const reviewUserId =
                typeof review.user === "object"
                  ? review.user?._id
                  : review.user;

              const isMyReview =
                currentUserId &&
                String(reviewUserId) === String(currentUserId);

              return (
                <article className="destination-review-card" key={review._id}>
                  <div className="destination-review-top">
                    <div>
                      <strong>
                        {typeof review.user === "object"
                          ? review.user?.name || "Traveller"
                          : "Traveller"}
                      </strong>
                      <div className="review-display-stars">
                        {"★".repeat(review.rating)}
                        {"☆".repeat(5 - review.rating)}
                      </div>
                    </div>

                    <small>
                      {review.createdAt
                        ? new Date(review.createdAt).toLocaleDateString()
                        : ""}
                    </small>
                  </div>

                  <p>{review.comment}</p>

                  {isMyReview && (
                    <div className="review-owner-actions">
                      <button
                        type="button"
                        onClick={() => handleEditReview(review)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteReview(review._id)}
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </section>

      {/* Data source note */}
      <section className="hidden-gems-note">
        <p>
          <strong>Data sources:</strong> OpenStreetMap,
          Wikimedia Commons and Wikidata. Image availability
          varies by attraction. Verify place details before
          travelling.
        </p>
      </section>

    </div>
  );
}
