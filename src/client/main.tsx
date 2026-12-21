import "./foundation/zod-config";
import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { TooltipLayer } from "./ui/Tooltip";
import { App } from "./app/App";
import "./styles.css";
import "./skins.css";
import "./field.css";
import "./terrain.css";
import { applyAppearance, validSkin } from "./foundation/appearance";
import "./foundation/installation-runtime";

// The blocking initializer resolves saved attributes before CSS; synchronize browser chrome
// as soon as the stylesheet is ready, before React renders.
applyAppearance(
  document.documentElement.dataset.theme === "light" ? "light" : "dark",
  validSkin(document.documentElement.dataset.skin),
  false,
);
const sample =
  location.pathname === "/" &&
  !location.hash &&
  new URLSearchParams(location.search).get("sample") === "1";
const ExampleLibrary = lazy(() => import("./app/ExampleLibrary"));
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <TooltipLayer />
    {sample ? (
      <Suspense fallback={<p role="status">Voltura Places…</p>}>
        <ExampleLibrary />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
);
