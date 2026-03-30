import React, { useEffect, useState } from "react";

export default function LoadingScreen({ message }) {
  const [pct, setPct] = useState(0);

  useEffect(() => {
    setPct(0);
    const id = setInterval(
      () => setPct((p) => Math.min(100, p + Math.random() * 18)),
      300
    );
    return () => clearInterval(id);
  }, [message]);

  return (
    <div
      className="fullscreen-center"
      style={{
        background: "linear-gradient(135deg, #1b4429, #0d0d0d)",
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        color: "#f5f5f5",
      }}
    >
      <div
        className="card"
        style={{
          padding: 32,
          textAlign: "center",
          width: 480,
          background: "#222",
          borderRadius: 20,
          boxShadow: "0 0 20px rgba(0,255,150,0.25)",
        }}
      >
        <img
          src="/printer.jpg"
          alt="printer"
          style={{
            width: 120,
            marginBottom: 20,
            filter: "drop-shadow(0 0 12px rgba(0,255,150,0.6))",
          }}
        />

        <h3 style={{ margin: "0 0 12px", color: "#00ffaa" }}>
          {message || "Processing..."}
        </h3>

        <div
          style={{
            width: "80%",
            margin: "16px auto",
            height: 14,
            background: "#333",
            borderRadius: 14,
            overflow: "hidden",
            boxShadow: "inset 0 0 10px rgba(0,0,0,0.6)",
          }}
        >
          <div
            style={{
              width: `${pct}%`,
              height: "100%",
              background:
                "linear-gradient(90deg, #00ffaa, #00c6ff, #0072ff)",
              transition: "width .25s linear",
              boxShadow: "0 0 12px rgba(0,255,150,0.7)",
            }}
          />
        </div>

        <div style={{ color: "rgba(255,255,255,0.6)", fontWeight: 600 }}>
          {Math.floor(pct)}%
        </div>
      </div>
    </div>
  );
}
