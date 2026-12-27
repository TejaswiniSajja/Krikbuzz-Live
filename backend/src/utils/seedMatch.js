
const Match = require("../models/Match");

const seedMatch = async () => {
  try {
    let match = await Match.findById("demo");

    if (!match) {
      match = await Match.create({
        _id: "demo",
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

      console.log("Demo match created!");
    } else {
      console.log("Demo match already exists!");
    }
  } catch (error) {
    console.error("Seed match error:", error.message);
  }
};

module.exports = seedMatch;
