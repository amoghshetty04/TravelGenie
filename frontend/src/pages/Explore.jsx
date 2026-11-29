
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

function Explore() {
  const navigate = useNavigate();

  // Destination states
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Search and filter states
  const [search, setSearch] = useState("");
  const [selectedState, setSelectedState] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");

  // Pagination states
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalDestinations, setTotalDestinations] = useState(0);

  const limit = 8;

  // Fetch destinations from backend
  useEffect(() => {
    const fetchDestinations = async () => {
      try {
        setLoading(true);
        setError("");

        const params = new URLSearchParams();

        if (search.trim()) {
          params.append("search", search.trim());
        }

        if (selectedState) {
          params.append("state", selectedState);
        }

        if (selectedCategory) {
          params.append("category", selectedCategory);
        }

        params.append("page", page);
        params.append("limit", limit);

        const response = await fetch(
          `http://localhost:8000/api/destinations?${params.toString()}`
        );

        if (!response.ok) {
          throw new Error("Failed to fetch destinations");
        }

        const result = await response.json();

        setDestinations(result.data || []);
        setTotalPages(result.totalPages || 1);
        setTotalDestinations(result.total || 0);

      } catch (err) {
        console.error("Error fetching destinations:", err);
        setError("Unable to load destinations. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchDestinations();
  }, [search, selectedState, selectedCategory, page]);

  // Clear filters
  const clearFilters = () => {
    setSearch("");
    setSelectedState("");
    setSelectedCategory("");
    setPage(1);
  };

  // Search handler
  const handleSearchChange = (value) => {
    setSearch(value);
    setPage(1);
  };

  // State filter handler
  const handleStateChange = (value) => {
    setSelectedState(value);
    setPage(1);
  };

  // Category filter handler
  const handleCategoryChange = (value) => {
    setSelectedCategory(value);
    setPage(1);
  };

  // Navigate to Hidden Gems page
  const handleExploreDestination = (place) => {
    const coordinates = place.location?.coordinates;

    if (
      !Array.isArray(coordinates) ||
      coordinates.length !== 2 ||
      !Number.isFinite(coordinates[0]) ||
      !Number.isFinite(coordinates[1])
    ) {
      alert("Coordinates are unavailable for this destination.");
      return;
    }

    // GeoJSON coordinates: [longitude, latitude]
    navigate(`/hidden-gems/${place._id}`, {
      state: {
        name: place.name,
        state: place.state,
        longitude: coordinates[0],
        latitude: coordinates[1],
      },
    });
  };

  return (
    <section className="destinations-section" id="destinations">

      {/* PAGE HEADING */}
      <div className="section-heading">
        <p className="eyebrow">EXPLORE INDIA</p>

        <h2>Popular Destinations</h2>

        <p>
          Find inspiration for your next unforgettable journey.
          Select a destination to discover its hidden gems.
        </p>
      </div>

      {/* SEARCH */}
      <div className="destination-search">
        <input
          type="text"
          placeholder="Search destinations..."
          value={search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
      </div>

      {/* FILTERS */}
      <div className="destination-filters">

        <select
          value={selectedState}
          onChange={(e) => handleStateChange(e.target.value)}
        >
          <option value="">All States</option>
          <option value="Karnataka">Karnataka</option>
          <option value="Kerala">Kerala</option>
          <option value="Rajasthan">Rajasthan</option>
          <option value="Uttar Pradesh">Uttar Pradesh</option>
          <option value="Tamil Nadu">Tamil Nadu</option>
        </select>

        <select
          value={selectedCategory}
          onChange={(e) => handleCategoryChange(e.target.value)}
        >
          <option value="">All Categories</option>
          <option value="Nature">Nature</option>
          <option value="Adventure">Adventure</option>
          <option value="History">History</option>
          <option value="Food">Food</option>
          <option value="Culture">Culture</option>
          <option value="Relaxation">Relaxation</option>
        </select>

        <button
          type="button"
          className="explore-btn"
          onClick={clearFilters}
        >
          Clear Filters
        </button>

      </div>

      {/* DESTINATION CARDS */}
      <div className="destination-grid">

        {loading ? (
          <p>Loading destinations...</p>
        ) : error ? (
          <p>{error}</p>
        ) : destinations.length === 0 ? (
          <p>No destinations found. Try different filters.</p>
        ) : (
          destinations.map((place) => (
            <article
              className="destination-card"
              key={place._id}
            >

              {/* IMAGE */}
              <div className="destination-image-container">

                <img
                  src={place.imageUrl || ""}
                  alt={place.name}
                  onError={(e) => {
                    e.currentTarget.style.display = "none";

                    if (e.currentTarget.nextElementSibling) {
                      e.currentTarget.nextElementSibling.style.display = "flex";
                    }
                  }}
                />

                <div className="destination-image-placeholder">
                  Image unavailable
                </div>

              </div>

              {/* DESTINATION DETAILS */}
              <div className="destination-info">

                <p>{place.state}, India</p>

                <div className="category-badges">
                  {place.categories?.map((category) => (
                    <span
                      className="category-badge"
                      key={category}
                    >
                      {category}
                    </span>
                  ))}
                </div>

                <h3>{place.name}</h3>

                <p className="destination-description">
                  {place.description ||
                    "Discover this beautiful destination."}
                </p>

                <button
                  type="button"
                  className="explore-btn"
                  onClick={() => handleExploreDestination(place)}
                >
                  Discover Hidden Gems →
                </button>

              </div>
            </article>
          ))
        )}

      </div>

      {/* PAGINATION */}
      {!loading && !error && destinations.length > 0 && (
        <div className="pagination">

          <p>
            Showing {destinations.length} of {totalDestinations} destinations
          </p>

          <div className="pagination-buttons">

            <button
              type="button"
              className="explore-btn"
              disabled={page === 1}
              onClick={() => setPage((prev) => prev - 1)}
            >
              ← Previous
            </button>

            <span>
              Page {page} of {totalPages}
            </span>

            <button
              type="button"
              className="explore-btn"
              disabled={page >= totalPages}
              onClick={() => setPage((prev) => prev + 1)}
            >
              Next →
            </button>

          </div>
        </div>
      )}

    </section>
  );
}

export default Explore;
