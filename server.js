import express from "express";
import { WebSocket } from "ws";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 4000;

let ws;
let reconnectInterval;

// Connect to Receiver WebSocket with reconnection
function connectWebSocket() {
  ws = new WebSocket("ws://localhost:8080");

  ws.on("open", () => {
    console.log("✅ Connected to receiver WebSocket");
    if (reconnectInterval) {
      clearInterval(reconnectInterval);
      reconnectInterval = null;
    }
  });

  ws.on("error", (error) => {
    console.error("❌ WebSocket error:", error.message);
  });

  ws.on("close", () => {
    console.log("🔄 WebSocket disconnected. Reconnecting...");
    if (!reconnectInterval) {
      reconnectInterval = setInterval(() => {
        console.log("Attempting to reconnect...");
        connectWebSocket();
      }, 5000);
    }
  });
}

connectWebSocket();

// Express setup
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/public", express.static(path.join(__dirname, "public")));

// Serve admin UI
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "admin.html"));
});

// Get current leaderboard
app.get("/leaderboard.json", (req, res) => {
  const leaderboard = JSON.parse(fs.readFileSync("leaderboard.json", "utf-8"));
  res.json(leaderboard);
});

// Handle update from admin
app.post("/update", (req, res) => {
  try {
    const leaderboard = req.body;

    // Validate data
    if (!Array.isArray(leaderboard)) {
      return res.status(400).json({ error: "Invalid data format" });
    }

    // Save changes
    fs.writeFileSync("leaderboard.json", JSON.stringify(leaderboard, null, 2));

    // Send update to WebSocket receiver if connected
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: "update",
          payload: leaderboard,
        })
      );
      console.log("📤 Sent update to receiver");
    } else {
      console.warn("⚠️ WebSocket not connected, data saved locally only");
    }

    res.json({ success: true, message: "Leaderboard updated!" });
  } catch (error) {
    console.error("Error updating leaderboard:", error);
    res.status(500).json({ error: "Failed to update leaderboard" });
  }
});

// Start admin server
app.listen(PORT, () => {
  console.log(`🧠 Admin sender running on http://localhost:${PORT}`);
 
});