
import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";

import Home from "./pages/Home";
import Explore from "./pages/Explore";
import PlanTrip from "./pages/PlanTrip";
import Map from "./pages/Map";
import About from "./pages/About";
import Signup from "./pages/Signup";
import Login from "./pages/Login";
import "./App.css";

function App() {
  return (
    <div className="app">
      <Navbar />

      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/plan-trip" element={<PlanTrip />} />
          <Route path="/map" element={<Map />} />
          <Route path="/about" element={<About />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/login" element={<Login />} />
        </Routes>
      </main>

      <footer className="footer">
        <a href="/" className="logo">
          ✈ Travel<span>Genie</span>
        </a>

        <p>Explore more. Travel smarter. Discover India.</p>

        <p className="copyright">
          © 2026 TravelGenie AI. All rights reserved.
        </p>
      </footer>
    </div>
  );
}

export default App;
