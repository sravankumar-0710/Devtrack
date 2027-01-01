import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles/global.css";
import "./styles/breathing.css";
import { initScrollReveal } from "./utils/scrollReveal";
import { initMagicCardGlow } from "./utils/magicCardGlow";
import { initClickWaves } from "./utils/clickWaves";

initScrollReveal();
initMagicCardGlow();
initClickWaves();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
