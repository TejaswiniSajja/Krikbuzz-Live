
const WebSocket = require("ws");

const MATCH_ID = "prediction-test";
const LAST_RECEIVED_SEQ = 0;

const socket = new WebSocket(
  `ws://localhost:5000/ws?matchId=${MATCH_ID}&since=${LAST_RECEIVED_SEQ}`
);

let receivedSequences = [];

socket.on("open", () => {
  console.log("WebSocket connected!");
  console.log(`Reconnecting after sequence ${LAST_RECEIVED_SEQ}`);
});

socket.on("message", (data) => {
  const message = JSON.parse(data.toString());

  if (message.type !== "ball") return;

  console.log(
    `Received sequence: ${message.seq}, runs: ${message.totalRuns}`
  );

  receivedSequences.push(message.seq);

  if (receivedSequences.length === 6) {
    const isOrdered = receivedSequences.every(
      (seq, index, arr) => index === 0 || seq > arr[index - 1]
    );

    const hasNoDuplicates =
      new Set(receivedSequences).size === receivedSequences.length;

    console.log("Received sequences:", receivedSequences);
    console.log("Ascending order:", isOrdered);
    console.log("No duplicates:", hasNoDuplicates);

    if (isOrdered && hasNoDuplicates) {
      console.log("WebSocket replay test passed!");
    } else {
      console.log("WebSocket replay test failed!");
    }

    socket.close();
  }
});

socket.on("error", (error) => {
  console.error("WebSocket error:", error.message);
});

socket.on("close", () => {
  console.log("WebSocket disconnected.");
});
