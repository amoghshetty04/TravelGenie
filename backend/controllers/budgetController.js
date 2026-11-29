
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

const calculateBudget = (req, res) => {
  try {
    const {
      destination,
      duration,
      travellers,
      budget,
      travelStyle,
    } = req.body;

    // Validate input
    if (!destination || !destination.trim()) {
      return res.status(400).json({
        success: false,
        message: "Destination is required",
      });
    }

    const days = Number(duration);
    const people = Number(travellers);
    const totalBudget = Number(budget);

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

    if (!budgetRates[travelStyle]) {
      return res.status(400).json({
        success: false,
        message: "Invalid travel style",
      });
    }

    const rates = budgetRates[travelStyle];

    // Calculate category-wise expenses
    const expenses = {
      accommodation: rates.accommodation * days * people,
      food: rates.food * days * people,
      transport: rates.transport * days * people,
      activities: rates.activities * days * people,
      miscellaneous: rates.miscellaneous * days * people,
    };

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
        budget: totalBudget,
        expenses,
        totalEstimatedCost,
        remainingBudget,
        costPerPerson: totalEstimatedCost / people,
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
