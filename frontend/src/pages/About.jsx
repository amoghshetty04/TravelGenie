
function About() {
  const features = [
    {
      icon: "🤖",
      title: "AI Trip Planner",
      description:
        "Generate personalized day-wise travel itineraries based on your destination, budget, interests and travel duration.",
    },
    {
      icon: "📍",
      title: "Destination Discovery",
      description:
        "Explore destinations across India with search, category filters and useful destination information.",
    },
    {
      icon: "🗺️",
      title: "Nearby Attractions",
      description:
        "Discover nearby tourist attractions through interactive maps powered by OpenStreetMap.",
    },
    {
      icon: "💰",
      title: "Smart Budget Planning",
      description:
        "Get estimated trip expenses to help organize your travel within your planned budget.",
    },
    {
      icon: "✨",
      title: "Hidden Gems",
      description:
        "Discover interesting places and attractions beyond the usual tourist destinations.",
    },
    {
      icon: "💬",
      title: "AI Travel Assistant",
      description:
        "Get AI-powered travel suggestions and assistance while planning your journey.",
    },
  ];

  const technologies = [
    "React.js",
    "Vite",
    "Node.js",
    "Express.js",
    "MongoDB",
    "Google Gemini",
    "Groq",
    "Leaflet",
    "OpenStreetMap",
  ];

  return (
    <section className="about-page">

      {/* HERO */}
      <div className="about-hero">
        <p className="eyebrow">GET TO KNOW US</p>

        <h1>About TravelGenie AI</h1>

        <p>
          Explore more. Travel smarter. Discover India.
        </p>

        <p className="about-description">
          TravelGenie is an AI-powered travel planning and
          destination discovery platform designed to make
          travelling easier, smarter and more personalized.
          It helps travellers discover destinations, plan
          itineraries and explore nearby attractions in one place.
        </p>
      </div>

      {/* OUR MISSION */}
      <div className="about-mission">
        <h2>Our Mission</h2>

        <p>
          Our mission is to simplify travel planning by combining
          Artificial Intelligence with location-based technology.
          We aim to help travellers make informed decisions,
          discover interesting places and create personalized
          travel experiences.
        </p>
      </div>

      {/* FEATURES */}
      <div className="about-features">
        <div className="section-heading">
          <p className="eyebrow">WHAT WE OFFER</p>
          <h2>Explore TravelGenie Features</h2>
          <p>
            Everything you need to plan a smarter trip.
          </p>
        </div>

        <div className="about-feature-grid">
          {features.map((feature, index) => (
            <div className="about-feature-card" key={index}>
              <div className="about-feature-icon">
                {feature.icon}
              </div>

              <h3>{feature.title}</h3>

              <p>{feature.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* TECHNOLOGY */}
      <div className="about-technology">
        <div className="section-heading">
          <p className="eyebrow">BUILT WITH TECHNOLOGY</p>
          <h2>Our Technology Stack</h2>
          <p>
            Technologies used to build the TravelGenie platform.
          </p>
        </div>

        <div className="technology-list">
          {technologies.map((technology) => (
            <span className="technology-tag" key={technology}>
              {technology}
            </span>
          ))}
        </div>
      </div>

      {/* CLOSING */}
      <div className="about-closing">
        <h2>Your Next Adventure Starts Here!</h2>

        <p>
          Let TravelGenie help you discover new destinations
          and plan your next journey.
        </p>
      </div>

    </section>
  );
}

export default About;
