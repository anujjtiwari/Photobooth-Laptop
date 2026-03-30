import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";

export default function SplashScreen() {
    const navigate = useNavigate();

    useEffect(() => {
        const t = setTimeout(() => navigate("/payment"), 2600);
        return () => clearTimeout(t);
    }, [navigate]);

    return (
        <div
            className="fullscreen-center"
            style={{
                background: "linear-gradient(135deg, #1b4429, #0d0d0d)",
                height: "100vh",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                fontFamily: "Inter, sans-serif",
                color: "#f5f5f5",
            }}
        >
            <div
                className="splash-card"
                style={{
                    padding: "48px 36px",
                    borderRadius: 20,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 18,
                    maxWidth: 720,
                    background: "rgba(20,20,20,0.6)",
                    backdropFilter: "blur(8px)",
                    border: "1px solid rgba(0,255,150,0.2)",
                    boxShadow: "0 0 25px rgba(0,255,150,0.25)",
                }}
            >
                {/* Main Logo */}
                <img
                    src="/logo2.png"
                    alt="Mamba Logo"
                    style={{
                        width: 280,
                        marginBottom: 0,
                        borderRadius: 16,
                        boxShadow: "0 0 20px rgba(0,255,150,0.3)",
                    }}
                />
                {/* Optional loading pulse */}
                <div
                    style={{
                        marginTop: 16,
                        width: 12,
                        height: 12,
                        borderRadius: "50%",
                        background: "#00ffaa",
                        boxShadow: "0 0 12px #00ffaa",
                        animation: "pulse 1.2s infinite ease-in-out",
                    }}
                />
            </div>

            {/* Inline keyframes for pulse */}
            <style>
                {`
          @keyframes pulse {
            0%, 100% { transform: scale(0.9); opacity: 0.6; }
            50% { transform: scale(1.2); opacity: 1; }
          }
        `}
            </style>
        </div>
    );
}
