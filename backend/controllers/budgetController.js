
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

// Destination cost multipliers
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

// Seasonal pricing multipliers
const seasonalFactors = {
  peak: 1.20,
  normal: 1.00,
  offSeason: 0.90,
};

// Peak tourist months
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

// Off-season months
const destinationOffSeasonMonths = {
  coorg: [6, 7, 8],
  mysuru: [6, 7, 8],
  bengaluru: [4, 5],
  hampi: [4, 5, 6],

  munnar: [6, 7, 8],
  alleppey: [6, 7, 8],
  wayanad: [6, 7, 8],

  jaipur: [4, 5, 6],
  udaipur: [4, 5, 6],
  jaisalmer: [4, 5, 6, 7],

  agra: [4, 5, 6],
  varanasi: [4, 5, 6],

  ooty: [7, 8, 9],
  kodaikanal: [7, 8, 9],
  chennai: [4, 5, 6],
};

// Smart Budget Recommendation Engine
const generateRecommendations = ({
  destination,
  duration,
  travellers,
  travelStyle,
  travelMonth,
  currentCost,
  destinationFactor,
}) => {
  const recommendations = [];

  // Helper function to estimate alternative trip costs
  const estimateCost = (style, days, month) => {
    const rates = budgetRates[style];

    const peakMonths =
      destinationPeakMonths[destination] || [];

    const offSeasonMonths =
      destinationOffSeasonMonths[destination] || [];

    let season = "normal";

    if (peakMonths.includes(month)) {
      season = "peak";
    } else if (offSeasonMonths.includes(month)) {
      season = "offSeason";
    }

    const seasonFactor = seasonalFactors[season];

    const dailyCost = Object.values(rates).reduce(
      (sum, rate) => sum + rate,
      0
    );

    return Math.round(
      dailyCost *
      days *
      travellers *
      destinationFactor *
      seasonFactor
    );
  };

  // 1. Recommend a cheaper travel style
  const styles = ["Budget", "Standard", "Premium"];
  const currentStyleIndex = styles.indexOf(travelStyle);

  if (currentStyleIndex > 0) {
    const cheaperStyle = styles[currentStyleIndex - 1];

    const cheaperCost = estimateCost(
      cheaperStyle,
      duration,
      travelMonth
    );

    if (cheaperCost < currentCost) {
      recommendations.push({
        type: "travelStyle",
        title: `Switch to ${cheaperStyle} travel`,
        description:
          `Choose the ${cheaperStyle} travel style to reduce accommodation and daily expenses.`,
        estimatedCost: cheaperCost,
        estimatedSavings: currentCost - cheaperCost,
      });
    }
  }

  // 2. Recommend reducing trip duration
  if (duration > 1) {
    const shorterCost = estimateCost(
      travelStyle,
      duration - 1,
      travelMonth
    );

    recommendations.push({
      type: "duration",
      title: "Reduce your trip by one day",
      description:
        "A shorter trip can reduce accommodation, food and activity expenses.",
      estimatedCost: shorterCost,
      estimatedSavings: currentCost - shorterCost,
    });
  }

  // 3. Recommend travelling during off-season
  const offSeasonMonths =
    destinationOffSeasonMonths[destination] || [];

  if (
    !offSeasonMonths.includes(travelMonth) &&
    offSeasonMonths.length > 0
  ) {
    const cheaperMonth = offSeasonMonths[0];

    const offSeasonCost = estimateCost(
      travelStyle,
      duration,
      cheaperMonth
    );

    if (offSeasonCost < currentCost) {
      recommendations.push({
        type: "season",
        title: "Consider travelling during the off-season",
        description:
          `Consider travelling in month ${cheaperMonth} when estimated seasonal costs are lower.`,
        suggestedMonth: cheaperMonth,
        estimatedCost: offSeasonCost,
        estimatedSavings: currentCost - offSeasonCost,
      });
    }
  }

  // Return highest-saving recommendations first
  return recommendations
    .filter(
      (item) => item.estimatedSavings > 0
    )
    .sort(
      (a, b) =>
        b.estimatedSavings - a.estimatedSavings
    );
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

    // Destination cost factor
    const destinationKey = destination.trim().toLowerCase();

    const destinationFactor =
      destinationCostFactors[destinationKey] || 1.0;

    // Find seasonal months for destination
    const peakMonths =
      destinationPeakMonths[destinationKey] || [];

    const offSeasonMonths =
      destinationOffSeasonMonths[destinationKey] || [];

    // Determine season
    let seasonType = "normal";

    if (peakMonths.includes(month)) {
      seasonType = "peak";
    } else if (offSeasonMonths.includes(month)) {
      seasonType = "offSeason";
    }

    const seasonFactor = seasonalFactors[seasonType];

    // Calculate expenses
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
    const totalEstimatedCost = Object.values(
      expenses
    ).reduce(
      (sum, amount) => sum + amount,
      0
    );

    const remainingBudget =
      totalBudget - totalEstimatedCost;

    // Generate smart recommendations
    const recommendations = generateRecommendations({
      destination: destinationKey,
      duration: days,
      travellers: people,
      travelStyle,
      travelMonth: month,
      currentCost: totalEstimatedCost,
      destinationFactor,
    });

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

        // Smart recommendations
        recommendations,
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
