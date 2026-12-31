import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sessionStore } from "@/features/authentication/services/session-store";
import { renderApp } from "@/test/render-app";

describe("create project page", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows a validation error before calling the API", async () => {
    sessionStore.setToken("test-token");
    const fetchMock = vi.fn(async (input: RequestInfo) => {
      const url = String(input);
      if (url.endsWith("/api/auth/me")) {
        return jsonResponse({
          id: "user-1",
          name: "Mohit",
          email: "owner@example.com",
          createdAt: "2026-12-26T00:00:00.000Z",
        });
      }
      return jsonResponse({ items: [], page: 1, limit: 50, total: 0 });
    });
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();

    renderApp("/projects/new");

    await user.click(await screen.findByRole("button", { name: "Create project" }));

    expect(await screen.findByText("Project name is required")).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some(([input]) => String(input).endsWith("/api/projects")),
    ).toBe(false);
  });
});

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
