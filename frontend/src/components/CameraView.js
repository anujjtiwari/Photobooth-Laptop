import React, { useState, useRef, useEffect } from "react";
import { API_BASE } from "../config";

export default function CameraView({ onCapture, shotsLeft = 3 }) {
  
  const TIMER_OPTIONS = [0, 3, 5, 10];
  const [timer, setTimer] = useState(3);
  const [counting, setCounting] = useState(false);
  const [remaining, setRemaining] = useState(0);
  const rafRef = useRef(null);
  const endRef = useRef(0);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const captureRemote = async () => {
    try {
      const res = await fetch(`/api/capture?ts=${Date.now()}`);
      const json = await res.json();
      if (json.status === "ok" && json.filename) {
        // const url = `/captures/${json.filename}?ts=${Date.now()}`;
        const url = `${API_BASE}/captures/${json.filename}?ts=${Date.now()}`;
        onCapture({ filename: json.filename, url });
      } else {
        throw new Error("capture error");
      }
    } catch (e) {
      console.error(e);
      alert("Camera capture failed. Check server.");
      setCounting(false);
      setRemaining(0);
    }
  };

  const startCountdown = () => {
    if (timer === 0) {
      captureRemote();
      return;
    }
    const start = performance.now();
    const duration = timer * 1000;
    endRef.current = start + duration;
    setCounting(true);

    const tick = (now) => {
      const msLeft = Math.max(0, endRef.current - now);
      const secLeft = msLeft / 1000;
      // const elapsed = duration - msLeft; 
      // const p = Math.min(1, Math.max(0, elapsed / duration));
      setRemaining(secLeft);

      if (msLeft <= 0) {
        setCounting(false);
        setRemaining(0);
        setTimeout(() => {
          captureRemote();
        }, 80);
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const cancel = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    setCounting(false);
    setRemaining(0);
  };

  return (
    <div
      style={{
        width: "100%",
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 20,
        background: "linear-gradient(135deg, #1b4429, #0d0d0d)",
        color: "#fff",
        position: "relative",
        padding: 20,
      }}
    >
      {/* Top Bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: "90%",
          maxWidth: 1100,
          fontWeight: 700,
          fontSize: 18,
        }}
      >
        <div>Khichik 📸</div>
        <div>
          Shots left: <strong>{shotsLeft}</strong>
        </div>
      </div>

      {/* Live Preview */}
      <div
        className="preview-frame"
        style={{
          width: "90%",
          maxWidth: 1100,
          borderRadius: 16,
          overflow: "hidden",
          boxShadow: "0 8px 20px rgba(0,0,0,0.6)",
          border: "2px solid rgba(255,255,255,0.1)",
        }}
      >
        <img
          src={`/api/preview`}
          alt="live preview"
          style={{ width: "100%", display: "block" }}
        />
      </div>

      {/* Timer options + buttons */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 16,
          marginTop: 16,
        }}
      >
        {/* Timer row */}
        <div
          className="filter-row"
          style={{ display: "flex", gap: 12, flexWrap: "wrap" }}
        >
          {TIMER_OPTIONS.map((t) => (
            <button
              key={t}
              onClick={() => setTimer(t)}
              disabled={counting}
              style={{
                padding: "10px 18px",
                borderRadius: 24,
                background:
                  timer === t
                    ? "linear-gradient(90deg,#ff9a9e,#fda085)"
                    : "rgba(255,255,255,0.1)",
                color: "#fff",
                fontWeight: 700,
                border: "none",
                cursor: counting ? "not-allowed" : "pointer",
                transition: "all 0.2s ease",
              }}
            >
              {t === 0 ? "Off" : `${t}s`}
            </button>
          ))}
        </div>

        {/* Capture + Live buttons */}
        <div style={{ display: "flex", gap: 16, marginTop: 8 }}>
          <button
            onClick={() => {
              if (counting) cancel();
              else setRemaining(0);
            }}
            style={{
              padding: "10px 18px",
              borderRadius: 18,
              background: "rgba(255,255,255,0.1)",
              color: "#fff",
              border: "none",
              cursor: "pointer",
              fontWeight: 600,
              transition: "all 0.2s ease",
            }}
          >
            {counting ? "Cancel" : "Live"}
          </button>
          <button
            onClick={() => {
              if (counting) cancel();
              else startCountdown();
            }}
            style={{
              padding: "14px 32px",
              borderRadius: 999,
              background: "linear-gradient(90deg,#43e97b,#38f9d7)",
              color: "#fff",
              fontWeight: 900,
              fontSize: 18,
              border: "none",
              cursor: "pointer",
              transition: "all 0.3s ease",
            }}
            onMouseEnter={(e) => (e.target.style.transform = "scale(1.05)")}
            onMouseLeave={(e) => (e.target.style.transform = "scale(1)")}
          >
            {counting ? "Cancel" : "Capture 📸"}
          </button>
        </div>
      </div>

      {/* Countdown Overlay */}
      {counting && (
        <div
          style={{
            position: "absolute",
            top: "45%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            color: "#fff",
            fontSize: 96,
            fontWeight: 900,
            textShadow: "0 6px 20px rgba(0,0,0,0.6)",
          }}
        >
          {Math.ceil(remaining)}
        </div>
      )}
    </div>
  );
}
