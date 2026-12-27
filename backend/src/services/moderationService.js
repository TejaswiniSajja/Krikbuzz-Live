const blockedWords = [
  "fuck",
  "shit",
  "bitch",
  "bastard",
  "asshole",
  "motherfucker",
  "idiot",
  "stupid",
  "moron",
  "loser",
  "dumbass"
];
// Backup moderation if Gemini is temporarily unavailable.
const checkBlockedWords = (message) => {
  const normalized = message
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ");

  const words = normalized.split(/\s+/);

  return blockedWords.some((word) => words.includes(word));
};

const moderateMessage = async (message) => {
  // Immediate backup check.
  if (checkBlockedWords(message)) {
    return {
      approved: false,
      reason: "Abusive language is not allowed",
      moderatedBy: "keyword-filter"
    };
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    console.warn("Gemini API key missing. Using keyword filter.");
    return { approved: true, reason: null, moderatedBy: "keyword-filter" };
  }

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
          contents: [
            {
              parts: [
                {
                  text: `You are a chat moderation classifier for a live cricket application.

Classify the following user message.

Block messages containing:
- Personal insults or targeted harassment
- Hate speech or discriminatory abuse
- Threats or encouragement of violence
- Explicit sexual harassment
- Severe profanity directed at another person

Allow:
- Normal cricket discussions
- Friendly banter
- Criticism of a player's performance
- Non-abusive casual expressions

Return ONLY valid JSON:
{"approved": true, "reason": null}
or
{"approved": false, "reason": "Brief explanation"}

User message: ${JSON.stringify(message)}`
                }
              ]
            }
          ],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0
          }
        }),
        signal: AbortSignal.timeout(30000)
      }
    );

    if (!response.ok) {
      throw new Error(`Gemini API returned HTTP ${response.status}`);
    }

    const data = await response.json();
    const resultText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!resultText) {
      throw new Error("Gemini returned an empty moderation result");
    }

    const result = JSON.parse(resultText);

    if (typeof result.approved !== "boolean") {
      throw new Error("Invalid moderation response");
    }

    return {
      approved: result.approved,
      reason: result.approved
        ? null
        : result.reason || "Message violates chat guidelines",
      moderatedBy: "gemini"
    };
    } catch (error) {
    console.error("Gemini moderation failed:", error.message);

    // Use local keyword moderation when Gemini is unavailable.
    const blocked = checkBlockedWords(message);

    return {
      approved: !blocked,
      reason: blocked
        ? "Abusive language is not allowed"
        : null,
      moderatedBy: "keyword-filter"
    };
  }
};

module.exports = { moderateMessage };
