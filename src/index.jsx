import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles/global.css";
import "./styles/breathing.css";
import { initScrollReveal } from "./utils/scrollReveal";
import { initMagicCardGlow } from "./utils/magicCardGlow";
import { initClickWaves } from "./utils/clickWaves";

try {
  const savedTheme = localStorage.getItem("devtrack_theme");
  document.documentElement.dataset.theme = savedTheme === "light" ? "light" : "dark";
} catch {
  document.documentElement.dataset.theme = "dark";
}

initScrollReveal();
initMagicCardGlow();
initClickWaves();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
