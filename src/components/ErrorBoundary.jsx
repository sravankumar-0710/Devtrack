import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

/**
 * ErrorBoundary — prevents runtime errors from crashing the entire app into a white screen.
 */
export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error("ErrorBoundary caught:", error, info);
  }

  componentDidUpdate(prevProps) {
    // Auto-reset when the user navigates to another view
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, error: null });
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div style={{
        minHeight: this.props.fullScreen ? "100vh" : 360,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 28,
        background: "var(--bg-base)",
        color: "var(--text-primary)",
        fontFamily: "var(--font-mono)",
      }}>
        <div style={{
          maxWidth: 460,
          width: "100%",
          padding: "28px 24px",
          borderRadius: 14,
          background: "rgba(255,255,255,0.03)",
          border: "1px solid rgba(244, 244, 244,0.28)",
          textAlign: "center",
        }}>
          <div style={{
            width: 44, height: 44, borderRadius: 12, margin: "0 auto 14px",
            background: "rgba(244, 244, 244,0.12)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <AlertTriangle size={20} color="#d4d4d4" />
          </div>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: "#fff", margin: "0 0 8px" }}>
            Something went wrong
          </h2>
          <p style={{ fontSize: 12, color: "#a2a2a2", margin: "0 0 18px", lineHeight: 1.55 }}>
            {this.state.error?.message || "An unexpected rendering error occurred."}
          </p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
            <button
              className="btn-accent-soft"
              onClick={() => this.setState({ hasError: false, error: null })}
            >
              <RotateCcw size={13} /> Try Again
            </button>
            <button
              className="btn-surface"
              onClick={() => window.location.reload()}
            >
              Reload App
            </button>
          </div>
        </div>
      </div>
    );
  }
}
