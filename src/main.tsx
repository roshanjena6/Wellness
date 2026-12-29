import "@fontsource-variable/mona-sans/wdth.css";
import "./styles/tokens.css";
import "./styles/base.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App";
import { startPreviewSession } from "./app/shell/previewSession";
import { skyColours } from "./components/illustration-palette";
import { startStores } from "./data/stores";

// The night colour is part of the drawing palette, and shades behind sheets use it too.
document.documentElement.style.setProperty("--night-ink", skyColours.ink);

const root = document.getElementById("root");
if (!root) throw new Error("The page has no root element");
await startStores();
startPreviewSession();
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
