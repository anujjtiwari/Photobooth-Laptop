import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function PaymentPage() {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    document.body.appendChild(s);
    return () => document.body.removeChild(s);
  }, []);

  const startPayment = async () => {
    setLoading(true);
    try {
      // const res = await fetch("/api/create-order");
      const res = await fetch("/api/create-order");
      if (!res.ok) throw new Error("create-order failed");
      const order = await res.json();
      const options = {
        key: "rzp_test_R8Pjr1V054idbz",
        amount: order.amount,
        currency: order.currency,
        order_id: order.id,
        name: "MAMBA",
        description: " ",
        handler: async (resp) => {
          const verify = await fetch("/api/verify-payment", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(resp),
          });
          const vjson = await verify.json();
          if (vjson.status === "ok") navigate("/photobooth");
          else alert("Payment verification failed");
        },
        theme: { color: "#1b4429" },
      };
      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (e) {
      console.error(e);
      alert("Payment start failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        background: "linear-gradient(135deg, #1b4429, #0d0d0d)",
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <div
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
        <button
          onClick={startPayment}
          disabled={loading}
          style={{
            padding: "18px 40px",
            borderRadius: 999,
            background: "linear-gradient(90deg,#1b4429,#0d0d0d)",
            color: "#fff",
            fontWeight: 800,
            fontSize: 20,
            cursor: "pointer",
            border: "none",
            transition: "all 0.3s ease",
            boxShadow:
              "0 0 12px rgba(27,68,41,0.9), 0 0 24px rgba(27,68,41,0.7)",
          }}
          onMouseEnter={(e) => {
            e.target.style.transform = "scale(1.05)";
            e.target.style.boxShadow =
              "0 0 20px rgba(27,68,41,1), 0 0 40px rgba(27,68,41,0.9)";
          }}
          onMouseLeave={(e) => {
            e.target.style.transform = "scale(1)";
            e.target.style.boxShadow =
              "0 0 12px rgba(27,68,41,0.9), 0 0 24px rgba(27,68,41,0.7)";
          }}
        >
          {loading ? "Preparing..." : "Tap to Start 👍"}
        </button>
      </div>
    </div>
  );
}
