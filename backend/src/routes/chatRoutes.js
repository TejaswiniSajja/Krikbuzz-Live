
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const chatRateLimiter = require("../middleware/chatRateLimiter");

const {
  sendMessage,
  getMessages
} = require("../controllers/chatController");

const { askMatch } = require("../controllers/askController");

router.get("/:id/chat", getMessages);

router.post(
  "/:id/chat",
  protect,
  chatRateLimiter,
  sendMessage
);

router.post("/:id/ask", protect, askMatch);

module.exports = router;