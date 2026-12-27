const Ball = require("../models/Ball");
const Match = require("../models/Match");

const calculateScore = async (matchId) => {
  const match = await Match.findById(matchId);

  if (!match) {
    return null;
  }

  const innings = match.currentInnings;

  const balls = await Ball.find({
    matchId,
    innings
  }).sort({ seq: 1 }).lean();

  let totalRuns = 0;
  let wickets = 0;
  let legalBalls = 0;

  for (const ball of balls) {
    totalRuns += ball.totalRuns;

    if (ball.isWicket) {
      wickets++;
    }

    if (ball.isLegalDelivery) {
      legalBalls++;
    }
  }

  const overs = `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;

  const runRate = legalBalls > 0
    ? Number((totalRuns / (legalBalls / 6)).toFixed(2))
    : 0;

  return {
    matchId,
    innings,
    runs: totalRuns,
    wickets,
    overs,
    legalBalls,
    runRate
  };
};

module.exports = { calculateScore };