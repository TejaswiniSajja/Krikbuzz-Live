
const Ball = require("../models/Ball");
const Prediction = require("../models/Prediction");

const getBucketIndex = (runs) => {
  if (runs <= 5) return 0;
  if (runs <= 10) return 1;
  return 2;
};

const evaluatePredictions = async (matchId, innings, over) => {
  // Get all deliveries in the completed over.
  const balls = await Ball.find({
    matchId,
    innings,
    over
  }).lean();

  // An over is complete after six legal deliveries.
  const legalBalls = balls.filter(ball => ball.isLegalDelivery).length;

  if (legalBalls < 6) {
    return null;
  }

  const totalRuns = balls.reduce(
    (sum, ball) => sum + ball.totalRuns,
    0
  );

  const actualBucketIndex = getBucketIndex(totalRuns);

  const actualBucket = ["0-5", "6-10", "11+"][actualBucketIndex];

  const predictions = await Prediction.find({
    matchId,
    innings,
    over,
    evaluated: false
  });

  for (const prediction of predictions) {
    const predictedBucketIndex = ["0-5", "6-10", "11+"]
      .indexOf(prediction.bucket);

    const difference = Math.abs(
      predictedBucketIndex - actualBucketIndex
    );

    prediction.points = difference === 0 ? 10 : difference === 1 ? 3 : 0;
    prediction.evaluated = true;

    await prediction.save();
  }

  return {
    matchId,
    innings,
    over,
    totalRuns,
    actualBucket,
    evaluatedCount: predictions.length
  };
};

module.exports = { evaluatePredictions };