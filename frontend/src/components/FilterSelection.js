import React, { useState } from "react";

/* Developer: add new filters here */
const FILTERS = [
  { name: "None", style: "none" },
  { name: "Grayscale", style: "grayscale(100%)" },
  { name: "Sepia", style: "sepia(100%)" },
  { name: "Invert", style: "invert(100%)" },
  { name: "Bright", style: "brightness(130%)" },
];

export default function FilterSelection({
  capture,
  selectedFilter = "none",
  setSelectedFilter = () => { },
  onSave,
  onPrintSingle,
  onRetake,
  shotsLeft = 3,
}) {
  const [busy, setBusy] = useState(false);

  const getFilteredDataUrl = () => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        const MAX_W = 1200;
        let w = img.naturalWidth;
        let h = img.naturalHeight;
        let drawW = w > MAX_W ? MAX_W : w;
        let drawH = (drawW * h) / w;
        const canvas = document.createElement("canvas");
        canvas.width = drawW;
        canvas.height = drawH;
        const ctx = canvas.getContext("2d");
        try {
          ctx.filter = selectedFilter || "none";
        } catch (e) {
          ctx.filter = "none";
        }
        ctx.drawImage(img, 0, 0, drawW, drawH);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.95);
        resolve(dataUrl);
      };
      img.onerror = reject;
      img.src = capture?.url + (capture?.url.includes("?") ? "&" : "?") + "_=" + Date.now();
    });
  };

  const upload = async (dataUrl) => {
    setBusy(true);
    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: dataUrl }),
      });
      const json = await res.json();
      setBusy(false);
      if (json.status === "ok" && json.filename) return json.filename;
      throw new Error(json.message || "upload failed");
    } catch (e) {
      setBusy(false);
      console.error(e);
      alert("Upload failed");
      throw e;
    }
  };

  const handleUse = async () => {
    try {
      setBusy(true);
      const d = await getFilteredDataUrl();
      const filename = await upload(d);
      onSave(filename);
      setBusy(false);
    } catch (e) {
      setBusy(false);
    }
  };

  const handlePrintNow = async () => {
    try {
      setBusy(true);
      const d = await getFilteredDataUrl();
      const filename = await upload(d);
      await onPrintSingle(filename);
      setBusy(false);
    } catch (e) {
      setBusy(false);
    }
  };

  return (
    <div
      className="fullscreen-center"
      style={{
        gap: 16,
        background: "linear-gradient(135deg, #1b4429, #0d0d0d)",
        minHeight: "100vh",
        padding: 20,
        color: "#f5f5f5",
      }}
    >
      <div
        className="card"
        style={{
          width: "95%",
          maxWidth: 1100,
          background: "#222",
          padding: 20,
          borderRadius: 20,
          boxShadow: "0 0 20px rgba(0,255,150,0.3)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 18,
        }}
      >
        <div
          style={{
            width: "100%",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: 18,
            fontWeight: 700,
            color: "#00ffaa",
          }}
        >
          <div>🎨 Apply Filter</div>
          <div>
            Shots left: <strong style={{ color: "#ff6363" }}>{shotsLeft}</strong>
          </div>
        </div>

        <div
          style={{
            width: "100%",
            display: "flex",
            justifyContent: "center",
          }}
        >
          <img
            src={capture?.url}
            alt="preview"
            style={{
              width: "70%",
              maxHeight: "56vh",
              objectFit: "cover",
              borderRadius: 16,
              border: "3px solid #00ffaa",
              filter: selectedFilter,
              boxShadow: "0 0 15px rgba(0,255,150,0.5)",
            }}
          />
        </div>

        <div
          className="filter-row"
          style={{
            display: "flex",
            gap: 16,
            overflowX: "auto",
            padding: "10px 0",
            scrollbarWidth: "none",
          }}
        >
          {FILTERS.map((f) => (
            <div key={f.name} style={{ textAlign: "center", color: "#ccc" }}>
              <img
                src={capture?.url}
                alt={f.name}
                className="filter-thumb"
                style={{
                  filter: f.style,
                  border:
                    selectedFilter === f.style
                      ? "3px solid #00ffaa"
                      : "2px solid transparent",
                  cursor: "pointer",
                  borderRadius: 12,
                  width: 80,
                  height: 60,
                  objectFit: "cover",
                  boxShadow:
                    selectedFilter === f.style
                      ? "0 0 10px #00ffaa"
                      : "0 0 5px rgba(255,255,255,0.2)",
                }}
                onClick={() => setSelectedFilter(f.style)}
              />
              <div style={{ marginTop: 6, fontSize: 13 }}>{f.name}</div>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", gap: 14, marginTop: 10 }}>
          <button
            onClick={onRetake}
            disabled={busy}
            style={{
              padding: "12px 20px",
              borderRadius: 12,
              background: "#444",
              color: "#eee",
              fontWeight: 600,
              border: "none",
              cursor: "pointer",
            }}
          >
            ⏪ Retake
          </button>
          <button
            onClick={handleUse}
            disabled={busy}
            style={{
              padding: "12px 20px",
              borderRadius: 12,
              background: "linear-gradient(135deg, #1b4429, #0d0d0d)",
              color: "#fff",
              fontWeight: 700,
              border: "none",
              cursor: "pointer",
            }}
          >
            ✅ Use Photo
          </button>
          <button
            onClick={handlePrintNow}
            disabled={busy}
            style={{
              padding: "12px 20px",
              borderRadius: 12,
              background: "linear-gradient(90deg,#00c6ff,#0072ff)",
              color: "#fff",
              fontWeight: 700,
              border: "none",
              cursor: "pointer",
            }}
          >
            🖨 Print Now
          </button>
        </div>
      </div>
    </div>
  );
}