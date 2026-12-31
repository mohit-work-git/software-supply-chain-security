import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import { sessionStore } from "@/features/authentication/services/session-store";

afterEach(() => {
  cleanup();
  sessionStore.clear();
  sessionStorage.clear();
  localStorage.clear();
});
