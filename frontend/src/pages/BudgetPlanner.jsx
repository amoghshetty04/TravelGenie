
import { useState } from "react";
import "./BudgetPlanner.css";

function BudgetPlanner() {
  const [formData, setFormData] = useState({
    destination: "",
    duration: "3",
    travellers: "2",
    budget: "",
    travelStyle: "Standard",
    travelMonth: "12",
  });

  const [estimate, setEstimate] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const months = [
    "January", "February", "March",
    "April", "May", "June",
    "July", "August", "September",
    "October", "November", "December",
  ];

  // Handle form inputs
  function handleChange(e) {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  // Format Indian currency
  function formatCurrency(amount) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  }

  // Submit budget calculation request
  async function handleSubmit(e) {
    e.preventDefault();

    const budget = Number(formData.budget);

    if (!formData.destination.trim()) {
      setError("Please enter your destination.");
      return;
    }

    if (!Number.isFinite(budget) || budget <= 0) {
      setError("Please enter a valid budget.");
      return;
    }

    setLoading(true);
    setError("");
    setEstimate(null);

    try {
      const response = await fetch(
        "http://localhost:8000/api/budget/calculate",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            destination: formData.destination.trim(),
            duration: Number(formData.duration),
            travellers: Number(formData.travellers),
            budget,
            travelStyle: formData.travelStyle,
            travelMonth: Number(formData.travelMonth),
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to calculate budget."
        );
      }

      setEstimate(result.data);
    } catch (err) {
      console.error("Budget API error:", err);

      setError(
        err.message || "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  // Reset planner
  function handleReset() {
    setFormData({
      destination: "",
      duration: "3",
      travellers: "2",
      budget: "",
      travelStyle: "Standard",
      travelMonth: "12",
    });

    setEstimate(null);
    setError("");
  }

  // Get season information
  function getSeasonDetails(seasonType) {
    if (seasonType === "peak") {
      return {
        title: "Peak Season",
        message:
          "Popular travel period. Expect higher estimated expenses.",
      };
    }

    if (seasonType === "offSeason") {
      return {
        title: "Off Season",
        message:
          "A quieter travel period with potentially lower estimated expenses.",
      };
    }

    return {
      title: "Normal Season",
      message:
        "Standard travel period with regular estimated expenses.",
    };
  }

  // Get recommendation icon
  function getRecommendationIcon(type) {
    switch (type) {
      case "travelStyle":
        return "🏨";
      case "duration":
        return "📅";
      case "season":
        return "🌤️";
      default:
        return "💡";
    }
  }

  return (
    <div className="budget-page">

      {/* Page Header */}
      <section className="budget-header">
        <span>SMART TRAVEL PLANNING</span>

        <h1>Smart Budget Planner</h1>

        <p>
          Plan your travel expenses and discover how much
          your journey might cost.
        </p>
      </section>

      <div className="budget-container">

        {/* Budget Form */}
        <form
          className="budget-form"
          onSubmit={handleSubmit}
        >
          <h2>Plan Your Budget</h2>

          {/* Destination */}
          <div className="budget-field">
            <label htmlFor="destination">
              Destination
            </label>

            <input
              id="destination"
              type="text"
              name="destination"
              placeholder="Example: Coorg, Mysuru, Munnar"
              value={formData.destination}
              onChange={handleChange}
              required
            />
          </div>

          {/* Duration and Travellers */}
          <div className="budget-row">

            <div className="budget-field">
              <label htmlFor="duration">
                Duration
              </label>

              <select
                id="duration"
                name="duration"
                value={formData.duration}
                onChange={handleChange}
              >
                <option value="1">1 Day</option>
                <option value="2">2 Days</option>
                <option value="3">3 Days</option>
                <option value="5">5 Days</option>
                <option value="7">7 Days</option>
                <option value="10">10 Days</option>
              </select>
            </div>

            <div className="budget-field">
              <label htmlFor="travellers">
                Travellers
              </label>

              <select
                id="travellers"
                name="travellers"
                value={formData.travellers}
                onChange={handleChange}
              >
                {[1, 2, 3, 4, 5, 6].map((number) => (
                  <option key={number} value={number}>
                    {number} {number === 1 ? "Person" : "People"}
                  </option>
                ))}
              </select>
            </div>

          </div>

          {/* Total Budget */}
          <div className="budget-field">
            <label htmlFor="budget">
              Total Trip Budget (₹)
            </label>

            <input
              id="budget"
              type="number"
              name="budget"
              min="1"
              placeholder="Enter your total budget"
              value={formData.budget}
              onChange={handleChange}
              required
            />
          </div>

          {/* Travel Style */}
          <div className="budget-field">
            <label htmlFor="travelStyle">
              Travel Style
            </label>

            <select
              id="travelStyle"
              name="travelStyle"
              value={formData.travelStyle}
              onChange={handleChange}
            >
              <option value="Budget">Budget</option>
              <option value="Standard">Standard</option>
              <option value="Premium">Premium</option>
            </select>
          </div>

          {/* Travel Month */}
          <div className="budget-field">
            <label htmlFor="travelMonth">
              Travel Month
            </label>

            <select
              id="travelMonth"
              name="travelMonth"
              value={formData.travelMonth}
              onChange={handleChange}
            >
              {months.map((month, index) => (
                <option key={month} value={index + 1}>
                  {month}
                </option>
              ))}
            </select>
          </div>

          {/* Error Message */}
          {error && (
            <div className="budget-error">
              {error}
            </div>
          )}

          {/* Buttons */}
          <button
            className="budget-submit"
            type="submit"
            disabled={loading}
          >
            {loading
              ? "Calculating..."
              : "Calculate My Budget →"}
          </button>

          <button
            className="budget-reset"
            type="button"
            onClick={handleReset}
          >
            Reset Planner
          </button>

        </form>

        {/* Budget Result */}
        {estimate && (
          <section className="budget-result">

            <h2>Your Estimated Expenses</h2>

            {/* Destination Information */}
            <div className="budget-destination-info">

              <h3>{estimate.destination}</h3>

              <p>
                Travel Style:{" "}
                <strong>{estimate.travelStyle}</strong>
              </p>

              <p>
                Destination Cost Factor:{" "}
                <strong>
                  {Number(
                    estimate.destinationFactor ?? 1
                  ).toFixed(2)}×
                </strong>
              </p>

              <p>
                Travel Month:{" "}
                <strong>
                  {months[(estimate.travelMonth || 1) - 1]}
                </strong>
              </p>

              {/* Seasonal Information */}
              <div
                className={`season-info ${
                  estimate.seasonType || "normal"
                }`}
              >
                <span>Travel Season</span>

                <strong>
                  {getSeasonDetails(
                    estimate.seasonType
                  ).title}
                </strong>

                <p>
                  {getSeasonDetails(
                    estimate.seasonType
                  ).message}
                </p>

                <small>
                  Seasonal Cost Factor:{" "}
                  {Number(
                    estimate.seasonFactor ?? 1
                  ).toFixed(2)}×
                </small>
              </div>

            </div>

            {/* Total */}
            <div className="budget-total">
              <span>Estimated Total Cost</span>

              <strong>
                {formatCurrency(estimate.totalEstimatedCost)}
              </strong>

              <small>
                {estimate.duration} days · {estimate.travellers} travellers
              </small>
            </div>

            {/* Expense Breakdown */}
            <h3 className="expense-heading">
              Expense Breakdown
            </h3>

            <div className="budget-expenses">

              {Object.entries(estimate.expenses).map(
                ([category, amount]) => {
                  const percentage =
                    estimate.totalEstimatedCost > 0
                      ? (amount / estimate.totalEstimatedCost) * 100
                      : 0;

                  return (
                    <div
                      className="expense-item"
                      key={category}
                    >
                      <div className="expense-details">
                        <span>
                          {category.charAt(0).toUpperCase() +
                            category.slice(1)}
                        </span>

                        <strong>
                          {formatCurrency(amount)}
                        </strong>
                      </div>

                      <div className="expense-progress">
                        <div
                          className="expense-progress-fill"
                          style={{
                            width: `${percentage}%`,
                          }}
                        />
                      </div>
                    </div>
                  );
                }
              )}

            </div>

            {/* Budget Summary */}
            <div className="budget-summary">

              <div>
                <span>Your Total Budget</span>

                <strong>
                  {formatCurrency(estimate.budget)}
                </strong>
              </div>

              <div>
                <span>Cost Per Person</span>

                <strong>
                  {formatCurrency(estimate.costPerPerson)}
                </strong>
              </div>

              <div
                className={
                  estimate.withinBudget
                    ? "within-budget"
                    : "over-budget"
                }
              >
                <span>
                  {estimate.withinBudget
                    ? "Remaining Budget"
                    : "Budget Exceeded"}
                </span>

                <strong>
                  {formatCurrency(
                    Math.abs(estimate.remainingBudget)
                  )}
                </strong>
              </div>

            </div>

            {/* Budget Status */}
            <div
              className={
                estimate.withinBudget
                  ? "budget-status success"
                  : "budget-status warning"
              }
            >
              {estimate.withinBudget
                ? "✓ Your estimated trip is within your budget!"
                : "⚠ Your estimated trip exceeds your budget."}
            </div>

            {/* Smart Budget Recommendations */}
            <div className="recommendations-section">

              <div className="recommendations-heading">
                <span>💡 SMART TRAVEL ASSISTANT</span>
                <h3>Personalized Budget Recommendations</h3>
                <p>
                  Suggestions to help you save money on your trip.
                </p>
              </div>

              {estimate.recommendations &&
              estimate.recommendations.length > 0 ? (

                <div className="recommendations-list">

                  {estimate.recommendations.map(
                    (recommendation, index) => (
                      <div
                        className="recommendation-card"
                        key={`${recommendation.type}-${index}`}
                      >

                        <div className="recommendation-icon">
                          {getRecommendationIcon(
                            recommendation.type
                          )}
                        </div>

                        <div className="recommendation-content">

                          <h4>
                            {recommendation.title}
                          </h4>

                          <p>
                            {recommendation.description}
                          </p>

                          {recommendation.suggestedMonth && (
                            <div className="suggested-month">
                              Suggested Month:{" "}
                              <strong>
                                {months[
                                  recommendation.suggestedMonth - 1
                                ]}
                              </strong>
                            </div>
                          )}

                          <div className="recommendation-cost">
                            <span>
                              Estimated cost after change
                            </span>

                            <strong>
                              {formatCurrency(
                                recommendation.estimatedCost
                              )}
                            </strong>
                          </div>

                          <div className="recommendation-savings">
                            <span>Potential Savings</span>

                            <strong>
                              {formatCurrency(
                                recommendation.estimatedSavings
                              )}
                            </strong>
                          </div>

                        </div>

                      </div>
                    )
                  )}

                </div>

              ) : (

                <div className="no-recommendations">
                  <span>✓</span>
                  <h4>You're already making a good choice!</h4>
                  <p>
                    No additional cost-saving recommendations
                    are available for this trip configuration.
                  </p>
                </div>

              )}

            </div>

            {/* Disclaimer */}
            <p className="budget-disclaimer">
              These are illustrative estimates. Actual prices
              may vary depending on destination, season,
              accommodation and travel choices.
              Recommendations are based on configured pricing
              assumptions and are not live market quotations.
            </p>

          </section>
        )}

        {/* Initial Empty State */}
        {!estimate && !loading && (
          <section className="budget-empty">
            <div className="budget-empty-icon">💰</div>

            <h2>Your Trip Budget Awaits</h2>

            <p>
              Enter your travel details to calculate your
              estimated trip expenses.
            </p>
          </section>
        )}

      </div>
    </div>
  );
}

export default BudgetPlanner;
