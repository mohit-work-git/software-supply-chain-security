import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { sessionStore } from "@/features/authentication/services/session-store";
import { apiRequest } from "./api-client";
import { ApiError } from "./api-error";

const messageSchema = z.object({ message: z.string() });

describe("apiRequest", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns a parsed success payload", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ message: "ok" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    await expect(
      apiRequest("/api/health", messageSchema, { authenticate: false }),
    ).resolves.toEqual({
      message: "ok",
    });
  });

  it("maps a backend error envelope", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: { code: "UNAUTHORIZED", message: "Invalid email or password" },
          }),
          {
            status: 401,
            headers: { "Content-Type": "application/json" },
          },
        ),
      ),
    );

    await expect(
      apiRequest("/api/auth/login", messageSchema, { authenticate: false }),
    ).rejects.toMatchObject({
      status: 401,
      code: "UNAUTHORIZED",
      message: "Invalid email or password",
    });
  });

  it("maps a proxy or upstream outage to service unavailable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("Bad Gateway", { status: 502 })),
    );

    await expect(
      apiRequest("/api/auth/login", messageSchema, { authenticate: false }),
    ).rejects.toMatchObject({
      status: 502,
      code: "SERVICE_UNAVAILABLE",
    });
  });

  it("clears the session on an authenticated 401", async () => {
    sessionStore.setToken("test-token");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: { code: "UNAUTHORIZED", message: "Authentication required" },
          }),
          {
            status: 401,
            headers: { "Content-Type": "application/json" },
          },
        ),
      ),
    );

    await expect(apiRequest("/api/auth/me", messageSchema)).rejects.toBeInstanceOf(
      ApiError,
    );
    expect(sessionStore.getToken()).toBeNull();
  });
});
