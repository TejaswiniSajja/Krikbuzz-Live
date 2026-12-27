
import { useState } from "react";
import api from "./services/api";

export default function AskMatchPanel({ user, matchId }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const askQuestion = async (event) => {
    event.preventDefault();

    if (!user) {
      setError("Please login to ask a question.");
      return;
    }

    if (!question.trim()) return;

    setLoading(true);
    setError("");
    setAnswer("");

    try {
      const token = localStorage.getItem("krikbuzzToken");

      const response = await api.post(
        `/api/matches/${matchId}/ask`,
        { question: question.trim() },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setAnswer(response.data.answer);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to answer your question. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="panel feature-panel ai-panel">
      <div className="feature-icon">✨</div>
      <p className="eyebrow">AI MATCH ASSISTANT</p>
      <h2>Ask the Match</h2>
      <p>Ask questions about the match using recorded match data.</p>

      <form className="ask-form" onSubmit={askQuestion}>
        <label htmlFor="match-question">Your question</label>

        <textarea
          id="match-question"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="What is the current score?"
          rows={3}
          maxLength={300}
          disabled={!user || loading}
        />

        <button
          type="submit"
          className="auth-button"
          disabled={!user || loading || !question.trim()}
        >
          {loading ? "Thinking..." : "Ask AI"}
        </button>
      </form>

      {answer && (
        <div className="ai-answer" aria-live="polite">
          <strong>AI Answer</strong>
          <p>{answer}</p>
        </div>
      )}

      {error && (
        <p className="prediction-message" role="alert">
          {error}
        </p>
      )}

      {!user && <small>Login to ask questions about the match.</small>}
    </section>
  );
}
