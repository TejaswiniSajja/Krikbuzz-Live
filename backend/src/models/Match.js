
const mongoose = require("mongoose");

const matchSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true
    },
    teamA: {
      name: { type: String, required: true },
      shortName: { type: String, required: true }
    },
    teamB: {
      name: { type: String, required: true },
      shortName: { type: String, required: true }
    },
    status: {
      type: String,
      enum: ["upcoming", "live", "completed"],
      default: "upcoming"
    },
    currentInnings: {
      type: Number,
      default: 1
    },
    currentSequence: {
      type: Number,
      default: 0
    },
    venue: {
      type: String,
      default: "Krikbuzz Stadium"
    },
    _id: {
      type: String,
      required: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Match", matchSchema);
