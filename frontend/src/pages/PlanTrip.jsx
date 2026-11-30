
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { jsPDF } from "jspdf";

// =====================================
// Parse AI itinerary into sections
// =====================================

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

// =====================================
// Find destination coordinates in MongoDB
// =====================================

async function getDestinationCoordinates(destinationName) {
  try {
    const params = new URLSearchParams({
      search: destinationName,
      page: "1",
      limit: "10",
    });

    const response = await fetch(
      `http://localhost:8000/api/destinations?${params}`
    );

    if (!response.ok) {
      throw new Error("Unable to search destinations.");
    }

    const result = await response.json();

    const destinations = Array.isArray(result)
      ? result
      : Array.isArray(result.destinations)
      ? result.destinations
      : Array.isArray(result.data)
      ? result.data
      : Array.isArray(result.data?.destinations)
      ? result.data.destinations
      : [];

    const normalizedName = destinationName
      .trim()
      .toLowerCase();

    const matchedDestination =
      destinations.find(
        (place) =>
          place.name?.trim().toLowerCase() === normalizedName
      ) ||
      destinations.find(
        (place) =>
          place.name?.trim().toLowerCase().includes(normalizedName)
      );

    if (!matchedDestination) {
      console.log("Destination not found in MongoDB.");
      return null;
    }

    const coordinates =
      matchedDestination.location?.coordinates;

    if (
      !Array.isArray(coordinates) ||
      coordinates.length !== 2
    ) {
      console.log("Destination coordinates are missing.");
      return null;
    }

    const [longitude, latitude] = coordinates;

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      console.log("Invalid destination coordinates.");
      return null;
    }

    return {
      latitude,
      longitude,
    };

  } catch (error) {
    console.error("Destination coordinate lookup:", error);
    return null;
  }
}

// =====================================
// Main PlanTrip component
// =====================================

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
  const [weatherAvailable, setWeatherAvailable] = useState(false);

  // Official backend budget state
  const [budgetPlan, setBudgetPlan] = useState(null);

  // Itinerary navigation state
  const [selectedSection, setSelectedSection] = useState("day-1");

  // Save trip states
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  // PDF state
  const [isDownloading, setIsDownloading] = useState(false);


  // =====================================
  // Handle interest selection
  // =====================================

  const handleInterestChange = (interest) => {
    setInterests((prev) =>
      prev.includes(interest)
        ? prev.filter((item) => item !== interest)
        : [...prev, interest]
    );
  };

  // =====================================
  // Generate AI itinerary with weather
  // =====================================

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
      setWeatherAvailable(false);
      setBudgetPlan(null);
      setSaveMessage("");
      setSelectedSection("day-1");

      // Step 1: Find destination coordinates
      console.log("Searching destination coordinates...");

      const coordinates = await getDestinationCoordinates(
        destination.trim()
      );

      if (coordinates) {
        console.log(
          "Destination coordinates found:",
          coordinates
        );
      } else {
        console.log(
          "Coordinates unavailable. Weather will be skipped."
        );
      }

      // Step 2: Generate itinerary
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
            latitude: coordinates?.latitude ?? null,
            longitude: coordinates?.longitude ?? null,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to generate itinerary."
        );
      }

      // Step 3: Display generated itinerary and official budget
      const generatedItinerary = result.itinerary || "";

      setItinerary(generatedItinerary);
      setAiProvider(result.provider || "AI");
      setWeatherAvailable(Boolean(result.weatherAvailable));
      setBudgetPlan(result.budgetPlan || null);

      const parsed = parseItinerary(generatedItinerary);

      if (parsed.days.length > 0) {
        setSelectedSection(`day-${parsed.days[0].number}`);
      } else {
        setSelectedSection("full");
      }

      console.log(
        result.weatherAvailable
          ? "Weather-aware itinerary generated successfully."
          : "Itinerary generated without a matching weather forecast."
      );

      if (result.budgetPlan) {
        console.log(
          "Official budget plan received:",
          result.budgetPlan
        );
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
        err.message ||
          "Unable to generate itinerary. Please try again."
      );

    } finally {
      setIsGenerating(false);
    }
  };

  // =====================================
  // Save generated trip to MongoDB
  // =====================================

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

  // =====================================
  // Download itinerary as PDF
  // =====================================

  const handleDownloadPDF = () => {
    if (!itinerary) {
      alert("Please generate an itinerary first!");
      return;
    }

    try {
      setIsDownloading(true);

      const doc = new jsPDF();

      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      const margin = 15;
      const maxWidth = pageWidth - margin * 2;

      let y = 20;

      // Add text with automatic page breaks
      const addText = (text, fontSize = 10, isBold = false) => {
        doc.setFont("helvetica", isBold ? "bold" : "normal");
        doc.setFontSize(fontSize);

        const lines = doc.splitTextToSize(
          String(text),
          maxWidth
        );

        for (const line of lines) {
          if (y + 7 > pageHeight - 15) {
            doc.addPage();
            y = 20;
          }

          doc.text(line, margin, y);
          y += 6;
        }
      };

      // PDF heading
      addText("TRAVELGENIE AI", 20, true);
      y += 3;

      addText("Your Personalized Travel Itinerary", 14, true);
      y += 5;

      // Trip details
      addText(`Destination: ${destination}`, 12, true);
      addText(`Travel Date: ${tripDate}`);
      addText(`Duration: ${duration}`);
      addText(`Travellers: ${travellers}`);
      addText(`Budget: ${budget.replace(/₹/g, "INR ")}`);
      addText(`Interests: ${interests.join(", ")}`);
      addText(`AI Provider: ${aiProvider || "AI"}`);

      addText(
        `Weather Forecast: ${
          weatherAvailable ? "Available" : "Unavailable"
        }`
      );

      // Official backend budget breakdown
      if (budgetPlan) {
        y += 8;

        addText("OFFICIAL ESTIMATED BUDGET", 15, true);

        addText(
          `Estimated Total: INR ${budgetPlan.estimatedTotal.toLocaleString("en-IN")}`,
          12,
          true
        );

        addText(
          `Per Traveller: INR ${budgetPlan.estimatedPerTraveller.toLocaleString("en-IN")}`
        );

        addText(`Selected Range: ${budgetPlan.selectedRange}`);

        addText("Category-wise Expenses:", 11, true);

        Object.entries(budgetPlan.categoryCosts).forEach(
          ([category, amount]) => {
            addText(
              `${category}: INR ${amount.toLocaleString("en-IN")}`
            );
          }
        );

        addText("Daily Budget:", 11, true);

        budgetPlan.dailyCosts.forEach((day) => {
          addText(
            `Day ${day.day}: INR ${day.total.toLocaleString("en-IN")}`
          );
        });

        addText(
          "Note: These are illustrative estimates. Actual expenses may vary."
        );
      }

      y += 8;

      // Itinerary heading
      addText("YOUR COMPLETE ITINERARY", 15, true);
      y += 3;

      // Convert Markdown into readable plain text
      const plainText = itinerary
        .replace(/^#{1,6}\s*/gm, "")
        .replace(/\*\*(.*?)\*\*/g, "$1")
        .replace(/\*(.*?)\*/g, "$1")
        .replace(/\[(.*?)\]\(.*?\)/g, "$1")
        .replace(/^\s*[-*]\s+/gm, "- ")
        .replace(/^\s*\d+\.\s+/gm, "- ")
        .replace(/₹/g, "INR ")
        .replace(/`/g, "");

      // Add complete itinerary paragraph by paragraph
      const paragraphs = plainText.split("\n");

      paragraphs.forEach((paragraph) => {
        const line = paragraph.trim();

        if (!line) {
          y += 3;
          return;
        }

        addText(line, 10);
      });

      // Add footer to every page
      const totalPages = doc.internal.getNumberOfPages();

      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);

        doc.setFontSize(9);
        doc.setFont("helvetica", "normal");

        doc.text(
          `TravelGenie AI | Page ${i} of ${totalPages}`,
          pageWidth / 2,
          pageHeight - 8,
          { align: "center" }
        );
      }

      // Generate filename
      const safeDestination = destination.replace(
        /[^a-z0-9]/gi,
        "_"
      );

      const filename = `TravelGenie_${safeDestination}.pdf`;

      doc.save(filename);

    } catch (error) {
      console.error("PDF download error:", error);
      alert("Unable to generate PDF. Please try again.");

    } finally {
      setIsDownloading(false);
    }
  };

  // =====================================
  // Navigate between days
  // =====================================

  const parsedItinerary = itinerary
    ? parseItinerary(itinerary)
    : null;

  const currentDayIndex =
    parsedItinerary?.days.findIndex(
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

  // =====================================
  // Get selected itinerary content
  // =====================================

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

  // =====================================
  // Render UI
  // =====================================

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

            {/* WEATHER STATUS */}
            <p className="weather-status">
              {weatherAvailable
                ? "Weather forecast incorporated into your itinerary."
                : "Weather forecast unavailable for these trip dates."}
            </p>
          </div>

          {/* OFFICIAL BACKEND BUDGET BREAKDOWN */}
          {budgetPlan && (
            <div className="official-budget-card">

              <div className="official-budget-header">
                <div>
                  <p className="eyebrow">SMART BUDGET PLANNER</p>
                  <h3>Your Estimated Trip Budget</h3>
                  <p>{budgetPlan.note}</p>
                </div>

                <span className="budget-status">
                  {budgetPlan.withinSelectedRange
                    ? "Within Budget"
                    : "Check Budget"}
                </span>
              </div>

              <div className="budget-total-grid">

                <div className="budget-total-item">
                  <span>Estimated Total</span>
                  <strong>
                    ₹{budgetPlan.estimatedTotal.toLocaleString("en-IN")}
                  </strong>
                </div>

                <div className="budget-total-item">
                  <span>Per Traveller</span>
                  <strong>
                    ₹{budgetPlan.estimatedPerTraveller.toLocaleString("en-IN")}
                  </strong>
                </div>

                <div className="budget-total-item">
                  <span>Selected Range</span>
                  <strong>{budgetPlan.selectedRange}</strong>
                </div>

                <div className="budget-total-item">
                  <span>Remaining Budget</span>
                  <strong>
                    {budgetPlan.remainingFromMaximum === null
                      ? "No upper limit"
                      : `₹${budgetPlan.remainingFromMaximum.toLocaleString("en-IN")}`}
                  </strong>
                </div>

              </div>

              <h4>Category-wise Expenses</h4>

              <div className="budget-category-list">
                {Object.entries(budgetPlan.categoryCosts).map(
                  ([category, amount]) => (
                    <div
                      className="budget-category-row"
                      key={category}
                    >
                      <span>
                        {category.charAt(0).toUpperCase() +
                          category.slice(1)}
                      </span>

                      <strong>
                        ₹{amount.toLocaleString("en-IN")}
                      </strong>
                    </div>
                  )
                )}
              </div>

              <h4>Daily Budget Breakdown</h4>

              <div className="daily-budget-list">
                {budgetPlan.dailyCosts.map((day) => (
                  <div className="daily-budget-card" key={day.day}>

                    <div className="daily-budget-heading">
                      <strong>Day {day.day}</strong>

                      <strong>
                        ₹{day.total.toLocaleString("en-IN")}
                      </strong>
                    </div>

                    {Object.entries(day)
                      .filter(
                        ([key]) => key !== "day" && key !== "total"
                      )
                      .map(([category, amount]) => (
                        <div
                          className="daily-budget-row"
                          key={category}
                        >
                          <span>
                            {category.charAt(0).toUpperCase() +
                              category.slice(1)}
                          </span>

                          <span>
                            ₹{amount.toLocaleString("en-IN")}
                          </span>
                        </div>
                      ))}
                  </div>
                ))}
              </div>

              <p className="budget-disclaimer">
                These are illustrative estimates, not confirmed market
                prices. Actual expenses may vary.
              </p>

            </div>
          )}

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

          {/* SAVE TRIP AND DOWNLOAD PDF */}
          <div className="save-trip-container">

            <button
              type="button"
              className="primary-btn save-trip-btn"
              onClick={handleSaveTrip}
              disabled={isSaving}
            >
              {isSaving ? "Saving Trip..." : "♡ Save This Trip"}
            </button>

            <button
              type="button"
              className="primary-btn download-pdf-btn"
              onClick={handleDownloadPDF}
              disabled={isDownloading}
            >
              {isDownloading
                ? "Generating PDF..."
                : "↓ Download Itinerary PDF"}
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
