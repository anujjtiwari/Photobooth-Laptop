import React from "react";
import { Routes, Route } from "react-router-dom";
import SplashScreen from "./SplashScreen";
import PaymentPage from "./PaymentPage";
import PhotoboothApp from "./App";
import LoadingScreen from "./components/LoadingScreen";

export default function AppRoutes() {
    return (
        <Routes>
            <Route path="/" element={<SplashScreen />} />
            <Route path="/payment" element={<PaymentPage />} />
            <Route path="/photobooth/*" element={<PhotoboothApp />} />
            <Route path="/loading" element={<LoadingScreen message="Processing..." />} />
        </Routes>
    );
}
