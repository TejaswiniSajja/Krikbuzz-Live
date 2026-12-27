
const Match = require("../models/Match");

const seedMatch = async () => {
  try {
    // Reuse an existing live Krikbuzz match if one is available.
    let match = await Match.findOne({
      title: "India vs Australia",
      status: "live"
    }).sort({ createdAt: -1 });

    if (!match) {
      const matchId = `acciojob-${Date.now()}`;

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

      console.log("New live match created:", matchId);
    } else {
      console.log("Existing live match found:", match._id);
    }

    return match;
  } catch (error) {
    console.error("Seed match error:", error.message);
    throw error;
  }
};

module.exports = seedMatch;
