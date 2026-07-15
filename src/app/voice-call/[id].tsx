import { useState, useEffect } from "react";

const teal = "#0d7a75";
const bg = "#eaf1f8";

function useTimer(initial = 254) {
  const [seconds, setSeconds] = useState(initial);
  useEffect(() => {
    const id = setInterval(() => setSeconds(s => s + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const m = String(Math.floor(seconds / 60)).padStart(2, "0");
  const s = String(seconds % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function ActionBtn({ icon, label, active, onClick }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
      <button
        onClick={onClick}
        style={{
          width: 68, height: 68,
          borderRadius: 20,
          background: active ? teal : "#e8eef5",
          border: "none",
          cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center",
          boxShadow: active
            ? "0 4px 18px rgba(13,122,117,0.28)"
            : "0 2px 8px rgba(0,0,0,0.06)",
          transition: "all 0.18s"
        }}
      >
        {icon(active)}
      </button>
      <span style={{
        fontSize: 11, fontWeight: 700, letterSpacing: 1.1,
        color: active ? teal : "#8a9ab0",
        fontFamily: "inherit"
      }}>
        {label}
      </span>
    </div>
  );
}

export default function ActiveCall() {
  const timer = useTimer(254);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(true);
  const [recording, setRecording] = useState(false);

  return (
    <div style={{
      minHeight: "100vh",
      background: bg,
      fontFamily: "'Inter', 'Segoe UI', sans-serif",
      maxWidth: 420,
      margin: "0 auto",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      position: "relative",
      overflow: "hidden",
    }}>

      {/* Top Bar */}
      <div style={{
        width: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "28px 24px 0",
        boxSizing: "border-box"
      }}>
        {/* Chevron */}
        <button style={{ background: "none", border: "none", cursor: "pointer", padding: 4 }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1a2233" strokeWidth="2.5" strokeLinecap="round">
            <polyline points="6 9 12 15 18 9"/>
          </svg>
        </button>

        {/* VPN Badge */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
          <div style={{
            display: "flex", alignItems: "center", gap: 7,
            border: `1.5px solid ${teal}`,
            borderRadius: 50,
            padding: "6px 16px",
            background: "rgba(255,255,255,0.7)",
            backdropFilter: "blur(4px)"
          }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={teal} strokeWidth="2.2" strokeLinecap="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: teal, letterSpacing: 1 }}>VPN PROTECTED</span>
          </div>
          <span style={{ fontSize: 12.5, color: "#8a9ab0", fontWeight: 400 }}>End-to-End Encrypted</span>
        </div>

        {/* Info */}
        <button style={{ background: "none", border: "none", cursor: "pointer", padding: 4 }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1a2233" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="16" x2="12" y2="12"/>
            <line x1="12" y1="8" x2="12.01" y2="8"/>
          </svg>
        </button>
      </div>

      {/* Avatar glow */}
      <div style={{
        marginTop: 52,
        position: "relative",
        width: 230, height: 230,
        display: "flex", alignItems: "center", justifyContent: "center"
      }}>
        {/* Outer glow rings */}
        <div style={{
          position: "absolute", inset: -28,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(13,122,117,0.13) 0%, rgba(13,122,117,0.04) 60%, transparent 80%)",
        }}/>
        <div style={{
          position: "absolute", inset: -12,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(13,122,117,0.18) 0%, transparent 70%)",
        }}/>
        {/* White ring */}
        <div style={{
          position: "absolute", inset: 0,
          borderRadius: "50%",
          background: "#fff",
          boxShadow: "0 8px 40px rgba(13,122,117,0.18), 0 2px 12px rgba(0,0,0,0.08)"
        }}/>
        {/* Avatar image */}
        <img
          src="https://randomuser.me/api/portraits/women/44.jpg"
          alt="Sarah Chen"
          style={{
            width: 210, height: 210,
            borderRadius: "50%",
            objectFit: "cover",
            position: "relative",
            zIndex: 1
          }}
        />
        {/* Signal icon bottom-right */}
        <div style={{
          position: "absolute", bottom: 8, right: 8, zIndex: 2,
          width: 46, height: 46, borderRadius: "50%",
          background: "rgba(220,228,238,0.92)",
          display: "flex", alignItems: "center", justifyContent: "center",
          boxShadow: "0 2px 8px rgba(0,0,0,0.10)"
        }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="#1a2233">
            <path d="M1 21h4V9H1v12zm6 0h4V3H7v18zm6 0h4v-6h-4v6z"/>
          </svg>
        </div>
      </div>

      {/* Name & Quality */}
      <div style={{ marginTop: 32, textAlign: "center" }}>
        <h2 style={{
          fontSize: 30, fontWeight: 800, color: "#0d1b2a",
          margin: 0, letterSpacing: -0.5
        }}>
          Sarah Chen
        </h2>
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "center",
          gap: 10, marginTop: 12
        }}>
          <span style={{
            border: `1.5px solid ${teal}`,
            borderRadius: 4,
            padding: "2px 7px",
            fontSize: 11, fontWeight: 700, color: teal,
            letterSpacing: 0.5
          }}>HD</span>
          <span style={{ fontSize: 15, fontWeight: 600, color: teal }}>Excellent</span>
          <span style={{ color: "#8a9ab0", fontSize: 15 }}>•</span>
          <span style={{ fontSize: 20, fontWeight: 400, color: "#1a2233", letterSpacing: 1, fontVariantNumeric: "tabular-nums" }}>
            {timer}
          </span>
        </div>
      </div>

      {/* Spacer */}
      <div style={{ flex: 1 }} />

      {/* Action Buttons */}
      <div style={{
        width: "100%",
        padding: "0 28px",
        boxSizing: "border-box",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
        marginBottom: 32
      }}>
        <ActionBtn
          label="MUTE"
          active={muted}
          onClick={() => setMuted(m => !m)}
          icon={(active) => (
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none"
              stroke={active ? "#fff" : "#8a9ab0"} strokeWidth="2" strokeLinecap="round">
              <line x1="1" y1="1" x2="23" y2="23"/>
              <path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"/>
              <path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23"/>
              <line x1="12" y1="19" x2="12" y2="23"/>
              <line x1="8" y1="23" x2="16" y2="23"/>
            </svg>
          )}
        />
        <ActionBtn
          label="SPEAKER"
          active={speaker}
          onClick={() => setSpeaker(s => !s)}
          icon={(active) => (
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none"
              stroke={active ? "#fff" : "#8a9ab0"} strokeWidth="2" strokeLinecap="round">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
            </svg>
          )}
        />
        <ActionBtn
          label="RECORD"
          active={recording}
          onClick={() => setRecording(r => !r)}
          icon={(active) => (
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none"
              stroke={active ? "#fff" : "#8a9ab0"} strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="12" r="7"/>
              <circle cx="12" cy="12" r="3" fill={active ? "#fff" : "#8a9ab0"}/>
            </svg>
          )}
        />
        <ActionBtn
          label="ADD"
          active={false}
          onClick={() => {}}
          icon={() => (
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none"
              stroke="#8a9ab0" strokeWidth="2" strokeLinecap="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
              <line x1="19" y1="8" x2="19" y2="14"/>
              <line x1="22" y1="11" x2="16" y2="11"/>
            </svg>
          )}
        />
      </div>

      {/* End Call */}
      <div style={{ marginBottom: 52, position: "relative" }}>
        {/* Glow behind button */}
        <div style={{
          position: "absolute", inset: -18,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(229,57,53,0.18) 0%, transparent 70%)",
          pointerEvents: "none"
        }}/>
        <button style={{
          width: 70, height: 70,
          borderRadius: "50%",
          background: "#e53935",
          border: "none",
          cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center",
          boxShadow: "0 6px 28px rgba(229,57,53,0.38)",
          position: "relative",
          transition: "transform 0.12s"
        }}
          onMouseDown={e => e.currentTarget.style.transform = "scale(0.94)"}
          onMouseUp={e => e.currentTarget.style.transform = "scale(1)"}
        >
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round">
            <path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45c.98.37 2 .59 3.08.66A2 2 0 0 1 22 17v3a2 2 0 0 1-2.18 2C9.66 21.24 2.76 14.33 2 5.18A2 2 0 0 1 4 3h3a2 2 0 0 1 2 1.72c.07 1.08.29 2.1.66 3.08a2 2 0 0 1-.45 2.11L8.82 11.1"/>
            <line x1="1" y1="1" x2="23" y2="23"/>
          </svg>
        </button>
      </div>
    </div>
  );
}