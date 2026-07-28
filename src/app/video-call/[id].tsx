import { useState, useEffect } from "react";

function useTimer(initial = 767) {
  const [seconds, setSeconds] = useState(initial);
  useEffect(() => {
    const id = setInterval(() => setSeconds(s => s + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const m = String(Math.floor(seconds / 60)).padStart(2, "0");
  const s = String(seconds % 60).padStart(2, "0");
  return `${m}:${s}`;
}

// ── icons ──────────────────────────────────────────────────────────────────
const IconVideo = ({ off }: { off?: boolean }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none"
    stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {off ? (
      <>
        <line x1="1" y1="1" x2="23" y2="23" />
        <path d="M15 10l4.55-2.55A1 1 0 0 1 21 8.37V15.6a1 1 0 0 1-1.45.89L15 14" />
        <rect x="1" y="6" width="14" height="12" rx="2" ry="2" />
      </>
    ) : (
      <>
        <rect x="1" y="6" width="14" height="12" rx="2" ry="2" />
        <polygon points="23 7 16 12 23 17 23 7" />
      </>
    )}
  </svg>
);

const IconMic = ({ off }: { off?: boolean }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none"
    stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {off ? (
      <>
        <line x1="1" y1="1" x2="23" y2="23" />
        <path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6" />
        <path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23" />
        <line x1="12" y1="19" x2="12" y2="23" /><line x1="8" y1="23" x2="16" y2="23" />
      </>
    ) : (
      <>
        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
        <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
        <line x1="12" y1="19" x2="12" y2="23" /><line x1="8" y1="23" x2="16" y2="23" />
      </>
    )}
  </svg>
);

const IconSpeaker = ({ off }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none"
    stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    {off
      ? <line x1="23" y1="9" x2="17" y2="15" />
      : <path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14" />}
  </svg>
);

const IconPhone = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none"
    stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45c.98.37 2 .59 3.08.66A2 2 0 0 1 22 17v3a2 2 0 0 1-2.18 2C9.66 21.24 2.76 14.33 2 5.18A2 2 0 0 1 4 3h3a2 2 0 0 1 2 1.72c.07 1.08.29 2.1.66 3.08a2 2 0 0 1-.45 2.11L8.82 11.1" />
    <line x1="1" y1="1" x2="23" y2="23" />
  </svg>
);

const IconDots = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="#fff">
    <circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" />
  </svg>
);

const IconShare = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
    stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="3" width="20" height="14" rx="2" />
    <path d="M8 21h8M12 17v4" />
    <polyline points="15 8 12 5 9 8" /><line x1="12" y1="5" x2="12" y2="13" />
  </svg>
);

const IconFlip = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
    stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 4v6h6" /><path d="M23 20v-6h-6" />
    <path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4-4.64 4.36A9 9 0 0 1 3.51 15" />
  </svg>
);

// ── pip mock – a tiny "zoom-like" card ────────────────────────────────────
function PipCard({ visible, onClose }) {
  if (!visible) return null;
  return (
    <div style={{
      position: "absolute", top: 36, right: 12,
      width: 180, borderRadius: 14,
      background: "#fff",
      boxShadow: "0 8px 32px rgba(0,0,0,0.32)",
      overflow: "hidden", zIndex: 20,
      fontFamily: "'Inter','Segoe UI',sans-serif"
    }}>
      {/* title bar */}
      <div style={{
        padding: "6px 10px", display: "flex", justifyContent: "space-between",
        alignItems: "center", borderBottom: "1px solid #eee"
      }}>
        <span style={{ fontSize: 11, fontWeight: 600, color: "#222" }}>Sarah J.</span>
        <button onClick={onClose} style={{
          background: "none", border: "none", cursor: "pointer",
          fontSize: 14, color: "#999", lineHeight: 1, padding: 0
        }}>✕</button>
      </div>
      {/* fake video */}
      <div style={{ position: "relative" }}>
        <img
          src="https://randomuser.me/api/portraits/women/65.jpg"
          alt="pip"
          style={{ width: "100%", height: 120, objectFit: "cover", display: "block" }}
        />
        {/* tiny controls */}
        <div style={{
          display: "flex", justifyContent: "space-around", alignItems: "center",
          padding: "8px 4px", background: "#fff"
        }}>
          {["🎙️","🖥️","👥","💬","•••"].map((ic, i) => (
            <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
              <div style={{
                width: 28, height: 28, borderRadius: "50%",
                background: i === 3 ? "#1877f2" : i === 4 ? "#e53935" : "#f0f0f0",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 12
              }}>{ic}</div>
            </div>
          ))}
        </div>
        <div style={{
          textAlign: "center", fontSize: 10, color: "#e53935",
          fontWeight: 700, paddingBottom: 6
        }}>End Call</div>
        {/* green dot */}
        <div style={{
          position: "absolute", top: 6, left: 6, width: 8, height: 8,
          borderRadius: "50%", background: "#4caf50"
        }} />
      </div>
    </div>
  );
}

// ── toast ─────────────────────────────────────────────────────────────────
function Toast({ msg }) {
  if (!msg) return null;
  return (
    <div style={{
      position: "absolute", bottom: 170, left: "50%",
      transform: "translateX(-50%)",
      background: "rgba(0,0,0,0.7)", color: "#fff",
      padding: "8px 20px", borderRadius: 20,
      fontSize: 13, fontWeight: 500, whiteSpace: "nowrap",
      zIndex: 30, pointerEvents: "none"
    }}>{msg}</div>
  );
}

// ── main ──────────────────────────────────────────────────────────────────
export default function VideoCall() {
  const timer = useTimer(767);

  const [videoOff, setVideoOff] = useState(false);
  const [micOff, setMicOff]   = useState(false);
  const [speakerOff, setSpeaker] = useState(false);
  const [pipOpen, setPip]     = useState(true);
  const [sharing, setSharing] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [toast, setToast]     = useState("");
  const [ended, setEnded]     = useState(false);

  // auto-clear toast
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), 2000);
    return () => clearTimeout(id);
  }, [toast]);

  const showToast = (msg) => setToast(msg);

  const handleVideo   = () => { setVideoOff(v => !v); showToast(videoOff ? "Camera on" : "Camera off"); };
  const handleMic     = () => { setMicOff(m => !m);   showToast(micOff   ? "Mic on"    : "Mic muted");  };
  const handleSpeaker = () => { setSpeaker(s => !s);  showToast(speakerOff ? "Speaker on" : "Speaker off"); };
  const handleShare   = () => { setSharing(s => !s);  showToast(sharing ? "Stopped sharing" : "Screen sharing started"); };
  const handleFlip    = () => { setFlipped(f => !f);  showToast("Camera flipped"); };
  const handleMore    = () => showToast("More options");
  const handleEnd     = () => { setEnded(true); };

  // ── ended overlay ──
  if (ended) return (
    <div style={{
      minHeight: "100vh", maxWidth: 420, margin: "0 auto",
      background: "#111", display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      fontFamily: "'Inter','Segoe UI',sans-serif", color: "#fff", gap: 16
    }}>
      <div style={{ fontSize: 52 }}>📵</div>
      <div style={{ fontSize: 22, fontWeight: 700 }}>Call Ended</div>
      <div style={{ fontSize: 14, color: "#aaa" }}>Duration: {timer}</div>
      <button
        onClick={() => setEnded(false)}
        style={{
          marginTop: 20, padding: "12px 32px", borderRadius: 30,
          background: "#0d7a75", border: "none", color: "#fff",
          fontSize: 15, fontWeight: 600, cursor: "pointer"
        }}>
        Back
      </button>
    </div>
  );

  // ── main video bg ──
  const bgImage = flipped
    ? "https://randomuser.me/api/portraits/women/65.jpg"
    : "https://randomuser.me/api/portraits/women/44.jpg";

  return (
    <div style={{
      minHeight: "100vh", maxWidth: 420, margin: "0 auto",
      position: "relative", overflow: "hidden",
      fontFamily: "'Inter','Segoe UI',sans-serif",
      background: "#111"
    }}>
      {/* ── full-screen "video" background ── */}
      {videoOff ? (
        <div style={{
          position: "absolute", inset: 0,
          background: "#1a1a2e",
          display: "flex", alignItems: "center", justifyContent: "center"
        }}>
          <div style={{
            width: 90, height: 90, borderRadius: "50%",
            background: "#333",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 36
          }}>👤</div>
        </div>
      ) : (
        <img
          src={bgImage}
          alt="video"
          style={{
            position: "absolute", inset: 0,
            width: "100%", height: "100%",
            objectFit: "cover",
            filter: sharing ? "brightness(0.6)" : "brightness(0.85)"
          }}
        />
      )}

      {/* dark gradient at bottom */}
      <div style={{
        position: "absolute", bottom: 0, left: 0, right: 0, height: "55%",
        background: "linear-gradient(to top, rgba(0,0,0,0.72) 0%, transparent 100%)",
        pointerEvents: "none"
      }} />

      {/* sharing banner */}
      {sharing && (
        <div style={{
          position: "absolute", top: 0, left: 0, right: 0,
          background: "rgba(13,122,117,0.92)", color: "#fff",
          textAlign: "center", padding: "10px",
          fontSize: 13, fontWeight: 600, zIndex: 25
        }}>
          🖥️ You are sharing your screen
        </div>
      )}

      {/* ── PiP card ── */}
      <PipCard visible={pipOpen} onClose={() => setPip(false)} />

      {/* ── VPN badge ── */}
      <div style={{
        position: "absolute", top: sharing ? 50 : 18, left: 16, zIndex: 10,
        display: "flex", flexDirection: "column", gap: 6
      }}>
        <div style={{
          display: "flex", alignItems: "center", gap: 8,
          background: "rgba(30,30,30,0.62)",
          backdropFilter: "blur(8px)",
          borderRadius: 30, padding: "7px 16px"
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
            stroke="#00e5cc" strokeWidth="2.2" strokeLinecap="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          </svg>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#fff", letterSpacing: 0.8 }}>VPN PROTECTED</div>
            <div style={{ fontSize: 9.5, color: "#00e5cc", fontWeight: 600, letterSpacing: 0.5 }}>END-TO-END ENCRYPTED</div>
          </div>
        </div>
      </div>

      {/* ── timer + quality ── */}
      <div style={{
        position: "absolute", top: sharing ? 100 : 68, left: 16, zIndex: 10
      }}>
        <div style={{
          fontSize: 30, fontWeight: 700, color: "#fff",
          letterSpacing: 1, fontVariantNumeric: "tabular-nums",
          textShadow: "0 2px 8px rgba(0,0,0,0.5)"
        }}>{timer}</div>
        <div style={{
          display: "flex", alignItems: "center", gap: 6, marginTop: 2,
          background: "rgba(0,0,0,0.35)", borderRadius: 20, padding: "4px 10px",
          width: "fit-content"
        }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="#4caf50">
            <rect x="1" y="14" width="4" height="8"/><rect x="7" y="9" width="4" height="13"/>
            <rect x="13" y="4" width="4" height="18"/><rect x="19" y="1" width="4" height="21"/>
          </svg>
          <span style={{ fontSize: 12, color: "#fff", fontWeight: 600 }}>Excellent</span>
          <span style={{ color: "rgba(255,255,255,0.5)", fontSize: 12 }}>•</span>
          <span style={{ fontSize: 12, color: "#fff", fontWeight: 600 }}>HD</span>
        </div>
      </div>

      {/* ── caller info ── */}
      <div style={{
        position: "absolute", bottom: 200, left: 20, zIndex: 10
      }}>
        <div style={{ fontSize: 28, fontWeight: 800, color: "#fff",
          textShadow: "0 2px 12px rgba(0,0,0,0.5)", marginBottom: 4 }}>
          Sarah Chen
        </div>
        <div style={{ fontSize: 14, color: "rgba(255,255,255,0.75)", fontWeight: 400 }}>
          Direct Call • Tokyo Office
        </div>
      </div>

      {/* ── control bar ── */}
      <div style={{
        position: "absolute", bottom: 88, left: 16, right: 16, zIndex: 10,
        background: "rgba(40,40,40,0.72)",
        backdropFilter: "blur(14px)",
        borderRadius: 50,
        padding: "10px 14px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between"
      }}>
        {/* Video */}
        <CtrlBtn active={videoOff} onClick={handleVideo}>
          <IconVideo off={videoOff} />
        </CtrlBtn>

        {/* Mic */}
        <CtrlBtn active={micOff} onClick={handleMic}>
          <IconMic off={micOff} />
        </CtrlBtn>

        {/* End call – big red pill */}
        <button onClick={handleEnd} style={{
          width: 70, height: 52, borderRadius: 30,
          background: "#e53935",
          border: "none", cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center",
          boxShadow: "0 4px 20px rgba(229,57,53,0.5)",
          transition: "transform 0.12s"
        }}
          onMouseDown={e => e.currentTarget.style.transform = "scale(0.93)"}
          onMouseUp={e => e.currentTarget.style.transform = "scale(1)"}
        >
          <IconPhone />
        </button>

        {/* Speaker */}
        <CtrlBtn active={speakerOff} onClick={handleSpeaker}>
          <IconSpeaker off={speakerOff} />
        </CtrlBtn>

        {/* More */}
        <CtrlBtn onClick={handleMore}>
          <IconDots />
        </CtrlBtn>
      </div>

      {/* ── bottom row ── */}
      <div style={{
        position: "absolute", bottom: 24, left: 16, right: 16, zIndex: 10,
        display: "flex", gap: 12
      }}>
        <BottomBtn onClick={handleShare} active={sharing}>
          <IconShare />
          <span>{sharing ? "Stop Share" : "Share Screen"}</span>
        </BottomBtn>
        <BottomBtn onClick={handleFlip}>
          <IconFlip />
          <span>Flip</span>
        </BottomBtn>
      </div>

      {/* ── toast ── */}
      <Toast msg={toast} />

      {/* pip reopen hint */}
      {!pipOpen && (
        <button onClick={() => setPip(true)} style={{
          position: "absolute", top: 18, right: 14, zIndex: 15,
          background: "rgba(40,40,40,0.7)", border: "none", borderRadius: 20,
          color: "#fff", fontSize: 12, padding: "6px 14px", cursor: "pointer"
        }}>
          Show PiP
        </button>
      )}
    </div>
  );
}

// ── small helpers ──────────────────────────────────────────────────────────
function CtrlBtn({ children, onClick, active }) {
  return (
    <button onClick={onClick} style={{
      width: 48, height: 48, borderRadius: "50%",
      background: active ? "rgba(255,255,255,0.28)" : "rgba(255,255,255,0.12)",
      border: "none", cursor: "pointer",
      display: "flex", alignItems: "center", justifyContent: "center",
      transition: "background 0.15s, transform 0.1s",
      outline: "none"
    }}
      onMouseDown={e => e.currentTarget.style.transform = "scale(0.9)"}
      onMouseUp={e => e.currentTarget.style.transform = "scale(1)"}
    >
      {children}
    </button>
  );
}

function BottomBtn({ children, onClick, active }) {
  const [items] = useState(children);
  return (
    <button onClick={onClick} style={{
      flex: 1, padding: "11px 0",
      borderRadius: 30,
      background: active ? "rgba(13,122,117,0.7)" : "rgba(40,40,40,0.68)",
      backdropFilter: "blur(10px)",
      border: "none", cursor: "pointer",
      display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
      color: "#fff", fontSize: 14, fontWeight: 600,
      fontFamily: "'Inter','Segoe UI',sans-serif",
      transition: "background 0.15s"
    }}>
      {children}
    </button>
  );
}