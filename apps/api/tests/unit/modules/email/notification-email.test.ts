import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ALERT_EMAIL,
  ALERT_TITLES,
} from "../../../../src/modules/dependencies/dependency-constants.js";
import { PROJECT_EMAIL } from "../../../../src/modules/projects/project-constants.js";

describe("PROJECT_EMAIL", () => {
  it("keeps the invite key readable in the plain-text invite", () => {
    const body = PROJECT_EMAIL.inviteBody(
      "payments-service",
      "4f2c1a9b8d7e6c5a4b3c2d1e0f9a8b7c",
      "2026-12-27T12:00:00.000Z",
    );

    assert.match(body, /You're invited to join payments-service/);
    assert.match(body, /Invite key: 4f2c1a9b8d7e6c5a4b3c2d1e0f9a8b7c/);
  });

  it("escapes invite HTML and includes the invite key", () => {
    const html = PROJECT_EMAIL.inviteHtml(
      "payments<script>",
      "abc123",
      "2026-12-27T12:00:00.000Z",
    );

    assert.match(html, /abc123/);
    assert.match(html, /Supply Chain Security/);
    assert.match(html, /payments&lt;script&gt;/);
    assert.doesNotMatch(html, /<script>/);
  });
});

describe("ALERT_EMAIL", () => {
  it("lists every vulnerability and its explanation in one digest email", () => {
    const findings = [
      {
        osvId: "GHSA-1234",
        packageName: "lodash",
        installedVersion: "4.17.21",
        summary: "Prototype pollution in lodash",
        severity: "HIGH",
        fixedVersion: "4.17.22",
        isReturned: false,
      },
      {
        osvId: "GHSA-5678",
        packageName: "minimist",
        installedVersion: "1.2.5",
        summary: "Prototype pollution in minimist",
        severity: "CRITICAL",
        fixedVersion: "1.2.6",
        isReturned: true,
      },
    ];
    const body = ALERT_EMAIL.advisoryDigestBody("payments-service", findings);
    const html = ALERT_EMAIL.advisoryDigestHtml("payments-service", findings);

    assert.equal(
      ALERT_EMAIL.advisoryDigestTitle("payments-service", findings.length),
      "2 vulnerabilities found in payments-service",
    );
    assert.match(body, /Vulnerabilities were found/);
    assert.match(body, /Explanation: Prototype pollution in lodash/);
    assert.match(body, /Explanation: Prototype pollution in minimist/);
    assert.match(html, /Prototype pollution in lodash/);
    assert.match(html, /GHSA-5678/);
  });

  it("formats an approval request alert for plain text and HTML", () => {
    const title = ALERT_TITLES.packageChangeRequested("dev@example.com");
    const body = ALERT_EMAIL.body(title, "approvalRequest");
    const html = ALERT_EMAIL.html(title, "approvalRequest");

    assert.match(body, /Approval requested/);
    assert.match(body, /dev@example.com requested a package.json change/);
    assert.match(html, /Approval requested/);
    assert.match(html, /dev@example.com/);
  });

  it("formats an approval decision email for the requester", () => {
    const title = ALERT_TITLES.packageChangeApproved("payments-service");
    const body = ALERT_EMAIL.body(title, "approvalApproved");
    const html = ALERT_EMAIL.html(title, "approvalApproved");

    assert.match(body, /Your package change was approved/);
    assert.match(body, /payments-service/);
    assert.match(html, /Your package change was approved/);
  });
});
