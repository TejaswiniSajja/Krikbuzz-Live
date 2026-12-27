
const Match = require("../models/Match");
const Ball = require("../models/Ball");
const { generateMatchAnswer } = require("../services/askService");

const askMatch = async (req, res) => {
  try {
    const { question } = req.body;
    const matchId = req.params.id;

    if (
      !question ||
      typeof question !== "string" ||
      !question.trim() ||
      question.trim().length > 500
    ) {
      return res.status(400).json({
        message: "Please provide a valid question (maximum 500 characters)."
      });
    }

    const match = await Match.findById(matchId);

    if (!match) {
      return res.status(404).json({ message: "Match not found" });
    }

    const innings = match.currentInnings;

    const balls = await Ball.find({
      matchId,
      innings
    }).sort({ seq: 1 });

    const totalRuns = balls.reduce(
      (sum, ball) => sum + (ball.totalRuns || 0),
      0
    );

    const wickets = balls.filter(ball => ball.isWicket).length;

    const legalBalls = balls.filter(
      ball => ball.isLegalDelivery
    ).length;

    const overs = `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;

    const runRate = legalBalls
      ? (totalRuns / (legalBalls / 6)).toFixed(2)
      : "0.00";

    const latestDeliveries = balls.slice(-6).map(ball => ({
      seq: ball.seq,
      over: ball.over + 1,
      ballInOver: ball.ballInOver,
      battingTeam: ball.battingTeam,
      runs: ball.runs,
      extras: ball.extras,
      totalRuns: ball.totalRuns,
      isWicket: ball.isWicket,
      commentary: ball.commentary
    }));

    const matchFacts = {
      title: match.title,
      teamA: match.teamA,
      teamB: match.teamB,
      status: match.status,
      innings,
      score: {
        totalRuns,
        wickets,
        overs,
        runRate
      },
      latestDeliveries
    };

    const answer = await generateMatchAnswer(
      question.trim(),
      matchFacts
    );

    return res.status(200).json({ answer });
  } catch (error) {
    console.error("Ask Match error:", error.message);

    return res.status(500).json({
      message: "Failed to answer your question"
    });
  }
};

module.exports = { askMatch };
