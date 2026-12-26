import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ERROR_STRINGS } from "@/app/config/strings";
import { AppProviders } from "@/app/providers/app-providers";
import { AppRouter } from "@/app/router/app-router";
import "@/styles/index.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error(ERROR_STRINGS.rootMissing);
}

createRoot(rootElement).render(
  <StrictMode>
    <AppProviders>
      <AppRouter />
    </AppProviders>
  </StrictMode>,
);
