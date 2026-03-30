import React, { useEffect, useMemo, useState } from "react";

export default function CollagePreview({
  captures = [],
  onPrintSingle = () => { },
  onMakeCollage = () => { },
  onRetakeLast = () => { },
  onPlacementsChange = () => { },
  frameColor = "#ff6f61",
  setFrameColor = () => { },
}) {
  // PNG-only stickers; ensure these files exist under backend "stickers" directory
  const stickerList = ["bow.png", "sunglasses.png", "HBD.png"];

  // Geometry mirrored with backend
  const canvasW = 350;
  const outerMargin = 10;
  const framePad = 12;
  const panelH = 200;
  const gapBetween = 10;
  const footerH = 26;
  const canvasH = (outerMargin * 2) + (panelH * 3 + gapBetween * 2 + footerH) + (framePad * 2);

  const panelLeft = outerMargin + framePad;
  const panelRight = canvasW - (outerMargin + framePad);
  const panelW = panelRight - panelLeft;

  const panels = useMemo(() => {
    const startTop = outerMargin + framePad;
    return [0, 1, 2].map(i => {
      const top = startTop + i * (panelH + gapBetween);
      return { L: panelLeft, T: top, R: panelRight, B: top + panelH, W: panelW, H: panelH };
    });
  }, [panelLeft, panelRight, panelW]);

  // Stickers in collage-global coords
  const [placements, setPlacements] = useState([]);

  useEffect(() => {
    if (placements.length) return;
    const seed = [
      { cx: (outerMargin + 6) / canvasW, cy: (outerMargin + 6) / canvasH, w: 0.14, rotation: -25, name: stickerList[0] },
      { cx: (canvasW - outerMargin - 6) / canvasW, cy: (outerMargin + 6) / canvasH, w: 0.14, rotation: 20, name: stickerList[0] },
    ].map((p, i) => ({ id: "s" + i, zIndex: 1, ...p }));
    setPlacements(seed);
    onPlacementsChange(seed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [drag, setDrag] = useState(null);
  const startDrag = (e, id) => { e.preventDefault(); setDrag({ id, sx: e.clientX, sy: e.clientY }); };
  const onMove = (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    setPlacements(prev => {
      const next = prev.map(p => p.id === drag.id ? {
        ...p,
        cx: Math.min(1, Math.max(0, p.cx + dx / canvasW)),
        cy: Math.min(1, Math.max(0, p.cy + dy / canvasH)),
      } : p);
      onPlacementsChange(next);
      return next;
    });
    setDrag({ id: drag.id, sx: e.clientX, sy: e.clientY });
  };
  const endDrag = () => setDrag(null);

  const cycleSize = (w) => {
    const steps = [0.12, 0.16, 0.20, 0.24];
    const i = steps.findIndex(s => Math.abs(s - w) < 1e-3);
    return steps[(i + 1) % steps.length];
  };
  const clickSticker = (id) => {
    setPlacements(prev => {
      const next = prev.map(p => p.id === id ? { ...p, w: cycleSize(p.w) } : p);
      onPlacementsChange(next);
      return next;
    });
  };
  const addSticker = (name) => {
    const st = { id: "s" + Date.now(), name, cx: 0.5, cy: 0.5, w: 0.16, rotation: 0, zIndex: 1 };
    const next = [...placements, st];
    setPlacements(next);
    onPlacementsChange(next);
  };

  const frameColors = ["#ff6f61", "#9fb453", "#0072ff", "#ffcc00", "#2a7a5f"];
  const onErrorHide = (e) => (e.currentTarget.style.display = "none");

  return (
    <div
      style={{ minHeight: "100vh", padding: 24, background: "linear-gradient(135deg, #1b4429, #0d0d0d)" }}
      onMouseMove={onMove}
      onMouseUp={endDrag}
      onMouseLeave={endDrag}
    >
      <div style={{ maxWidth: 1100, margin: "0 auto", display: "flex", gap: 28, alignItems: "flex-start" }}>
        {/* Exact collage preview */}
        <div style={{ width: canvasW + 20, display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ background: "#fff", padding: 4, borderRadius: 6, boxSizing: "border-box" }}>
            <div style={{ width: canvasW, height: canvasH, position: "relative", margin: "0 auto" }}>
              {/* Solid frame fills entire canvas (no white outline) */}
              <div style={{ position: "absolute", inset: 0, background: frameColor }} />

              {/* Panels */}
              {panels.map((rect, i) => (
                <div key={"p-" + i} style={{
                  position: "absolute",
                  left: rect.L, top: rect.T, width: rect.W, height: rect.H,
                  background: "#0a0a0a", overflow: "hidden"
                }}>
                  {captures[i]?.url ? (
                    <img src={captures[i].url} alt={"panel-" + i}
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      onError={onErrorHide} />
                  ) : <div style={{ width: "100%", height: "100%", background: "#111" }} />}
                </div>
              ))}

              {/* Stickers in collage-global space */}
              {placements.map(p => {
                const leftPx = p.cx * canvasW, topPx = p.cy * canvasH, widthPx = p.w * canvasW;
                return (
                  <img key={p.id}
                    src={`/stickers/${p.name}`}
                    alt={p.name}
                    draggable={false}
                    onMouseDown={(e) => startDrag(e, p.id)}
                    onClick={() => clickSticker(p.id)}
                    style={{
                      position: "absolute",
                      left: leftPx, top: topPx, width: widthPx,
                      transform: `translate(-50%,-50%) rotate(${p.rotation}deg)`,
                      transformOrigin: "center",
                      cursor: "grab", userSelect: "none", pointerEvents: "auto"
                    }}
                    onError={onErrorHide} />
                );
              })}

              {/* Footer text */}
              <div style={{
                position: "absolute", left: 0, right: 0,
                top: (outerMargin + framePad) + 2 * (panelH + gapBetween) + panelH + 6,
                textAlign: "center", color: "#fff", fontSize: 16, fontWeight: 700, letterSpacing: 0.5
              }}>
                MAMBA
              </div>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <h3 style={{ margin: 0, color: "#333" }}>Customize your photo</h3>
            <div style={{ color: "#666", fontSize: 13 }}>Frame Color</div>
          </div>
          <div style={{ background: "#fff", borderRadius: 12, padding: 18, boxShadow: "0 8px 30px rgba(0,0,0,0.06)" }}>
            <div style={{ display: "flex", gap: 10, justifyContent: "center", marginBottom: 12 }}>
              {frameColors.map(c => (
                <button key={c} onClick={() => setFrameColor(c)} style={{
                  width: 32, height: 32, borderRadius: "50%",
                  border: frameColor === c ? "3px solid #000" : "1px solid #888",
                  background: c, cursor: "pointer"
                }} />
              ))}
            </div>

            <div style={{ textAlign: "center", marginTop: 10 }}>
              <span style={{ color: "#000", fontWeight: 700, letterSpacing: 0.6 }}>Add a sticker</span>
            </div>
            <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 12 }}>
              {stickerList.map(s => (
                <button key={s} onClick={() => addSticker(s)} style={{
                  width: 72, height: 72, padding: 6, borderRadius: 8, border: "1px solid #444",
                  background: "#111", cursor: "pointer"
                }} title={s}>
                  <img src={`/stickers/${s}`} alt={s} onError={onErrorHide}
                    style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }} />
                </button>
              ))}
            </div>

            <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 14 }}>
              <button onClick={onMakeCollage} style={{
                padding: "10px 18px", borderRadius: 999, background: "#2a7a5f",
                color: "#fff", border: "none", cursor: "pointer", fontWeight: 700
              }}>🖼 Make Collage & Print</button>
              <button onClick={onRetakeLast} style={{
                padding: "10px 18px", borderRadius: 12, background: "#444",
                color: "#fff", border: "none", cursor: "pointer", fontWeight: 600
              }}>⏪ Retake Last</button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
