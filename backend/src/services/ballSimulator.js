
const Match = require("../models/Match");
const Ball = require("../models/Ball");
const { generateCommentary } = require("./commentaryService");
const { evaluatePredictions } = require("./predictionService");
const seedMatch = require("../utils/seedMatch");

const MAX_WICKETS = 10;
const MAX_OVERS = 20;

// Weighted outcomes: wickets and extras occur less frequently.
const outcomes = [
  { runs: 0, extras: 0, extraType: "none", isWicket: false, isLegalDelivery: true },
  { runs: 0, extras: 0, extraType: "none", isWicket: false, isLegalDelivery: true },
  { runs: 1, extras: 0, extraType: "none", isWicket: false, isLegalDelivery: true },
  { runs: 1, extras: 0, extraType: "none", isWicket: false, isLegalDelivery: true },
  { runs: 2, extras: 0, extraType: "none", isWicket: false, isLegalDelivery: true },
  { runs: 3, extras: 0, extraType: "none", isWicket: false, isLegalDelivery: true },
  { runs: 4, extras: 0, extraType: "none", isWicket: false, isLegalDelivery: true },
  { runs: 4, extras: 0, extraType: "none", isWicket: false, isLegalDelivery: true },
  { runs: 6, extras: 0, extraType: "none", isWicket: false, isLegalDelivery: true },
  { runs: 0, extras: 0, extraType: "none", isWicket: true, isLegalDelivery: true },
  { runs: 0, extras: 1, extraType: "wide", isWicket: false, isLegalDelivery: false },
  { runs: 0, extras: 1, extraType: "no-ball", isWicket: false, isLegalDelivery: false }
];

let simulationTimer = null;
let simulationRunning = false;

const simulateBall = async (
  matchId,
  broadcastBall,
  broadcastCommentary
) => {
  const match = await Match.findById(matchId);

  if (!match || match.status !== "live") {
    return null;
  }

  const innings = match.currentInnings;

  if (innings > 2) {
    match.status = "completed";
    await match.save();
    return null;
  }

  const [legalBallsBefore, wicketsBefore] = await Promise.all([
    Ball.countDocuments({
      matchId,
      innings,
      isLegalDelivery: true
    }),
    Ball.countDocuments({
      matchId,
      innings,
      isWicket: true
    })
  ]);

  // End the innings if its limits have already been reached.
  if (
    wicketsBefore >= MAX_WICKETS ||
    legalBallsBefore >= MAX_OVERS * 6
  ) {
    if (innings === 1) {
      match.currentInnings = 2;
    } else {
      match.status = "completed";
    }

    await match.save();
    return null;
  }

  let outcome = outcomes[
    Math.floor(Math.random() * outcomes.length)
  ];

  // Never allow more than 10 wickets.
  if (outcome.isWicket && wicketsBefore >= MAX_WICKETS - 1) {
    outcome = {
      runs: 0,
      extras: 0,
      extraType: "none",
      isWicket: false,
      isLegalDelivery: true
    };
  }

  const seq = match.currentSequence + 1;

  const ball = await Ball.create({
    matchId,
    seq,
    innings,
    over: Math.floor(legalBallsBefore / 6),
    ballInOver: (legalBallsBefore % 6) + 1,
    battingTeam:
      innings === 1
        ? match.teamA.shortName
        : match.teamB.shortName,
    batsman: "Batsman",
    bowler: "Bowler",
    ...outcome,
    totalRuns: outcome.runs + outcome.extras
  });

  match.currentSequence = seq;

  await match.save();

  const ballData = ball.toObject();

  // Broadcast immediately without waiting for AI commentary.
  if (broadcastBall) {
    broadcastBall({
      type: "ball",
      ...ballData
    });
  }

  // Generate and save commentary asynchronously.
  generateCommentary(ballData)
    .then(async (commentary) => {
      await Ball.updateOne(
        { _id: ball._id },
        { $set: { commentary } }
      );

      if (broadcastCommentary) {
        broadcastCommentary({
          matchId,
          seq: ball.seq,
          commentary
        });
      }
    })
    .catch((error) => {
      console.error(
        "AI commentary task failed:",
        error.message
      );
    });

  // Evaluate predictions after the sixth legal delivery.
  if (ball.isLegalDelivery && ball.ballInOver === 6) {
    try {
      const result = await evaluatePredictions(
        matchId,
        innings,
        ball.over
      );

      if (result) {
        console.log("Predictions evaluated:", result);
      }
    } catch (error) {
      console.error(
        "Prediction evaluation failed:",
        error.message
      );
    }
  }

  // Check whether the innings has finished.
  const legalBallsAfter =
    legalBallsBefore + (ball.isLegalDelivery ? 1 : 0);

  const wicketsAfter =
    wicketsBefore + (ball.isWicket ? 1 : 0);

  if (
    wicketsAfter >= MAX_WICKETS ||
    legalBallsAfter >= MAX_OVERS * 6
  ) {
    if (innings === 1) {
      match.currentInnings = 2;
      console.log("First innings completed. Second innings started.");
    } else {
      match.status = "completed";
      console.log("Both innings completed. Match finished.");
    }

    await match.save();
  }

  console.log(
    `Ball ${seq}: ${ballData.totalRuns} run(s), ` +
    `innings ${innings}, over ${ballData.over + 1}`
  );

  return ballData;
};

const startBallSimulation = (
  broadcastBall,
  broadcastCommentary
) => {
  if (simulationTimer) {
    return;
  }

  simulationTimer = setInterval(async () => {
    if (simulationRunning) {
      return;
    }

    simulationRunning = true;

    try {
      // Find the current live match or create a new one.
      const match = await seedMatch();

      await simulateBall(
        match._id,
        broadcastBall,
        broadcastCommentary
      );
    } catch (error) {
      console.error(
        "Ball simulation error:",
        error.message
      );
    } finally {
      simulationRunning = false;
    }
  }, 3000);

  console.log("Automatic ball simulation started!");
};

module.exports = {
  simulateBall,
  startBallSimulation
};