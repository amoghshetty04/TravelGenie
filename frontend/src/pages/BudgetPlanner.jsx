
import { useState } from "react";
import "./BudgetPlanner.css";

function BudgetPlanner() {
  const [formData, setFormData] = useState({
    destination: "",
    duration: "3",
    travellers: "2",
    budget: "",
    travelStyle: "Standard",
  });

  const [estimate, setEstimate] = useState(null);

  function handleChange(e) {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  function handleSubmit(e) {
    e.preventDefault();

    const budget = Number(formData.budget);

    if (!formData.destination.trim() || budget <= 0) {
      alert("Please enter a destination and valid budget.");
      return;
    }

    const duration = Number(formData.duration);
    const travellers = Number(formData.travellers);

    // Initial sample estimates per person per day
    const rates = {
      Budget: {
        accommodation: 700,
        food: 400,
        transport: 300,
        activities: 200,
        miscellaneous: 100,
      },
      Standard: {
        accommodation: 1500,
        food: 700,
        transport: 500,
        activities: 400,
        miscellaneous: 200,
      },
      Premium: {
        accommodation: 3000,
        food: 1200,
        transport: 1000,
        activities: 800,
        miscellaneous: 500,
      },
    };

    const selectedRates = rates[formData.travelStyle];

    const expenses = {
      accommodation:
        selectedRates.accommodation * duration * travellers,
      food: selectedRates.food * duration * travellers,
      transport: selectedRates.transport * duration * travellers,
      activities: selectedRates.activities * duration * travellers,
      miscellaneous:
        selectedRates.miscellaneous * duration * travellers,
    };

    const total = Object.values(expenses).reduce(
      (sum, amount) => sum + amount,
      0
    );

    setEstimate({
      expenses,
      total,
      budget,
      remaining: budget - total,
      perPerson: total / travellers,
    });
  }

  const formatCurrency = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);

  return (
    <div className="budget-page">
      <section className="budget-header">
        <span>SMART TRAVEL PLANNING</span>
        <h1>Smart Budget Planner</h1>
        <p>
          Plan your trip expenses and discover how much your
          journey might cost.
        </p>
      </section>

      <div className="budget-container">
        <form className="budget-form" onSubmit={handleSubmit}>
          <h2>Plan Your Budget</h2>

          <div className="budget-field">
            <label>Destination</label>
            <input
              type="text"
              name="destination"
              placeholder="Example: Coorg, Mysuru, Munnar"
              value={formData.destination}
              onChange={handleChange}
              required
            />
          </div>

          <div className="budget-row">
            <div className="budget-field">
              <label>Duration</label>
              <select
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
              <label>Travellers</label>
              <select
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

          <div className="budget-field">
            <label>Total Trip Budget (₹)</label>
            <input
              type="number"
              name="budget"
              min="1"
              placeholder="Enter your total budget"
              value={formData.budget}
              onChange={handleChange}
              required
            />
          </div>

          <div className="budget-field">
            <label>Travel Style</label>
            <select
              name="travelStyle"
              value={formData.travelStyle}
              onChange={handleChange}
            >
              <option value="Budget">Budget</option>
              <option value="Standard">Standard</option>
              <option value="Premium">Premium</option>
            </select>
          </div>

          <button className="budget-submit" type="submit">
            Calculate My Budget →
          </button>
        </form>

        {estimate && (
          <section className="budget-result">
            <h2>Your Estimated Expenses</h2>

            <div className="budget-total">
              <span>Estimated Total Cost</span>
              <strong>{formatCurrency(estimate.total)}</strong>
            </div>

            <div className="budget-expenses">
              {Object.entries(estimate.expenses).map(
                ([category, amount]) => (
                  <div className="expense-item" key={category}>
                    <span>
                      {category.charAt(0).toUpperCase() +
                        category.slice(1)}
                    </span>
                    <strong>{formatCurrency(amount)}</strong>
                  </div>
                )
              )}
            </div>

            <div className="budget-summary">
              <div>
                <span>Your Budget</span>
                <strong>{formatCurrency(estimate.budget)}</strong>
              </div>

              <div>
                <span>Cost Per Person</span>
                <strong>{formatCurrency(estimate.perPerson)}</strong>
              </div>

              <div className={estimate.remaining >= 0 ? "within-budget" : "over-budget"}>
                <span>
                  {estimate.remaining >= 0
                    ? "Remaining Budget"
                    : "Budget Exceeded"}
                </span>
                <strong>
                  {formatCurrency(Math.abs(estimate.remaining))}
                </strong>
              </div>
            </div>

            <p className="budget-disclaimer">
              These are initial sample estimates, not live prices.
              Actual costs depend on destination, season and travel choices.
            </p>
          </section>
        )}
      </div>
    </div>
  );
}

export default BudgetPlanner;
