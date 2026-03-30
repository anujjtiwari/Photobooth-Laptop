import React, { useState } from "react";
import { Routes, Route, useNavigate } from "react-router-dom";
import CameraView from "./components/CameraView";
import FilterSelection from "./components/FilterSelection";
import CollagePreview from "./components/CollagePreview";
import LoadingScreen from "./components/LoadingScreen";

const MAX_SHOTS = 3;

export default function PhotoboothApp() {
  const [captures, setCaptures] = useState([]); // { filename, url }
  const [current, setCurrent] = useState(null);
  const [selectedFilter, setSelectedFilter] = useState("none");
  const [loadingMsg, setLoadingMsg] = useState("");
  const [placements, setPlacements] = useState([]); // collage-global stickers
  const [frameColor, setFrameColor] = useState("#ff6f61"); // example pink
  const navigate = useNavigate();

  // const handleCaptureDone = (capture) => {
  //   setCurrent(capture);
  //   setSelectedFilter("none");
  //   navigate("filter");
  // };
  const handleCaptureDone = (capture) => {
  setSelectedFilter("none");
  setCurrent(capture);
  setTimeout(() => {
    navigate("filter");
  }, 10);
};

  const addSaved = (filename) => {
    const url = `/captures/${filename}?ts=${Date.now()}`;
    const newArr = [...captures, { filename, url }];
    setCaptures(newArr);
    setCurrent(null);
    if (newArr.length >= MAX_SHOTS) {
      navigate("collage");
    } else {
      navigate("/photobooth");
    }
  };

  const makeCollageAndPrint = async () => {
    setLoadingMsg("Creating collage...");
    navigate("loading");
    try {
      const res = await fetch("/api/collage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filenames: captures.map(c => c.filename),
          frameColor,
          placements,
          watermark: "photobooth",
        }),
      });
      const json = await res.json();
      if (json.status === "ok" && json.filename) {
        setLoadingMsg("Collage created — printing...");
        const pres = await fetch("/api/print", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ filename: json.filename }),
        });
        const pjson = await pres.json();
        setLoadingMsg(pjson.status === "ok" ? "Printing collage ✅" : `Print failed: ${pjson.message || "error"}`);
      } else {
        setLoadingMsg(`Collage creation failed${json.message ? ": " + json.message : ""}`);
      }
    } catch {
      setLoadingMsg("Collage/print error");
    }
    setTimeout(() => {
      setCaptures([]);
      window.location.href = "/";
    }, 4500);
  };

  const printSingle = async (filename) => {
    setLoadingMsg("Sending to printer...");
    navigate("loading");
    try {
      const res = await fetch("/api/print", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename }),
      });
      const json = await res.json();
      setLoadingMsg(json.status === "ok" ? "Printing started ✅" : `Print failed: ${json.message || "error"}`);
    } catch {
      setLoadingMsg("Print request failed");
    }
    setTimeout(() => {
      setCaptures([]);
      window.location.href = "/";
    }, 3500);
  };

  const retakeLast = () => {
    setCaptures((prev) => prev.slice(0, -1));
    navigate("/photobooth");
  };

  return (
    <Routes>
      <Route
        path="/"
        element={<CameraView onCapture={handleCaptureDone} shotsLeft={MAX_SHOTS - captures.length} />}
      />
      <Route
        path="filter"
        element={
          <FilterSelection
            capture={current}
            selectedFilter={selectedFilter}
            setSelectedFilter={setSelectedFilter}
            onSave={addSaved}
            onPrintSingle={printSingle}
            onRetake={() => navigate("/photobooth")}
            shotsLeft={MAX_SHOTS - captures.length}
          />
        }
      />
      <Route
        path="collage"
        element={
          <CollagePreview
            captures={captures}
            frameColor={frameColor}
            setFrameColor={setFrameColor}
            onPlacementsChange={setPlacements}
            onMakeCollage={makeCollageAndPrint}
            onPrintSingle={printSingle}
            onRetakeLast={retakeLast}
          />
        }
      />
      <Route path="loading" element={<LoadingScreen message={loadingMsg} />} />
    </Routes>
  );
}
