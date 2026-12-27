
import { useCallback, useEffect, useState } from "react";
import api from "./services/api";

export default function ChatPanel({
  user,
  matchId,
  messages,
  onNewMessage
}) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const loadMessages = useCallback(async () => {
    try {
      const response = await api.get(
        `/api/matches/${matchId}/chat`
      );

      response.data.messages?.forEach(onNewMessage);
      setError("");
    } catch {
      setError("Unable to load chat messages.");
    } finally {
      setLoading(false);
    }
  }, [matchId, onNewMessage]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  const sendMessage = async (event) => {
    event.preventDefault();

    if (!user) {
      setError("Please login to join the conversation.");
      return;
    }

    if (!text.trim()) return;

    setSending(true);
    setError("");

    try {
      const token = localStorage.getItem("krikbuzzToken");

      const response = await api.post(
        `/api/matches/${matchId}/chat`,
        { text: text.trim() },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      onNewMessage(response.data.chat);
      setText("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to send your message. Please try again."
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="panel feature-panel chat-panel">
      <div className="feature-icon">💬</div>

      <p className="eyebrow">FAN COMMUNITY</p>
      <h2>Live Fan Chat</h2>
      <p>Share your reactions with other cricket fans.</p>

      <div className="chat-messages" aria-live="polite">
        {loading ? (
          <p>Loading messages...</p>
        ) : messages.length === 0 ? (
          <p>No messages yet. Start the conversation!</p>
        ) : (
          messages.map((message) => (
            <div className="chat-message" key={message._id}>
              <strong>
                {message.userId?.name || "Fan"}
              </strong>
              <p>{message.text}</p>
              <small>
                {message.createdAt
                  ? new Date(message.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit"
                    })
                  : ""}
              </small>
            </div>
          ))
        )}
      </div>

      <form className="chat-form" onSubmit={sendMessage}>
        <label htmlFor="chat-input">Your message</label>

        <textarea
          id="chat-input"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Say something about the match..."
          maxLength={500}
          rows={2}
          disabled={!user || sending}
        />

        <small>{text.length}/500 characters</small>

        <button
          type="submit"
          className="auth-button"
          disabled={!user || sending || !text.trim()}
        >
          {sending ? "Sending..." : "Send Message"}
        </button>
      </form>

      {!user && (
        <small>Login to participate in live chat.</small>
      )}

      {error && (
        <p className="prediction-message" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
