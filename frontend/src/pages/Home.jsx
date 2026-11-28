
import { Link } from "react-router-dom";

function Home() {
  return (
    <>
      {/* HERO SECTION */}
      <section className="hero" id="home">
        <div className="hero-content">
          <p className="eyebrow">
            YOUR PERSONAL AI TRAVEL COMPANION
          </p>

          <h1>
            Discover Your Next
            <br />
            <span>Adventure</span>
          </h1>

          <p className="hero-description">
            Explore amazing destinations, discover hidden gems and create
            personalized travel itineraries with the power of AI.
          </p>

          <div className="hero-buttons">
            <Link to="/plan-trip" className="primary-btn">
              Plan My Trip <span>→</span>
            </Link>

            <Link to="/explore" className="secondary-btn">
              Explore Destinations
            </Link>
          </div>

          <div className="hero-stats">
            <div>
              <h3>100+</h3>
              <p>Destinations</p>
            </div>

            <div>
              <h3>AI Powered</h3>
              <p>Trip Planning</p>
            </div>

            <div>
              <h3>24/7</h3>
              <p>Travel Assistant</p>
            </div>
          </div>
        </div>
      </section>

      {/* AI FEATURES */}
      <section className="ai-section">
        <div className="ai-content">
          <p className="eyebrow">
            TRAVEL SMARTER WITH AI
          </p>

          <h2>Your Journey, Planned by Intelligence.</h2>

          <p>
            From personalized itineraries to hidden attractions and budget
            estimates, TravelGenie helps you plan your journey with less effort
            and more discovery.
          </p>

          <Link to="/plan-trip" className="primary-btn">
            Start Planning →
          </Link>
        </div>

        <div className="ai-features">
          <div className="feature-card">
            <span>✦</span>
            <h3>AI Trip Planner</h3>
            <p>Create personalized day-wise travel itineraries.</p>
          </div>

          <div className="feature-card">
            <span>⌖</span>
            <h3>Hidden Gems</h3>
            <p>Discover interesting places beyond popular attractions.</p>
          </div>

          <div className="feature-card">
            <span>₹</span>
            <h3>Smart Budget</h3>
            <p>Organize your travel expenses and budget.</p>
          </div>

          <div className="feature-card">
            <span>☁</span>
            <h3>Travel Assistant</h3>
            <p>Get AI-powered answers to your travel questions.</p>
          </div>
        </div>
      </section>
    </>
  );
}

export default Home;
