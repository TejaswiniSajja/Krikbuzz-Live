const { protect, adminOnly } = require("../middleware/authMiddleware");

const {
  simulateMatchBall
} = require("../controllers/simulationController");
const express = require("express");
const router = express.Router();

const {
  getMatches,
  getBalls,
  getScore
} = require("../controllers/matchController");

router.get("/", getMatches);
router.get("/:id/balls", getBalls);
router.get("/:id/score", getScore);
router.post("/:id/simulate", protect, adminOnly, simulateMatchBall);

module.exports = router;