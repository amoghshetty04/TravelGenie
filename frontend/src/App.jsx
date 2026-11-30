
import { Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";

import Home from "./pages/Home";
import Explore from "./pages/Explore";
import PlanTrip from "./pages/PlanTrip";
import Map from "./pages/Map";
import About from "./pages/About";
import Signup from "./pages/Signup";
import Login from "./pages/Login";
import MyTrips from "./pages/MyTrips";
import HiddenGems from "./pages/HiddenGems";
import BudgetPlanner from "./pages/BudgetPlanner";
import TravelAssistant from "./pages/TravelAssistant";
import Favorites from "./pages/Favorites";
import Profile from "./pages/Profile";

import "./App.css";

function App() {
  return (
    <div className="app">

      <Navbar />

      <main>
        <Routes>

          {/* PUBLIC ROUTES */}

          <Route path="/" element={<Home />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/plan-trip" element={<PlanTrip />} />
          <Route path="/map" element={<Map />} />
          <Route path="/about" element={<About />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/login" element={<Login />} />

          <Route
            path="/budget-planner"
            element={<BudgetPlanner />}
          />

          <Route
            path="/travel-assistant"
            element={<TravelAssistant />}
          />

          <Route
            path="/hidden-gems/:destinationId"
            element={<HiddenGems />}
          />

          {/* PROTECTED ROUTES */}

          <Route element={<ProtectedRoute />}>

            <Route
              path="/my-trips"
              element={<MyTrips />}
            />

            <Route
              path="/favorites"
              element={<Favorites />}
            />

            <Route
              path="/profile"
              element={<Profile />}
            />

          </Route>

        </Routes>
      </main>

      {/* FOOTER */}

      <footer className="footer">

        <a href="/" className="logo">
          ✈ Travel<span>Genie</span>
        </a>

        <p>
          Explore more. Travel smarter. Discover India.
        </p>

        <p className="copyright">
          © 2026 TravelGenie AI. All rights reserved.
        </p>

      </footer>

    </div>
  );
}

export default App;
