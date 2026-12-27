
const mongoose = require("mongoose");

const ballSchema = new mongoose.Schema(
  {
    matchId: {
        type: String,
        ref: "Match",
        required: true
    },
    seq: {
      type: Number,
      required: true
    },
    innings: {
      type: Number,
      required: true
    },
    over: {
      type: Number,
      required: true
    },
    ballInOver: {
      type: Number,
      required: true
    },
    battingTeam: {
      type: String,
      required: true
    },
    batsman: String,
    bowler: String,
    runs: {
      type: Number,
      default: 0
    },
    extras: {
      type: Number,
      default: 0
    },
    extraType: {
      type: String,
      enum: ["none", "wide", "no-ball", "bye", "leg-bye"],
      default: "none"
    },
    totalRuns: {
      type: Number,
      default: 0
    },
    isWicket: {
      type: Boolean,
      default: false
    },
    wicketType: String,
    isLegalDelivery: {
      type: Boolean,
      default: true
    },
    commentary: {
      type: String,
      default: ""
    }
  },
  { timestamps: true }
);

ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });
ballSchema.index({ matchId: 1, innings: 1, over: 1, seq: 1 });

module.exports = mongoose.model("Ball", ballSchema);