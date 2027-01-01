/**
 * Notification — floating toast that appears top-right.
 *
 * Props:
 *   notification  {object|null}  { msg: string, type: "success"|"info"|"error" }
 */
export function Notification({ notification }) {
  if (!notification) return null;

  const colors = {
    success: { bg: "#141414", border: "#ffffff" },
    info:    { bg: "#111111", border: "#525252" },
    error:   { bg: "var(--red-deep)", border: "var(--red-core)" },
  };
  const c = colors[notification.type] || colors.info;

  return (
    <div
      style={{
        position:   "fixed",
        top:        20,
        right:      20,
        zIndex:     9999,
        background: c.bg,
        border:     `1px solid ${c.border}`,
        color:      "#fff",
        padding:    "10px 18px",
        borderRadius: 8,
        fontSize:   13,
        boxShadow:  "0 4px 20px rgba(0,0,0,0.5)",
        animation:  "slideIn 0.3s ease",
        fontFamily: "inherit",
      }}
    >
      {notification.msg}
    </div>
  );
}
