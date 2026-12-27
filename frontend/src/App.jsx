
import { useCallback, useEffect, useRef, useState } from "react";
import api from "./services/api";
import AuthPanel from "./AuthPanel";
import PredictionPanel from "./PredictionPanel";
import Leaderboard from "./Leaderboard";
import ChatPanel from "./ChatPanel";
import AskMatchPanel from "./AskMatchPanel";
import "./App.css";

const MATCH_ID = "acciojob-final";
const API_ORIGIN = import.meta.env.VITE_API_URL || "http://localhost:5000";

function App() {
  const [serverStatus, setServerStatus] = useState("Checking");
  const [score, setScore] = useState(null);
  const [deliveries, setDeliveries] = useState([]);
  const [connection, setConnection] = useState("Connecting");
  const [error, setError] = useState("");
  const [simMessage, setSimMessage] = useState("");
  const [chatMessages, setChatMessages] = useState([]);

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("krikbuzzUser")) || null;
    } catch {
      return null;
    }
  });

  const lastSeqRef = useRef(0);

  const handleIncomingChat = useCallback((chat) => {
    if (!chat?._id) return;

    setChatMessages((previous) => {
      if (previous.some((item) => item._id === chat._id)) {
        return previous;
      }

      return [...previous, chat].slice(-50);
    });
  }, []);

  // Load scoreboard and delivery history
  const loadMatch = useCallback(async () => {
    try {
      const [scoreResponse, ballsResponse] = await Promise.all([
        api.get(`/api/matches/${MATCH_ID}/score`),
        api.get(`/api/matches/${MATCH_ID}/balls?since=0`)
      ]);

      const scoreData = scoreResponse.data.score || scoreResponse.data;
      setScore(scoreData);

      const balls = ballsResponse.data.balls || [];

      setDeliveries((previous) => {
        const merged = new Map(
          previous.map((ball) => [ball.seq, ball])
        );

        balls.slice(-12).forEach((ball) => {
          merged.set(ball.seq, ball);
        });

        return [...merged.values()]
          .sort((a, b) => b.seq - a.seq)
          .slice(0, 12);
      });

      if (balls.length > 0) {
        lastSeqRef.current = Math.max(
          lastSeqRef.current,
          ...balls.map((ball) => ball.seq)
        );
      }

      setError("");
    } catch (err) {
      console.error("Unable to load match:", err);
      setError("Unable to load match data. Check the backend connection.");
    }
  }, []);

  // Health check and WebSocket connection
  useEffect(() => {
    let socket;
    let reconnectTimer;
    let stopped = false;

    const checkHealth = async () => {
      try {
        const response = await api.get("/api/health");

        setServerStatus(
          response.data.status === "ok" ? "Online" : "Unavailable"
        );
      } catch {
        setServerStatus("Offline");
      }
    };

    const connectWebSocket = () => {
      if (stopped) return;

      const socketUrl = new URL("/ws", API_ORIGIN);

      socketUrl.protocol =
        socketUrl.protocol === "https:" ? "wss:" : "ws:";

      socketUrl.searchParams.set("matchId", MATCH_ID);
      socketUrl.searchParams.set("since", String(lastSeqRef.current));

      socket = new WebSocket(socketUrl.toString());

      socket.onopen = () => {
        setConnection("Connected");
      };

      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);

          if (message.type === "chat") {
            handleIncomingChat(message);
          }

          if (message.type === "ball") {
            if (message.seq <= lastSeqRef.current) return;

            lastSeqRef.current = message.seq;

            setDeliveries((previous) =>
              [message, ...previous.filter(
                (ball) => ball.seq !== message.seq
              )].slice(0, 12)
            );

            loadMatch();
          }

          if (message.type === "commentary") {
            setDeliveries((previous) =>
              previous.map((ball) =>
                ball.seq === message.seq
                  ? { ...ball, commentary: message.commentary }
                  : ball
              )
            );
          }
        } catch (err) {
          console.error("Invalid WebSocket message:", err);
        }
      };

      socket.onclose = () => {
        setConnection("Reconnecting");

        if (!stopped) {
          reconnectTimer = setTimeout(connectWebSocket, 3000);
        }
      };

      socket.onerror = () => {
        setConnection("Connection issue");
        socket.close();
      };
    };

    checkHealth();
    loadMatch();
    connectWebSocket();

    const refreshTimer = setInterval(() => {
      checkHealth();
      loadMatch();
    }, 10000);

    return () => {
      stopped = true;
      clearInterval(refreshTimer);
      clearTimeout(reconnectTimer);

      if (socket) {
        socket.close();
      }
    };
  }, [loadMatch, handleIncomingChat]);

  // Format delivery result
  const formatRuns = (ball) => {
    if (ball.isWicket) return "W";
    if (ball.extraType === "wide") return `${ball.totalRuns} wd`;
    if (ball.extraType === "no-ball") return `${ball.totalRuns} nb`;

    return ball.totalRuns ?? ball.runs ?? 0;
  };

  // Admin-only ball simulation
  const handleSimulate = async () => {
    try {
      const token = localStorage.getItem("krikbuzzToken");

      await api.post(
        `/api/matches/${MATCH_ID}/simulate`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setSimMessage("Ball simulated successfully!");
      await loadMatch();
    } catch (err) {
      setSimMessage(
        err.response?.data?.message || "Simulation failed."
      );
    }
  };

  return (
    <div className="app-shell">
      {/* Navigation */}
      <header className="topbar">
        <a className="brand" href="/">
          <span className="brand-icon">🏏</span>
          <span>
            KRIK<span className="brand-highlight">BUZZ</span>
          </span>
        </a>

        <nav className="top-nav">
          <a className="active" href="#live">Live Match</a>
          <a href="#deliveries">Commentary</a>
          <a href="#about">About</a>
        </nav>

        <div className="system-status">
          <span
            className={`status-dot ${
              serverStatus === "Online" ? "online" : ""
            }`}
          />
          API {serverStatus}
          <AuthPanel user={user} onAuthChange={setUser} />
        </div>
      </header>

      <main className="main-content">
        {/* Welcome section */}
        <section className="welcome-section">
          <div>
            <p className="eyebrow">
              THE ULTIMATE CRICKET EXPERIENCE
            </p>

            <h1>Every ball. Every moment.</h1>

            <p className="welcome-subtitle">
              Follow the action, make predictions and experience cricket live.
            </p>
          </div>

          <div className="live-pill">
            <span className="pulse-dot" />
            LIVE CENTRE
          </div>
        </section>

        {/* Match scoreboard */}
        <section className="match-card" id="live">
          <div className="match-card-header">
            <div>
              <span className="match-label">
                INTERNATIONAL CRICKET
              </span>
              <h2>India vs Australia</h2>
            </div>

            <span className="match-live">
              <span className="pulse-dot" />
              LIVE
            </span>
          </div>

          <div className="teams-score">
            <div className="team">
              <div className="team-flag">🇮🇳</div>
              <div>
                <h3>IND</h3>
                <p>India</p>
              </div>
            </div>

            <div className="score-display">
              <div className="score-main">
                {score
                  ? `${score.runs ?? 0}/${score.wickets ?? 0}`
                  : "--/--"}
              </div>

              <div className="score-overs">
                {score
                  ? `${score.overs ?? "0.0"} overs`
                  : "Loading score"}
              </div>

              <div className="versus">VS</div>
            </div>

            <div className="team team-right">
              <div>
                <h3>AUS</h3>
                <p>Australia</p>
              </div>
              <div className="team-flag">🇦🇺</div>
            </div>
          </div>

          {/* Match statistics */}
          <div className="match-stats">
            <div className="stat">
              <span>RUN RATE</span>
              <strong>
                {score?.runRate != null
                  ? Number(score.runRate).toFixed(2)
                  : "--"}
              </strong>
            </div>

            <div className="stat">
              <span>OVERS</span>
              <strong>{score?.overs ?? "--"}</strong>
            </div>

            <div className="stat">
              <span>WICKETS</span>
              <strong>{score?.wickets ?? "--"}</strong>
            </div>

            <div className="stat">
              <span>LIVE FEED</span>
              <strong className="feed-status">
                {connection}
              </strong>
            </div>
          </div>

          <div className="match-footer">
            <span>🏟️ Krikbuzz Stadium</span>
            <span>Match ID: {MATCH_ID}</span>
          </div>

          {/* Admin controls */}
          {user?.role === "admin" && (
            <div className="admin-controls">
              <button
                className="auth-button"
                onClick={handleSimulate}
              >
                + Simulate Ball
              </button>

              {simMessage && <span>{simMessage}</span>}
            </div>
          )}
        </section>

        {error && (
          <div className="error-banner">
            {error}
          </div>
        )}

        {/* Commentary and interactive features */}
        <section className="content-grid">
          {/* Live commentary */}
          <div className="panel deliveries-panel" id="deliveries">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">BALL BY BALL</p>
                <h2>Live Commentary</h2>
              </div>

              <span className="live-pill small">
                <span className="pulse-dot" />
                LIVE
              </span>
            </div>

            {deliveries.length === 0 ? (
              <div className="empty-state">
                <span>🏏</span>
                <p>Waiting for the first delivery...</p>
                <small>
                  New balls will appear here automatically.
                </small>
              </div>
            ) : (
              <div className="delivery-list">
                {deliveries.map((ball) => (
                  <article
                    className="delivery-item"
                    key={ball.seq}
                  >
                    <div
                      className={`delivery-result ${
                        ball.isWicket ? "wicket" : ""
                      }`}
                    >
                      {formatRuns(ball)}
                    </div>

                    <div className="delivery-details">
                      <div className="delivery-meta">
                        <strong>
                          Over {(ball.over ?? 0) + 1}.{ball.ballInOver ?? 0}
                        </strong>

                        <span>SEQ #{ball.seq}</span>
                      </div>

                      <p>
                        {ball.commentary ||
                          (ball.isWicket
                            ? "Wicket! The batter is dismissed."
                            : `${ball.battingTeam || "Team"} scores ${ball.totalRuns ?? 0} run(s).`)}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          {/* Interactive side features */}
          <aside className="side-column">
            <PredictionPanel
              user={user}
              matchId={MATCH_ID}
              score={score}
            />

            <Leaderboard matchId={MATCH_ID} />

            <ChatPanel
              user={user}
              matchId={MATCH_ID}
              messages={chatMessages}
              onNewMessage={handleIncomingChat}
            />

            <AskMatchPanel
              user={user}
              matchId={MATCH_ID}
            />
          </aside>
        </section>

        {/* Footer */}
        <footer id="about">
          <span>🏏 KRIKBUZZ LIVE</span>
          <span>
            Built for cricket fans, powered by real-time technology.
          </span>
        </footer>
      </main>
    </div>
  );
}

export default App;

