import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderApp } from "@/test/render-app";

describe("register page", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("keeps the user on the form when the email is already registered", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: { code: "CONFLICT", message: "Email is already registered" },
          }),
          { status: 409, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );
    const user = userEvent.setup();

    renderApp("/register");

    await user.type(await screen.findByLabelText(/Name/), "Mohit");
    await user.type(screen.getByLabelText(/Email/), "owner@example.com");
    await user.type(screen.getByLabelText(/^Password/), "Password123");
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(await screen.findByText("User already registered")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Create an account" }),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText(/One-time code/)).not.toBeInTheDocument();
  });
});
