const { simulateBall } = require("../services/ballSimulator");

const simulateMatchBall = async (req, res) => {
  try {
    const ball = await simulateBall(
      req.params.id,
      req.app.locals.broadcastBall,
      req.app.locals.broadcastCommentary
    );

    if (!ball) {
      return res.status(404).json({
        message: "Match not found or not live"
      });
    }

    return res.status(201).json({
      message: "Ball simulated successfully",
      ball
    });
  } catch (error) {
    console.error("Simulation error:", error.message);

    return res.status(500).json({
      message: "Failed to simulate ball"
    });
  }
};

module.exports = { simulateMatchBall };