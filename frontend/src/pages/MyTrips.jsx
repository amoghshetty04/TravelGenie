
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

function MyTrips() {
  const navigate = useNavigate();

  const [trips, setTrips] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedTripId, setExpandedTripId] = useState(null);
  const [deletingTripId, setDeletingTripId] = useState(null);

  // Fetch saved trips
  const fetchTrips = async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/login", {
        state: {
          message: "Please login to view your saved trips.",
        },
      });
      return;
    }

    try {
      setIsLoading(true);
      setError("");

      const response = await fetch(
        "http://localhost:8000/api/trips",
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to fetch your trips."
        );
      }

      setTrips(result.trips || []);
    } catch (err) {
      console.error("Fetch trips error:", err);
      setError(err.message || "Something went wrong.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTrips();
  }, []);

  // Delete a saved trip
  const handleDeleteTrip = async (tripId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this saved trip?"
    );

    if (!confirmDelete) return;

    const token = localStorage.getItem("token");

    try {
      setDeletingTripId(tripId);

      const response = await fetch(
        `http://localhost:8000/api/trips/${tripId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to delete trip."
        );
      }

      setTrips((previousTrips) =>
        previousTrips.filter((trip) => trip._id !== tripId)
      );

      if (expandedTripId === tripId) {
        setExpandedTripId(null);
      }
    } catch (err) {
      console.error("Delete trip error:", err);
      alert(err.message || "Unable to delete trip.");
    } finally {
      setDeletingTripId(null);
    }
  };

  // Format travel date
  const formatDate = (date) => {
    if (!date) return "Date not available";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  return (
    <section className="page-container my-trips-page">

      {/* PAGE HEADING */}
      <div className="section-heading">
        <p className="eyebrow">YOUR TRAVEL COLLECTION</p>

        <h2>My Trips</h2>

        <p>
          View and manage all your saved travel itineraries in one place.
        </p>
      </div>

      {/* LOADING */}
      {isLoading && (
        <div className="my-trips-status">
          <h3>Loading your trips...</h3>
          <p>Please wait while we fetch your saved itineraries.</p>
        </div>
      )}

      {/* ERROR */}
      {!isLoading && error && (
        <div className="my-trips-status">
          <p className="map-error">{error}</p>

          <button
            className="primary-btn"
            onClick={fetchTrips}
          >
            Try Again
          </button>
        </div>
      )}

      {/* EMPTY STATE */}
      {!isLoading && !error && trips.length === 0 && (
        <div className="my-trips-empty">
          <div className="empty-trip-icon">✈️</div>

          <h3>No Saved Trips Yet</h3>

          <p>
            Your saved AI-generated itineraries will appear here.
          </p>

          <button
            className="primary-btn"
            onClick={() => navigate("/plan-trip")}
          >
            Plan Your First Trip →
          </button>
        </div>
      )}

      {/* SAVED TRIPS */}
      {!isLoading && !error && trips.length > 0 && (
        <>
          <div className="my-trips-count">
            <h3>Your Saved Trips</h3>
            <span>{trips.length} {trips.length === 1 ? "Trip" : "Trips"}</span>
          </div>

          <div className="my-trips-grid">
            {trips.map((trip) => (
              <article className="saved-trip-card" key={trip._id}>

                <div className="saved-trip-header">
                  <div>
                    <p className="saved-trip-label">
                      YOUR DESTINATION
                    </p>

                    <h3>{trip.destination}</h3>
                  </div>

                  <span className="saved-trip-icon">✈️</span>
                </div>

                <div className="saved-trip-details">

                  <div className="saved-trip-detail">
                    <span>📅 Travel Date</span>
                    <strong>{formatDate(trip.travelDate)}</strong>
                  </div>

                  <div className="saved-trip-detail">
                    <span>⏳ Duration</span>
                    <strong>{trip.duration}</strong>
                  </div>

                  <div className="saved-trip-detail">
                    <span>👥 Travellers</span>
                    <strong>{trip.travellers}</strong>
                  </div>

                  <div className="saved-trip-detail">
                    <span>💰 Budget</span>
                    <strong>{trip.budget}</strong>
                  </div>

                </div>

                {trip.interests?.length > 0 && (
                  <div className="saved-trip-interests">
                    <span>Interests</span>

                    <div className="saved-trip-tags">
                      {trip.interests.map((interest) => (
                        <span key={interest}>{interest}</span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="saved-trip-actions">
                  <button
                    type="button"
                    className="view-trip-btn"
                    onClick={() =>
                      setExpandedTripId(
                        expandedTripId === trip._id
                          ? null
                          : trip._id
                      )
                    }
                  >
                    {expandedTripId === trip._id
                      ? "Hide Itinerary"
                      : "View Itinerary"}
                  </button>

                  <button
                    type="button"
                    className="delete-trip-btn"
                    onClick={() => handleDeleteTrip(trip._id)}
                    disabled={deletingTripId === trip._id}
                  >
                    {deletingTripId === trip._id
                      ? "Deleting..."
                      : "Delete"}
                  </button>
                </div>

                {/* EXPANDED ITINERARY */}
                {expandedTripId === trip._id && (
                  <div className="saved-trip-itinerary">
                    <h4>AI Generated Itinerary</h4>

                    <p className="saved-trip-provider">
                      Generated by {trip.aiProvider || "AI"}
                    </p>

                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {trip.itinerary || "No itinerary available."}
                    </ReactMarkdown>
                  </div>
                )}

              </article>
            ))}
          </div>
        </>
      )}

    </section>
  );
}

export default MyTrips;
