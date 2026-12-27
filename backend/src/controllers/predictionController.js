const Prediction = require("../models/Prediction");
const Match = require("../models/Match");
const Ball = require("../models/Ball");

const submitPrediction = async (req, res) => {
  try {
    const { innings, over, bucket } = req.body;
    const matchId = req.params.id;
    const userId = req.user._id;

    if (
      !Number.isInteger(innings) ||
      innings < 1 ||
      !Number.isInteger(over) ||
      over < 0 ||
      !["0-5", "6-10", "11+"].includes(bucket)
    ) {
      return res.status(400).json({
        message: "Invalid prediction details"
      });
    }

    const match = await Match.findById(matchId);

    if (!match || match.status !== "live") {
      return res.status(404).json({
        message: "Live match not found"
      });
    }

    if (innings !== match.currentInnings) {
      return res.status(400).json({
        message: "Predictions are only allowed for the current innings"
      });
    }

    const legalBalls = await Ball.countDocuments({
        matchId,
        innings,
        isLegalDelivery: true
    });

    const nextOver = legalBalls % 6 === 0
        ? Math.floor(legalBalls / 6)
        : Math.floor(legalBalls / 6) + 1;

    if (over !== nextOver) {
        return res.status(400).json({
        message: "You can only predict the next unstarted over"
      });
    }

    const existingPrediction = await Prediction.findOne({
      matchId,
      userId,
      innings,
      over
    });

    if (existingPrediction) {
      return res.status(409).json({
        message: "You have already predicted this over"
      });
    }

    const prediction = await Prediction.create({
      matchId,
      userId,
      innings,
      over,
      bucket
    });

    res.status(201).json({
      message: "Prediction submitted successfully",
      prediction
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "You have already predicted this over"
      });
    }

    console.error("Prediction error:", error.message);

    res.status(500).json({
      message: "Failed to submit prediction"
    });
  }
};


const getLeaderboard = async (req, res) => {
  try {
    const matchId = req.params.id;

    const leaderboard = await Prediction.aggregate([
      { $match: { matchId } },
      {
        $group: {
          _id: "$userId",
          totalPoints: { $sum: "$points" },
          predictionsCount: { $sum: 1 },
          evaluatedCount: {
            $sum: { $cond: ["$evaluated", 1, 0] }
          }
        }
      },
      { $sort: { totalPoints: -1, predictionsCount: -1 } },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user"
        }
      },
      { $unwind: "$user" },
      {
        $project: {
          _id: 0,
          userId: "$_id",
          name: "$user.name",
          totalPoints: 1,
          predictionsCount: 1,
          evaluatedCount: 1
        }
      }
    ]);

    res.status(200).json({ leaderboard });
  } catch (error) {
    console.error("Leaderboard error:", error.message);
    res.status(500).json({ message: "Failed to fetch leaderboard" });
  }
};


module.exports = { submitPrediction, getLeaderboard };