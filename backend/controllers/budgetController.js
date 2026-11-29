
const budgetRates = {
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

// Initial illustrative destination cost multipliers
const destinationCostFactors = {
  coorg: 1.10,
  mysuru: 0.95,
  bengaluru: 1.20,
  hampi: 0.90,

  munnar: 1.15,
  alleppey: 1.10,
  wayanad: 1.00,

  jaipur: 1.10,
  udaipur: 1.25,
  jaisalmer: 1.20,

  agra: 1.00,
  varanasi: 0.90,

  ooty: 1.15,
  kodaikanal: 1.10,
  chennai: 1.15,
};

const calculateBudget = (req, res) => {
  try {
    const {
      destination,
      duration,
      travellers,
      budget,
      travelStyle,
    } = req.body;

    // Validate destination
    if (
      typeof destination !== "string" ||
      !destination.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Destination is required",
      });
    }

    const days = Number(duration);
    const people = Number(travellers);
    const totalBudget = Number(budget);

    // Validate trip details
    if (
      !Number.isInteger(days) ||
      days < 1 ||
      days > 365 ||
      !Number.isInteger(people) ||
      people < 1 ||
      people > 100 ||
      !Number.isFinite(totalBudget) ||
      totalBudget <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid trip details",
      });
    }

    // Validate travel style
    if (!budgetRates[travelStyle]) {
      return res.status(400).json({
        success: false,
        message: "Invalid travel style",
      });
    }

    const rates = budgetRates[travelStyle];

    // Find destination cost factor
    const destinationKey = destination.trim().toLowerCase();

    const destinationFactor =
      destinationCostFactors[destinationKey] || 1.0;

    // Calculate destination-specific expenses
    const expenses = {
      accommodation: Math.round(
        rates.accommodation * days * people * destinationFactor
      ),

      food: Math.round(
        rates.food * days * people * destinationFactor
      ),

      transport: Math.round(
        rates.transport * days * people * destinationFactor
      ),

      activities: Math.round(
        rates.activities * days * people * destinationFactor
      ),

      miscellaneous: Math.round(
        rates.miscellaneous * days * people * destinationFactor
      ),
    };

    // Calculate total estimated cost
    const totalEstimatedCost = Object.values(expenses).reduce(
      (sum, amount) => sum + amount,
      0
    );

    const remainingBudget = totalBudget - totalEstimatedCost;

    return res.status(200).json({
      success: true,
      message: "Budget calculated successfully",

      data: {
        destination: destination.trim(),
        duration: days,
        travellers: people,
        travelStyle,
        destinationFactor,
        budget: totalBudget,
        expenses,
        totalEstimatedCost,
        remainingBudget,
        costPerPerson: Math.round(
          totalEstimatedCost / people
        ),
        withinBudget: remainingBudget >= 0,
      },
    });

  } catch (error) {
    console.error("Budget calculation error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

module.exports = { calculateBudget };
