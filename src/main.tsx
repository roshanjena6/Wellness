import "@fontsource-variable/mona-sans/wdth.css";
import "./styles/tokens.css";
import "./styles/base.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App";
import { skyColours } from "./components/illustration-palette";
import { startStores } from "./data/stores";
import { startTheme } from "./features/appearance/themeStore";
import { startSessionChecks } from "./features/auth/service";
import { startInstall } from "./features/install/installStore";
import { startUpdates } from "./features/install/updates";

// The night colour is part of the drawing palette, and shades behind sheets use it too.
document.documentElement.style.setProperty("--night-ink", skyColours.ink);

const root = document.getElementById("root");
if (!root) throw new Error("The page has no root element");
startTheme();
startInstall();
await startStores();
startSessionChecks();
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
void startUpdates();
