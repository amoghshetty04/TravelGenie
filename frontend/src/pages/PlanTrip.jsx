
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// Split the AI response into separate sections
function parseItinerary(markdown) {
  const lines = markdown.split("\n");

  const days = [];
  const intro = [];
  const summary = [];
  const tips = [];

  let currentDay = null;
  let section = "intro";

  for (const line of lines) {
    const dayMatch = line.match(
      /^##\s+Day\s+(\d+)\s*[-–:]\s*(.*)$/i
    );

    if (dayMatch) {
      currentDay = {
        number: Number(dayMatch[1]),
        title: dayMatch[2].trim(),
        content: [line],
      };

      days.push(currentDay);
      section = "day";
      continue;
    }

    if (/^##\s+Trip Summary\s*$/i.test(line)) {
      section = "summary";
      summary.push(line);
      currentDay = null;
      continue;
    }

    if (/^##\s+Travel Tips\s*$/i.test(line)) {
      section = "tips";
      tips.push(line);
      currentDay = null;
      continue;
    }

    if (section === "intro") {
      intro.push(line);
    } else if (section === "day" && currentDay) {
      currentDay.content.push(line);
    } else if (section === "summary") {
      summary.push(line);
    } else if (section === "tips") {
      tips.push(line);
    }
  }

  return {
    intro: intro.join("\n").trim(),
    days,
    summary: summary.join("\n").trim(),
    tips: tips.join("\n").trim(),
  };
}

function PlanTrip() {
  const navigate = useNavigate();

  // Trip planner states
  const [destination, setDestination] = useState("");
  const [duration, setDuration] = useState("3 Days");
  const [budget, setBudget] = useState("₹10,000 - ₹20,000");
  const [tripDate, setTripDate] = useState("");
  const [travellers, setTravellers] = useState("2");
  const [interests, setInterests] = useState([]);

  // AI states
  const [isGenerating, setIsGenerating] = useState(false);
  const [itinerary, setItinerary] = useState("");
  const [aiError, setAiError] = useState("");
  const [aiProvider, setAiProvider] = useState("");

  // Itinerary navigation state
  const [selectedSection, setSelectedSection] = useState("day-1");

  // Save trip states
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  const parsedItinerary = itinerary
    ? parseItinerary(itinerary)
    : null;

  // Handle interest selection
  const handleInterestChange = (interest) => {
    setInterests((prev) =>
      prev.includes(interest)
        ? prev.filter((item) => item !== interest)
        : [...prev, interest]
    );
  };

  // Generate AI itinerary
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!destination.trim()) {
      alert("Please enter a destination!");
      return;
    }

    if (!tripDate) {
      alert("Please select your travel date!");
      return;
    }

    if (interests.length === 0) {
      alert("Please select at least one interest!");
      return;
    }

    try {
      setIsGenerating(true);
      setItinerary("");
      setAiError("");
      setAiProvider("");
      setSaveMessage("");
      setSelectedSection("day-1");

      const response = await fetch(
        "http://localhost:8000/api/ai/generate-itinerary",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            destination: destination.trim(),
            duration,
            travellers,
            budget,
            interests,
            travelDate: tripDate,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to generate itinerary."
        );
      }

      const generatedItinerary = result.itinerary || "";

      setItinerary(generatedItinerary);
      setAiProvider(result.provider || "AI");

      const parsed = parseItinerary(generatedItinerary);

      if (parsed.days.length > 0) {
        setSelectedSection(`day-${parsed.days[0].number}`);
      } else {
        setSelectedSection("full");
      }

      // Scroll to generated itinerary
      setTimeout(() => {
        document
          .getElementById("itinerary")
          ?.scrollIntoView({ behavior: "smooth" });
      }, 100);

    } catch (err) {
      console.error("AI itinerary error:", err);

      setAiError(
        err.message || "Unable to generate itinerary. Please try again."
      );
    } finally {
      setIsGenerating(false);
    }
  };

  // Save generated trip to MongoDB
  const handleSaveTrip = async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/login", {
        state: {
          message: "Please login to save your trip.",
        },
      });
      return;
    }

    if (!itinerary) {
      setSaveMessage("Please generate an itinerary first.");
      return;
    }

    try {
      setIsSaving(true);
      setSaveMessage("");

      const response = await fetch(
        "http://localhost:8000/api/trips",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            destination: destination.trim(),
            travelDate: tripDate,
            duration,
            travellers: Number(travellers),
            budget,
            interests,
            itinerary,
            aiProvider,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to save trip."
        );
      }

      setSaveMessage("Trip saved successfully!");

    } catch (error) {
      console.error("Save trip error:", error);

      setSaveMessage(
        error.message || "Unable to save trip."
      );
    } finally {
      setIsSaving(false);
    }
  };

  // Navigate between days
  const currentDayIndex = parsedItinerary?.days.findIndex(
    (day) => `day-${day.number}` === selectedSection
  ) ?? -1;

  const goToPreviousDay = () => {
    if (currentDayIndex > 0) {
      setSelectedSection(
        `day-${parsedItinerary.days[currentDayIndex - 1].number}`
      );
    }
  };

  const goToNextDay = () => {
    if (
      currentDayIndex >= 0 &&
      currentDayIndex < parsedItinerary.days.length - 1
    ) {
      setSelectedSection(
        `day-${parsedItinerary.days[currentDayIndex + 1].number}`
      );
    }
  };

  // Get the currently selected content
  const getSelectedContent = () => {
    if (!parsedItinerary) return "";

    if (selectedSection === "full") {
      return itinerary;
    }

    if (selectedSection === "summary") {
      return parsedItinerary.summary;
    }

    if (selectedSection === "tips") {
      return parsedItinerary.tips;
    }

    const selectedDay = parsedItinerary.days.find(
      (day) => `day-${day.number}` === selectedSection
    );

    return selectedDay?.content.join("\n") || "";
  };

  return (
    <section className="plan-trip-page">

      {/* PAGE HEADING */}
      <div className="section-heading">
        <p className="eyebrow">
          YOUR PERSONAL AI TRAVEL COMPANION
        </p>

        <h2>Plan Your Dream Trip</h2>

        <p>
          Tell us your preferences and let TravelGenie create
          a personalized travel itinerary for you.
        </p>
      </div>

      {/* TRIP PLANNER FORM */}
      <form className="planner-form" onSubmit={handleSubmit}>

        <div className="form-group">
          <label>Destination</label>

          <input
            type="text"
            placeholder="Where do you want to travel?"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Travel Date</label>

          <input
            type="date"
            value={tripDate}
            min={new Date().toLocaleDateString("en-CA")}
            onChange={(e) => setTripDate(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Duration</label>

          <select
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
          >
            <option>1 Day</option>
            <option>2 Days</option>
            <option>3 Days</option>
            <option>5 Days</option>
            <option>7 Days</option>
            <option>10 Days</option>
          </select>
        </div>

        <div className="form-group">
          <label>Travellers</label>

          <select
            value={travellers}
            onChange={(e) => setTravellers(e.target.value)}
          >
            <option value="1">1 Traveller</option>
            <option value="2">2 Travellers</option>
            <option value="3">3 Travellers</option>
            <option value="4">4 Travellers</option>
            <option value="5">5 Travellers</option>
            <option value="6">6 Travellers</option>
          </select>
        </div>

        <div className="form-group">
          <label>Budget</label>

          <select
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
          >
            <option>Below ₹5,000</option>
            <option>₹5,000 - ₹10,000</option>
            <option>₹10,000 - ₹20,000</option>
            <option>₹20,000 - ₹50,000</option>
            <option>Above ₹50,000</option>
          </select>
        </div>

        {/* INTERESTS */}
        <div className="form-group interests-group">
          <label>What interests you?</label>

          <div className="interest-options">
            {[
              "Adventure",
              "Nature",
              "History",
              "Food",
              "Culture",
              "Relaxation",
            ].map((interest) => (
              <label className="interest-option" key={interest}>
                <input
                  type="checkbox"
                  checked={interests.includes(interest)}
                  onChange={() => handleInterestChange(interest)}
                />

                {interest}
              </label>
            ))}
          </div>
        </div>

        {/* GENERATE BUTTON */}
        <button
          type="submit"
          className="primary-btn search-btn"
          disabled={isGenerating}
        >
          {isGenerating
            ? "Generating Itinerary..."
            : "Generate Trip →"}
        </button>

      </form>

      {/* LOADING */}
      {isGenerating && (
        <section className="itinerary-section">
          <h2>TravelGenie is planning your trip...</h2>

          <p>
            Please wait while our AI creates your personalized itinerary.
          </p>
        </section>
      )}

      {/* ERROR */}
      {aiError && (
        <section className="itinerary-section">
          <p className="map-error">{aiError}</p>
        </section>
      )}

      {/* GENERATED ITINERARY */}
      {itinerary && parsedItinerary && (
        <section className="itinerary-section" id="itinerary">

          <div className="section-heading">
            <p className="eyebrow">YOUR PERSONALIZED TRIP</p>

            <h2>Your AI Travel Itinerary</h2>

            <p>Your travel plan for {destination}</p>

            {/* AI PROVIDER */}
            {aiProvider && (
              <p className="ai-provider">
                Generated by{" "}
                <strong>
                  {aiProvider === "Groq"
                    ? "Groq (Fallback AI)"
                    : aiProvider}
                </strong>
              </p>
            )}
          </div>

          {/* INTRODUCTION */}
          {parsedItinerary.intro && (
            <div className="itinerary-content itinerary-intro">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {parsedItinerary.intro}
              </ReactMarkdown>
            </div>
          )}

          {/* ITINERARY TABS */}
          <div className="itinerary-tabs">

            {parsedItinerary.days.length > 0 ? (
              parsedItinerary.days.map((day) => (
                <button
                  key={day.number}
                  type="button"
                  className={`itinerary-tab ${
                    selectedSection === `day-${day.number}`
                      ? "active"
                      : ""
                  }`}
                  onClick={() =>
                    setSelectedSection(`day-${day.number}`)
                  }
                >
                  Day {day.number}
                </button>
              ))
            ) : (
              <button
                type="button"
                className={`itinerary-tab ${
                  selectedSection === "full" ? "active" : ""
                }`}
                onClick={() => setSelectedSection("full")}
              >
                Full Itinerary
              </button>
            )}

            {parsedItinerary.summary && (
              <button
                type="button"
                className={`itinerary-tab ${
                  selectedSection === "summary" ? "active" : ""
                }`}
                onClick={() => setSelectedSection("summary")}
              >
                Trip Summary
              </button>
            )}

            {parsedItinerary.tips && (
              <button
                type="button"
                className={`itinerary-tab ${
                  selectedSection === "tips" ? "active" : ""
                }`}
                onClick={() => setSelectedSection("tips")}
              >
                Travel Tips
              </button>
            )}

          </div>

          {/* SELECTED ITINERARY CONTENT */}
          <div className="itinerary-content">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {getSelectedContent()}
            </ReactMarkdown>
          </div>

          {/* PREVIOUS / NEXT BUTTONS */}
          {currentDayIndex !== -1 && (
            <div className="itinerary-navigation">

              <button
                type="button"
                className="itinerary-nav-btn"
                onClick={goToPreviousDay}
                disabled={currentDayIndex === 0}
              >
                ← Previous Day
              </button>

              <p>
                Day {currentDayIndex + 1} of{" "}
                {parsedItinerary.days.length}
              </p>

              <button
                type="button"
                className="itinerary-nav-btn"
                onClick={goToNextDay}
                disabled={
                  currentDayIndex === parsedItinerary.days.length - 1
                }
              >
                Next Day →
              </button>

            </div>
          )}

          {/* SAVE TRIP BUTTON */}
          <div className="save-trip-container">
            <button
              type="button"
              className="primary-btn save-trip-btn"
              onClick={handleSaveTrip}
              disabled={isSaving}
            >
              {isSaving ? "Saving Trip..." : "♡ Save This Trip"}
            </button>

            {saveMessage && (
              <p
                className={
                  saveMessage.includes("successfully")
                    ? "auth-success"
                    : "auth-error"
                }
              >
                {saveMessage}
              </p>
            )}
          </div>

        </section>
      )}

    </section>
  );
}

export default PlanTrip;
