import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderApp } from "@/test/render-app";

describe("login page", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows validation errors before calling the API", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();

    renderApp("/login");

    await user.click(await screen.findByRole("button", { name: "Continue" }));

    expect(await screen.findByText("Email is required")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("moves to the OTP step after a successful password check", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            requiresOtp: true,
            message: "Enter the OTP sent to your email",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );
    const user = userEvent.setup();

    renderApp("/login");

    await user.type(await screen.findByLabelText(/Email/), "owner@example.com");
    await user.type(screen.getByLabelText(/^Password/), "Password123");
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(await screen.findByLabelText(/One-time code/)).toBeInTheDocument();
    expect(screen.getByText("Enter the OTP sent to your email")).toBeInTheDocument();
  });
});
