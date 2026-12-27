
const rateLimit = require("express-rate-limit");

const chatRateLimiter = rateLimit({
  windowMs: 10 * 1000,
  limit: 5,

  // Track limits separately for each authenticated user.
  keyGenerator: (req) => req.user._id.toString(),

  standardHeaders: true,
  legacyHeaders: false,

  message: {
    message: "Too many chat messages. Please try again after 10 seconds."
  },

  statusCode: 429
});

module.exports = chatRateLimiter;
