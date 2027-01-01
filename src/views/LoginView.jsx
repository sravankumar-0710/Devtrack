import { useState } from "react";
import { TrendingUp, HardDrive, AlertCircle, CheckCircle2, Mail, Lock, User } from "lucide-react";

/**
 * LoginView — supports:
 *   - Private Email/Password Sign In & Create Account (+ Password Reset)
 *   - Continue with Google
 *   - Optional Local Mode (saved in this browser)
 */
export function LoginView({
  signIn,
  signUpWithEmail,
  signInWithEmail,
  resetPassword,
  signInLocal,
  loading,
  error,
  notice,
  clearMessages,
}) {
  const [mode, setMode] = useState("signin"); // signin | signup
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const switchMode = (next) => {
    setMode(next);
    clearMessages?.();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signup") {
        await signUpWithEmail?.(name, email, password);
      } else {
        await signInWithEmail?.(email, password);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setBusy(true);
    try {
      await signIn?.();
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    setBusy(true);
    try {
      await resetPassword?.(email);
    } finally {
      setBusy(false);
    }
  };

  const disabled = loading || busy;

  return (
    <div style={{
      minHeight: "100vh",
      background: "var(--bg-base)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "var(--font-mono)",
      padding: 24,
    }}>
      <div style={{
        width: "100%",
        maxWidth: 430,
        padding: "32px 28px",
        borderRadius: 16,
        background: "rgba(255,255,255,0.025)",
        border: "1px solid var(--border-mid)",
      }}>
        {/* Brand */}
        <div style={{ textAlign: "center", marginBottom: 22 }}>
          <div style={{
            width: 52, height: 52, borderRadius: 14,
            background: "linear-gradient(135deg,#f4f4f4,#727272)",
            display: "flex", alignItems: "center", justifyContent: "center",
            margin: "0 auto 14px",
          }}>
            <TrendingUp size={24} color="#000" />
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: "#fff", letterSpacing: "0.04em", margin: "0 0 4px" }}>
            DEVTRACK
          </h1>
          <p style={{ fontSize: 12, color: "#727272", margin: 0 }}>
            Private progress tracking — every new account starts at Day 1.
          </p>
        </div>

        {/* Sign In / Create Account Switcher */}
        <div className="planner-segment" style={{ width: "100%", display: "flex", marginBottom: 16 }}>
          <button
            type="button"
            onClick={() => switchMode("signin")}
            className={`planner-segment-btn ${mode === "signin" ? "planner-segment-btn-active" : ""}`}
            style={{ flex: 1 }}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => switchMode("signup")}
            className={`planner-segment-btn ${mode === "signup" ? "planner-segment-btn-active" : ""}`}
            style={{ flex: 1 }}
          >
            Create Account
          </button>
        </div>

        {/* Error / Success Messages */}
        {error && (
          <div style={{
            display: "flex", alignItems: "flex-start", gap: 8,
            padding: "10px 12px", borderRadius: 9, marginBottom: 14,
            background: "rgba(244, 244, 244,0.09)",
            border: "1px solid rgba(244, 244, 244,0.3)",
            color: "#d4d4d4", fontSize: 11.5, lineHeight: 1.45,
          }}>
            <AlertCircle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div style={{
            display: "flex", alignItems: "flex-start", gap: 8,
            padding: "10px 12px", borderRadius: 9, marginBottom: 14,
            background: "rgba(244, 244, 244,0.09)",
            border: "1px solid rgba(244, 244, 244,0.3)",
            color: "#f4f4f4", fontSize: 11.5, lineHeight: 1.45,
          }}>
            <CheckCircle2 size={14} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{notice}</span>
          </div>
        )}

        {/* Email / Password Form */}
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {mode === "signup" && (
            <div className="search-box" style={{ padding: "10px 12px" }}>
              <User size={14} color="#727272" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                autoComplete="name"
                required
              />
            </div>
          )}

          <div className="search-box" style={{ padding: "10px 12px" }}>
            <Mail size={14} color="#727272" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              autoComplete="email"
              required
            />
          </div>

          <div className="search-box" style={{ padding: "10px 12px" }}>
            <Lock size={14} color="#727272" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "signup" ? "Password (min 6 characters)" : "Password"}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              required
            />
          </div>

          {mode === "signin" && (
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button
                type="button"
                onClick={handleReset}
                disabled={disabled}
                style={{
                  background: "none", border: "none", color: "#d4d4d4",
                  fontSize: 11, fontFamily: "inherit", cursor: "pointer", padding: 0,
                }}
              >
                Forgot password?
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={disabled}
            className="btn-accent"
            style={{ width: "100%", padding: "11px 16px", fontSize: 12.5, marginTop: 2 }}
          >
            {busy ? "Please wait..." : mode === "signup" ? "Create Account (Start Day 1)" : "Sign In"}
          </button>
        </form>

        {/* Divider */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "16px 0" }}>
          <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.08)" }} />
          <span style={{ fontSize: 10, color: "#727272", fontWeight: 700, letterSpacing: "0.08em" }}>OR</span>
          <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.08)" }} />
        </div>

        {/* Google Sign-In */}
        <button
          type="button"
          onClick={handleGoogle}
          disabled={disabled}
          style={{
            display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
            width: "100%", padding: "11px 18px", borderRadius: 9,
            border: "1px solid rgba(255,255,255,0.14)",
            background: "rgba(255,255,255,0.05)", color: "#fff",
            fontSize: 12.5, fontFamily: "inherit", fontWeight: 600,
            cursor: disabled ? "wait" : "pointer",
            marginBottom: 10,
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24">
            <path fill="#7f7f7f" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#898989" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#bcbcbc" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
            <path fill="#656565" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          Continue with Google
        </button>

        {/* Optional Local Mode */}
        <button
          type="button"
          onClick={() => signInLocal?.(name)}
          disabled={disabled}
          className="btn-surface"
          style={{ width: "100%", fontSize: 11.5, color: "#a2a2a2" }}
        >
          <HardDrive size={13} /> Continue Locally (This Device Only)
        </button>
      </div>
    </div>
  );
}
