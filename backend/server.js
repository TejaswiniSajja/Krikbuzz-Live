
require("dotenv").config();

const http = require("http");
const app = require("./src/app");
const connectDB = require("./src/config/db");
const seedMatch = require("./src/utils/seedMatch");
const setupWebSocket = require("./src/services/websocketService");

const PORT = process.env.PORT || 5000;

const {
  startBallSimulation
} = require("./src/services/ballSimulator");

const startServer = async () => {
  await connectDB();
  await seedMatch();

  const server = http.createServer(app);

  const {
  broadcastBall,
  broadcastChat,
  broadcastCommentary
} = setupWebSocket(server);

app.locals.broadcastBall = broadcastBall;
app.locals.broadcastChat = broadcastChat;
app.locals.broadcastCommentary = broadcastCommentary;

  if (process.env.ENABLE_SIMULATOR !== "false") {
  startBallSimulation(
  broadcastBall,
  broadcastCommentary
);
  console.log("Automatic simulator enabled.");
} else {
  console.log("Automatic simulator disabled.");
}

  server.listen(PORT, () => {
    console.log(`Krikbuzz server running on port ${PORT}`);
  });
};

startServer();
