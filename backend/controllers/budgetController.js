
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

// Illustrative seasonal pricing multipliers
const seasonalFactors = {
  peak: 1.20,
  normal: 1.00,
  offSeason: 0.90,
};

// Initial peak tourist months (1 = January, 12 = December)
const destinationPeakMonths = {
  coorg: [10, 11, 12, 1],
  mysuru: [9, 10],
  bengaluru: [10, 11, 12],
  hampi: [10, 11, 12, 1],

  munnar: [10, 11, 12, 1],
  alleppey: [11, 12, 1, 2],
  wayanad: [10, 11, 12],

  jaipur: [10, 11, 12, 1, 2],
  udaipur: [10, 11, 12, 1, 2],
  jaisalmer: [10, 11, 12, 1, 2],

  agra: [10, 11, 12, 1, 2],
  varanasi: [10, 11, 12, 1, 2],

  ooty: [4, 5, 6],
  kodaikanal: [4, 5, 6],
  chennai: [11, 12, 1, 2],
};

const calculateBudget = (req, res) => {
  try {
    const {
      destination,
      duration,
      travellers,
      budget,
      travelStyle,
      travelMonth,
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
    const month = Number(travelMonth);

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

    // Validate travel month
    if (
      !Number.isInteger(month) ||
      month < 1 ||
      month > 12
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid travel month",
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

    // Find destination season
    const peakMonths =
      destinationPeakMonths[destinationKey] || [];

    const seasonType = peakMonths.includes(month)
      ? "peak"
      : "normal";

    const seasonFactor = seasonalFactors[seasonType];

    // Calculate destination and season-specific expenses
    const expenses = {
      accommodation: Math.round(
        rates.accommodation *
        days *
        people *
        destinationFactor *
        seasonFactor
      ),

      food: Math.round(
        rates.food *
        days *
        people *
        destinationFactor *
        seasonFactor
      ),

      transport: Math.round(
        rates.transport *
        days *
        people *
        destinationFactor *
        seasonFactor
      ),

      activities: Math.round(
        rates.activities *
        days *
        people *
        destinationFactor *
        seasonFactor
      ),

      miscellaneous: Math.round(
        rates.miscellaneous *
        days *
        people *
        destinationFactor *
        seasonFactor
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

        travelMonth: month,
        seasonType,
        seasonFactor,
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
