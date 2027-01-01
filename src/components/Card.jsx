/**
 * Card — standard dark-glass panel used throughout the app.
 *
 * Props:
 *   children   {ReactNode}
 *   style      {object}    optional additional inline styles
 *   className  {string}    optional class name
 */
export function Card({ children, style = {}, className = "" }) {
  return (
    <div
      className={`card ${className}`.trim()}
      style={{
        background:   "rgba(255,255,255,0.028)",
        border:       "1px solid rgba(255,255,255,0.06)",
        borderRadius: 14,
        padding:      24,
        ...style,
      }}
    >
      {children}
    </div>
  );
}
