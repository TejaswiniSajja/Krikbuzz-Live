
const generateCommentary = async (ball) => {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return "Commentary unavailable.";
  }

  const prompt = `
You are a professional cricket commentator.

Generate one short, exciting commentary sentence using ONLY these delivery facts.

Batting team: ${ball.battingTeam}
Over: ${ball.over + 1}.${ball.ballInOver}
Runs off bat: ${ball.runs}
Extras: ${ball.extras}
Extra type: ${ball.extraType}
Total runs: ${ball.totalRuns}
Wicket: ${ball.isWicket}
Wicket type: ${ball.wicketType || "Not applicable"}

Rules:
- Never invent player names, match situations, or statistics.
- Mention only facts supported by the supplied data.
- If a wicket occurred, describe the wicket.
- Keep the commentary under 25 words.
- Return only the commentary sentence.
`;

  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 60
          }
        }),
        signal: AbortSignal.timeout(15000)
      }
    );

    if (!response.ok) {
      throw new Error(`Gemini API returned HTTP ${response.status}`);
    }

    const data = await response.json();
    const commentary = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    if (!commentary) {
      throw new Error("Empty commentary response");
    }

    return commentary.replace(/^["']|["']$/g, "");
  } catch (error) {
    console.error("AI commentary generation failed:", error.message);
    return "Live delivery recorded.";
  }
};

module.exports = { generateCommentary };
