const authRoutes = require("./routes/authRoutes");
const express = require("express");
const cors = require("cors");
const matchRoutes = require("./routes/matchRoutes");
const predictionRoutes = require("./routes/predictionRoutes");
const chatRoutes = require("./routes/chatRoutes");

const app = express();

// Middleware
const allowedOrigins = [
  "http://localhost:5173",
  ...(process.env.FRONTEND_URL || "").split(",").filter(Boolean)
];

app.use(cors({ origin: allowedOrigins }));

app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/matches", matchRoutes);
app.use("/api/matches", predictionRoutes);
app.use("/api/matches", chatRoutes);

// Health check API
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok"
  });
});

module.exports = app;