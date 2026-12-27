
import { useEffect, useState } from "react";
import api from "./services/api";

export default function PredictionPanel({ user, matchId, score }) {
  const [bucket, setBucket] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [predictionOver, setPredictionOver] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  const legalBalls = Number(score?.legalBalls ?? 0);
  const innings = Number(score?.innings ?? 1);

  // Backend uses zero-based over numbers.
  const nextOver =
  legalBalls % 6 === 0
    ? Math.floor(legalBalls / 6)
    : Math.floor(legalBalls / 6) + 1;

  useEffect(() => {
    setBucket("");
    setMessage("");
    setSubmitted(false);
    setPredictionOver(nextOver);
  }, [nextOver, innings]);

  const submitPrediction = async () => {
    if (!user) {
      setMessage("Please login before submitting a prediction.");
      return;
    }

    if (user.role !== "fan") {
      setMessage("Only fan accounts can submit predictions.");
      return;
    }

    if (!bucket) {
      setMessage("Please select a runs bucket.");
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      const token = localStorage.getItem("krikbuzzToken");

      const response = await api.post(
        `/api/matches/${matchId}/predictions`,
        {
          innings,
          over: predictionOver,
          bucket
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setSubmitted(true);
      setMessage(response.data.message || "Prediction submitted!");
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Unable to submit prediction."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="panel feature-panel prediction-panel">
      <div className="feature-icon">🎯</div>
      <p className="eyebrow">MATCH PREDICTIONS</p>
      <h2>Predict the next over</h2>

      <p>
        Predict how many runs India will score in the next over.
      </p>

      <div className="prediction-over">
        Predicting Over <strong>{predictionOver + 1}</strong>
      </div>

      <div className="prediction-options">
        {["0-5", "6-10", "11+"].map((option) => (
          <button
            key={option}
            type="button"
            className={`prediction-option ${
              bucket === option ? "selected" : ""
            }`}
            disabled={submitted || busy}
            onClick={() => setBucket(option)}
          >
            {option}
          </button>
        ))}
      </div>

      <button
        type="button"
        className="auth-button prediction-submit"
        onClick={submitPrediction}
        disabled={busy || submitted}
      >
        {busy
          ? "Submitting..."
          : submitted
            ? "Prediction Submitted"
            : "Submit Prediction"}
      </button>

      {message && (
        <p className="prediction-message" role="status">
          {message}
        </p>
      )}

      {!user && (
        <small>Login as a fan to participate.</small>
      )}

      {user?.role === "admin" && (
        <small>Admin accounts cannot submit fan predictions.</small>
      )}
    </div>
  );
}