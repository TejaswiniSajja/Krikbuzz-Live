
const WebSocket = require("ws");

const url = "ws://localhost:5000/ws?matchId=demo&since=783";

const client1 = new WebSocket(url);
const client2 = new WebSocket(url);

let connectedClients = 0;
let receivedClients = new Set();

function setupClient(client, name) {
  client.on("open", () => {
    console.log(`${name} connected!`);
    connectedClients++;

    if (connectedClients === 2) {
      console.log("Both fans connected. Waiting for a chat message...");
    }
  });

  client.on("message", (data) => {
    const message = JSON.parse(data.toString());

    if (message.type === "chat") {
      console.log(`${name} received: ${message.text}`);
      receivedClients.add(name);

      if (receivedClients.size === 2) {
        console.log("Chat broadcast test passed!");
        client1.close();
        client2.close();
      }
    }
  });

  client.on("error", (error) => {
    console.error(`${name} error:`, error.message);
  });

  client.on("close", () => {
    console.log(`${name} disconnected.`);
  });
}

setupClient(client1, "Fan 1");
setupClient(client2, "Fan 2");

setTimeout(() => {
  if (receivedClients.size < 2) {
    console.log("Chat broadcast test timed out.");
    client1.close();
    client2.close();
    process.exitCode = 1;
  }
}, 20000);