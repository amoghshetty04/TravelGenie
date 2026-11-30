
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

function Favorites() {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const fetchFavorites = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("http://localhost:8000/api/favorites", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to load favorites");
      }

      setFavorites(result.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFavorites();
  }, []);

  const removeFavorite = async (destinationId) => {
    try {
      const response = await fetch(
        `http://localhost:8000/api/favorites/${destinationId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Could not remove favorite");
      }

      setFavorites((previous) =>
        previous.filter(
          (item) => item.destination?._id !== destinationId
        )
      );
    } catch (err) {
      alert(err.message);
    }
  };

  if (loading) {
    return <div className="favorites-page"><h2>Loading your favorites...</h2></div>;
  }

  if (error) {
    return <div className="favorites-page"><h2>{error}</h2></div>;
  }

  return (
    <div className="favorites-page">
      <div className="favorites-header">
        <h1>My Favorites ❤️</h1>
        <p>Your saved travel destinations in one place.</p>
      </div>

      {favorites.length === 0 ? (
        <div className="favorites-empty">
          <h2>No favorites yet!</h2>
          <p>Explore destinations and tap the heart icon to save places.</p>
          <button onClick={() => navigate("/explore")}>
            Explore Destinations
          </button>
        </div>
      ) : (
        <div className="destination-grid">
          {favorites.map((item) => {
            const place = item.destination;

            if (!place) return null;

            return (
              <div className="destination-card" key={item._id}>
                <div className="destination-image-container">
                  {place.imageUrl ? (
                    <img
                      src={place.imageUrl}
                      alt={place.name}
                      className="destination-image"
                    />
                  ) : (
                    <div className="destination-placeholder">
                      No Image Available
                    </div>
                  )}
                </div>

                <div className="destination-content">
                  <h3>{place.name}</h3>
                  <p>{place.district ? `${place.district}, ` : ""}{place.state}</p>
                  <p>{place.description}</p>

                  <div className="favorite-card-actions">
                    <button
                      onClick={() =>
                        navigate(`/hidden-gems/${place._id}`)
                      }
                    >
                      Explore
                    </button>

                    <button
                      className="remove-favorite-button"
                      onClick={() => removeFavorite(place._id)}
                    >
                      Remove ❤️
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Favorites;
