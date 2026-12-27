
const { WebSocketServer, WebSocket } = require("ws");
const { URL } = require("url");
const Match = require("../models/Match");
const Ball = require("../models/Ball");

const setupWebSocket = (server) => {
  const wss = new WebSocketServer({
    server,
    path: "/ws"
  });

  wss.on("connection", async (socket, request) => {
    const url = new URL(request.url, "http://localhost");

    const matchId = url.searchParams.get("matchId");
    const since = Number(url.searchParams.get("since") || 0);

    if (
      !matchId ||
      !Number.isSafeInteger(since) ||
      since < 0
    ) {
      socket.close(1008, "Invalid connection parameters");
      return;
    }
    socket.matchId = matchId;
    socket.lastSentSeq = since;
    socket.replaying = true;
    socket.pendingBalls = [];

    try {
      const match = await Match.findById(matchId);

      if (!match) {
        socket.close(1008, "Match not found");
        return;
      }

      // Register the client before replaying to avoid missing new balls.
      socket.matchId = matchId;
      socket.lastSentSeq = since;
      socket.replaying = true;
      socket.pendingBalls = [];

      // Get all missed balls in sequence order.
      const missedBalls = await Ball.find({
        matchId,
        seq: { $gt: since }
      })
        .sort({ seq: 1 })
        .lean();

      // Send missed balls first.
      for (const ball of missedBalls) {
        if (socket.readyState !== WebSocket.OPEN) return;

        socket.send(JSON.stringify({
          type: "ball",
          ...ball
        }));

        socket.lastSentSeq = ball.seq;
      }

      // Send balls generated while replay was running.
      socket.pendingBalls.sort((a, b) => a.seq - b.seq);

      for (const ball of socket.pendingBalls) {
        if (
          socket.readyState !== WebSocket.OPEN ||
          ball.seq <= socket.lastSentSeq
        ) {
          continue;
        }

        socket.send(JSON.stringify({
          type: "ball",
          ...ball
        }));

        socket.lastSentSeq = ball.seq;
      }

      socket.pendingBalls = [];
      socket.replaying = false;

      console.log(`Fan connected to match ${matchId}, from seq ${since}`);
    } catch (error) {
      console.error("WebSocket connection error:", error.message);

      if (socket.readyState === WebSocket.OPEN) {
        socket.close(1011, "Server error");
      }
    }
  });

  // Broadcast a new ball to all fans watching that match.
  const broadcastBall = (ballData) => {
    wss.clients.forEach((client) => {
      if (
        client.readyState !== WebSocket.OPEN ||
        client.matchId !== ballData.matchId
      ) {
        return;
      }

      if (client.replaying) {
        client.pendingBalls.push(ballData);
        return;
      }

      if (ballData.seq <= client.lastSentSeq) {
        return;
      }

      client.send(JSON.stringify({
        type: "ball",
        ...ballData
      }));

      client.lastSentSeq = ballData.seq;
    });
  };

  // Broadcast a new chat message to fans watching the same match.
const broadcastChat = (chatData) => {
  wss.clients.forEach((client) => {
    if (
      client.readyState !== WebSocket.OPEN ||
      client.matchId !== chatData.matchId
    ) {
      return;
    }

    client.send(JSON.stringify({
      type: "chat",
      ...chatData
    }));
  });
};

// Broadcast AI commentary separately from the live ball event.
const broadcastCommentary = (commentaryData) => {
  wss.clients.forEach((client) => {
    if (
      client.readyState !== WebSocket.OPEN ||
      client.matchId !== commentaryData.matchId
    ) {
      return;
    }

    client.send(JSON.stringify({
      type: "commentary",
      ...commentaryData
    }));
  });
};

console.log("WebSocket server ready at /ws");

return {
  broadcastBall,
  broadcastChat,
  broadcastCommentary
};
};

module.exports = setupWebSocket;
