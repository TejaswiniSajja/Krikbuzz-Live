
import { useState } from "react";
import api from "./services/api";

export default function AuthPanel({ user, onAuthChange }) {
  const [mode, setMode] = useState("login");
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setMessage("");
    setBusy(true);

    try {
      const payload = mode === "signup"
        ? { name, email, password }
        : { email, password };

      const response = await api.post(`/api/auth/${mode}`, payload);

      const { token, user: account } = response.data;

      localStorage.setItem("krikbuzzToken", token);
      localStorage.setItem("krikbuzzUser", JSON.stringify(account));

      onAuthChange(account);
      setPassword("");
      setMessage("Successfully authenticated!");

      setTimeout(() => setIsOpen(false), 800);
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Authentication failed."
      );
    } finally {
      setBusy(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("krikbuzzToken");
    localStorage.removeItem("krikbuzzUser");
    onAuthChange(null);
  };

  return (
    <div className="auth-container">
      {user ? (
        <div className="auth-bar">
          <span>Welcome, <strong>{user.name}</strong></span>
          <button className="auth-button logout-button" onClick={logout}>
            Logout
          </button>
        </div>
      ) : (
        <button
          className="auth-button auth-open-button"
          onClick={() => {
            setMode("login");
            setMessage("");
            setIsOpen(true);
          }}
        >
          Login / Sign Up
        </button>
      )}

      {isOpen && !user && (
        <div
          className="auth-overlay"
          onClick={() => setIsOpen(false)}
        >
          <section
            className="auth-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="auth-close"
              onClick={() => setIsOpen(false)}
              aria-label="Close authentication"
            >
              ×
            </button>

            <h2>
              {mode === "login" ? "Welcome Back" : "Join Krikbuzz Live"}
            </h2>

            <p>Sign in to predict, chat and interact with the match.</p>

            <form onSubmit={submit}>
              {mode === "signup" && (
                <input
                  placeholder="Your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              )}

              <input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <input
                type="password"
                placeholder="Password (minimum 8 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
              />

              <button className="auth-button" disabled={busy}>
                {busy
                  ? "Please wait..."
                  : mode === "login"
                    ? "Login"
                    : "Create Account"}
              </button>
            </form>

            {message && <p className="auth-message">{message}</p>}

            <button
              className="auth-switch"
              onClick={() => {
                setMode(mode === "login" ? "signup" : "login");
                setMessage("");
              }}
            >
              {mode === "login"
                ? "New here? Create an account"
                : "Already registered? Login"}
            </button>
          </section>
        </div>
      )}
    </div>
  );
}