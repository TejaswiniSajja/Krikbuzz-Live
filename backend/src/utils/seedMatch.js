
const Match = require("../models/Match");

const seedMatch = async () => {
  try {
    const matchId = "acciojob-final";

    let match = await Match.findById(matchId);

    if (!match) {
      match = await Match.create({
        _id: matchId,
        title: "India vs Australia",
        teamA: {
          name: "India",
          shortName: "IND"
        },
        teamB: {
          name: "Australia",
          shortName: "AUS"
        },
        status: "live",
        currentInnings: 1,
        currentSequence: 0,
        venue: "Krikbuzz Stadium"
      });

      console.log("Fresh live match created!");
    } else {
      console.log("Fresh match already exists!");
    }
  } catch (error) {
    console.error("Seed match error:", error.message);
    throw error;
  }
};

module.exports = seedMatch;