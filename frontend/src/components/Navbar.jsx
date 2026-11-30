
import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import "./Navbar.css";

function Navbar() {
  const navigate = useNavigate();

  // Check whether a user is logged in
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || null;
    } catch {
      return null;
    }
  });

  // Logout functionality
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setUser(null);

    navigate("/login", {
      replace: true,
      state: {
        message: "You have been logged out successfully. Please login again.",
      },
    });
  };

  return (
    <nav className="navbar">

      {/* LOGO */}
      <NavLink to="/" className="logo">
        <span className="logo-icon">✈</span>
        Travel<span>Genie</span>
      </NavLink>

      {/* NAVIGATION LINKS */}
      <div className="nav-links">

        <NavLink to="/" end>
          Home
        </NavLink>

        <NavLink to="/explore">
          Explore
        </NavLink>

        <NavLink to="/plan-trip">
          AI Trip Planner
        </NavLink>

        <NavLink to="/travel-assistant">
          Travel Assistant
        </NavLink>

        <NavLink to="/budget-planner">
          Budget Planner
        </NavLink>

        <NavLink to="/map">
          Nearby Attractions
        </NavLink>

        <NavLink to="/about">
          About
        </NavLink>

        {/* USER LINKS - Only visible after login */}
        {user && (
          <>
            <NavLink to="/my-trips">
              My Trips
            </NavLink>

            <NavLink to="/favorites">
              ❤️ My Favorites
            </NavLink>
          </>
        )}

      </div>

      {/* AUTHENTICATION ACTIONS */}
      <div className="nav-actions">

        {user ? (
          <>
            {/* CLICK NAME TO OPEN PROFILE */}
            <button
              className="welcome-user profile-link"
              onClick={() => navigate("/profile")}
              title="View My Profile"
            >
              👤 Hi, {user.name}
            </button>

            <button
              className="signup-btn"
              onClick={handleLogout}
            >
              Logout
            </button>
          </>
        ) : (
          <>
            <button
              className="login-btn"
              onClick={() => navigate("/login")}
            >
              Login
            </button>

            <button
              className="signup-btn"
              onClick={() => navigate("/signup")}
            >
              Sign Up
            </button>
          </>
        )}

      </div>

    </nav>
  );
}

export default Navbar;
