import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import type { FindingExplanationDto } from "@sscs/shared";
import type {
  IVulnerabilityExplainer,
  VulnerabilityContext,
} from "../../src/adapters/gemini/vulnerability-explainer.js";
import { AiExplanationError } from "../../src/errors/app-error.js";
import { joinProjectWithInviteKey, jsonAuth, registerWithOtp, startTestServer } from "../helpers/http.js";
import { FakeVulnerabilitySource, lodashAdvisory } from "../helpers/in-memory-registry-and-osv.js";

const PASSWORD = "Password123";

class FakeVulnerabilityExplainer implements IVulnerabilityExplainer {
  readonly requests: VulnerabilityContext[] = [];
  shouldFail = false;

  async explain(context: VulnerabilityContext): Promise<FindingExplanationDto> {
    this.requests.push(context);
    if (this.shouldFail) {
      throw new AiExplanationError("Generation failed");
    }
    return {
      description: `Explanation for ${context.packageName}`,
      impact: "Prototype pollution",
      remediation: "Upgrade the package",
      codeExample: "",
      model: "fake-model",
      generatedAt: "2026-12-27T00:00:00.000Z",
    };
  }
}

test("finding explanations are restricted to project members and cached", async (context) => {
  const explainer = new FakeVulnerabilityExplainer();
  const advisory = { ...lodashAdvisory(), osvId: `GHSA-EXPLAIN-${randomUUID()}` };
  advisory.rawPayload = {
    id: advisory.osvId,
    details: "Detailed prototype pollution advisory",
  };
  const server = await startTestServer({
    vulnerabilitySource: new FakeVulnerabilitySource({ lodash: [advisory] }),
    vulnerabilityExplainer: explainer,
  });

  try {
    const register = (name: string) =>
      registerWithOtp(
        server.baseUrl,
        server.emails,
        name,
        `${name}-${randomUUID()}@test.com`,
        PASSWORD,
      );
    const ownerToken = await register("owner");
    const contributorToken = await register("contributor");
    const outsiderToken = await register("outsider");
    const fixtures = path.join(process.cwd(), "tests/fixtures/manifests");
    const packageJson = JSON.parse(await readFile(path.join(fixtures, "package.json"), "utf8"));
    const packageLock = JSON.parse(
      await readFile(path.join(fixtures, "package-lock.json"), "utf8"),
    );
    const imported = (await (
      await fetch(`${server.baseUrl}/api/projects/import`, {
        method: "POST",
        headers: jsonAuth(ownerToken),
        body: JSON.stringify({ name: `explain-${randomUUID()}`, packageJson, packageLock }),
      })
    ).json()) as { projectId: string };
    await joinProjectWithInviteKey(
      server.baseUrl,
      ownerToken,
      contributorToken,
      imported.projectId,
    );
    const findings = (await (
      await fetch(`${server.baseUrl}/api/projects/${imported.projectId}/findings`, {
        headers: jsonAuth(ownerToken),
      })
    ).json()) as { items: Array<{ id: string }> };
    const findingId = findings.items[0]?.id;
    assert.ok(findingId);
    const explain = (token?: string) =>
      fetch(`${server.baseUrl}/api/findings/${findingId}/explain`, {
        method: "POST",
        headers: token ? jsonAuth(token) : {},
      });

    await context.test("rejects unauthenticated users and non-members", async () => {
      const anonymous = await explain();
      const outsider = await explain(outsiderToken);

      assert.equal(anonymous.status, 401);
      assert.equal(outsider.status, 404);
      assert.equal(explainer.requests.length, 0);
    });

    await context.test("allows a retry after generation fails", async () => {
      explainer.shouldFail = true;
      const failed = await explain(ownerToken);
      explainer.shouldFail = false;

      const retried = await explain(contributorToken);

      assert.equal(failed.status, 502);
      assert.equal(retried.status, 200);
      assert.equal(explainer.requests.at(-1)?.details, "Detailed prototype pollution advisory");
    });

    await context.test("returns the cached explanation to another project member", async () => {
      const requestsBefore = explainer.requests.length;

      const response = await explain(ownerToken);
      const body = (await response.json()) as FindingExplanationDto;

      assert.equal(response.status, 200);
      assert.equal(body.description, "Explanation for lodash");
      assert.equal(explainer.requests.length, requestsBefore);
    });

    await context.test("denies non-members access to a cached explanation", async () => {
      const response = await explain(outsiderToken);

      assert.equal(response.status, 404);
    });
  } finally {
    await server.close();
  }
});
