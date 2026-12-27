const { calculateScore } = require("../services/scoreService");
const Match = require("../models/Match");
const Ball = require("../models/Ball");

// Get all matches
const getMatches = async (req, res) => {
  try {
    const matches = await Match.find().sort({ createdAt: -1 });

    res.status(200).json(matches);
  } catch (error) {
    console.error("Get matches error:", error.message);
    res.status(500).json({ message: "Failed to fetch matches" });
  }
};

// Get balls after a particular sequence number
const getBalls = async (req, res) => {
  try {
    const { id } = req.params;
    const since = Number(req.query.since || 0);

    if (!Number.isSafeInteger(since) || since < 0) {
      return res.status(400).json({
        message: "Invalid sequence number"
      });
    }

    const match = await Match.findById(id);

    if (!match) {
      return res.status(404).json({
        message: "Match not found"
      });
    }

    const balls = await Ball.find({
      matchId: id,
      seq: { $gt: since }
    })
      .sort({ seq: 1 })
      .lean();

    res.status(200).json({ balls });
  } catch (error) {
    console.error("Get balls error:", error.message);
    res.status(500).json({ message: "Failed to fetch balls" });
  }
};

const getScore = async (req, res) => {
  try {
    const score = await calculateScore(req.params.id);

    if (!score) {
      return res.status(404).json({
        message: "Match not found"
      });
    }

    res.status(200).json(score);
  } catch (error) {
    console.error("Score error:", error.message);

    res.status(500).json({
      message: "Failed to calculate score"
    });
  }
};

module.exports = {
  getMatches,
  getBalls,
  getScore
};
