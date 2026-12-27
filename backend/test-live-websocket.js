const WebSocket = require("ws");

const MATCH_ID = "prediction-test";
const socket = new WebSocket(
  `ws://localhost:5000/ws?matchId=${MATCH_ID}&since=6`
);

let receivedLiveBall = false;

const timeout = setTimeout(() => {
  if (!receivedLiveBall) {
    console.log("Live WebSocket test timed out.");
    socket.close();
    process.exitCode = 1;
  }
}, 15000);

socket.on("open", () => {
  console.log("Fan connected and waiting for a new delivery...");
});

socket.on("message", (data) => {
  const message = JSON.parse(data.toString());

  if (message.type !== "ball") return;

  console.log("Live delivery received!");
  console.log("Sequence:", message.seq);
  console.log("Runs:", message.totalRuns);

  if (message.seq > 6) {
    receivedLiveBall = true;
    clearTimeout(timeout);
    console.log("Live WebSocket test passed!");
    socket.close();
  }
});

socket.on("error", (error) => {
  clearTimeout(timeout);
  console.error("WebSocket error:", error.message);
});

socket.on("close", () => {
  console.log("WebSocket disconnected.");
});
