
const Chat = require("../models/Chat");
const Match = require("../models/Match");
const { moderateMessage } = require("../services/moderationService");

const sendMessage = async (req, res) => {
  try {
    const { text } = req.body;
    const matchId = req.params.id;

    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({
        message: "Message cannot be empty"
      });
    }

    if (text.trim().length > 500) {
      return res.status(400).json({
        message: "Message cannot exceed 500 characters"
      });
    }

    const match = await Match.findById(matchId);

    if (!match) {
      return res.status(404).json({
        message: "Match not found"
      });
    }

    const moderation = await moderateMessage(text);

    if (!moderation.approved) {
      return res.status(422).json({
        message: moderation.reason
      });
    }

    const message = await Chat.create({
      matchId,
      userId: req.user._id,
      text: text.trim()
    });

    const populatedMessage = await message.populate(
  "userId",
  "name"
);

// Broadcast the approved message to connected fans.
const broadcastChat = req.app.locals.broadcastChat;

if (broadcastChat) {
  broadcastChat(populatedMessage.toObject());
}

res.status(201).json({
  message: "Chat message sent successfully",
  chat: populatedMessage
});
  } catch (error) {
    console.error("Chat error:", error.message);

    res.status(500).json({
      message: "Failed to send chat message"
    });
  }
};

const getMessages = async (req, res) => {
  try {
    const matchId = req.params.id;

    const match = await Match.findById(matchId);

    if (!match) {
      return res.status(404).json({ message: "Match not found" });
    }

    const messages = await Chat.find({
      matchId,
      moderationStatus: "approved"
    })
      .populate("userId", "name")
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    res.status(200).json({
      messages: messages.reverse()
    });
  } catch (error) {
    console.error("Chat history error:", error.message);
    res.status(500).json({ message: "Failed to load chat history" });
  }
};

module.exports = { sendMessage, getMessages };
