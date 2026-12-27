
import { useCallback, useEffect, useState } from "react";
import api from "./services/api";

export default function Leaderboard({ matchId }) {
  const [leaders, setLeaders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchLeaderboard = useCallback(async () => {
    try {
      const response = await api.get(
        `/api/matches/${matchId}/leaderboard`
      );
      setLeaders(response.data.leaderboard || []);
      setError("");
    } catch (err) {
      setError("Unable to load leaderboard.");
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    fetchLeaderboard();

    const interval = setInterval(fetchLeaderboard, 10000);
    return () => clearInterval(interval);
  }, [fetchLeaderboard]);

  return (
    <div className="panel feature-panel leaderboard-panel">
      <div className="feature-icon">🏆</div>
      <p className="eyebrow">TOP FANS</p>
      <h2>Prediction Leaderboard</h2>
      <p>Compete with other fans and climb the rankings.</p>

      {loading ? (
        <p>Loading leaderboard...</p>
      ) : error ? (
        <p className="prediction-message" role="alert">{error}</p>
      ) : leaders.length === 0 ? (
        <p>No predictions yet. Be the first to participate!</p>
      ) : (
        <div className="leaderboard-list">
          {leaders.map((leader, index) => (
            <div className="leaderboard-item" key={leader.userId}>
              <div className="leaderboard-rank">
                {index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : `#${index + 1}`}
              </div>

              <div className="leaderboard-user">
                <strong>{leader.name}</strong>
                <small>
                  {leader.predictionsCount} prediction(s)
                  {" · "}
                  {leader.evaluatedCount} evaluated
                </small>
              </div>

              <div className="leaderboard-points">
                <strong>{leader.totalPoints}</strong>
                <small>points</small>
              </div>
            </div>
          ))}
        </div>
      )}

      <small>Updates automatically every 10 seconds.</small>
    </div>
  );
}
