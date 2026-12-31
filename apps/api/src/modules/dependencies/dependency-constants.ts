import {
  emailText,
  escapeHtml,
  footerParagraphHtml,
  mutedParagraphHtml,
  wrapEmailHtml,
} from "../../adapters/email/email-layout.js";
import { PROJECT_VALIDATION } from "../projects/project-constants.js";

export const DEPENDENCY_VALIDATION = {
  NAME_REQUIRED: PROJECT_VALIDATION.NAME_REQUIRED,
} as const;

export const ALERT_TITLES = {
  unresolved: (packageName: string, declaredRange: string) =>
    `Could not resolve ${packageName} ${declaredRange}`,
  newAdvisory: (osvId: string) =>
    `New advisory ${osvId} for a stored dependency`,
  returnedAdvisory: (osvId: string) =>
    `Advisory ${osvId} returned again for a stored dependency`,
  scanFailed: "Vulnerability scan failed",
  packageChangeApproved: (projectName: string) =>
    `Package change approved for ${projectName}`,
  packageChangeRejected: (projectName: string) =>
    `Package change rejected for ${projectName}`,
  packageChangeRequested: (requesterEmail: string) =>
    `${requesterEmail} requested a package.json change`,
} as const;

export type AlertEmailKind =
  | "advisory"
  | "approvalRequest"
  | "approvalApproved"
  | "approvalRejected"
  | "general";

export type VulnerabilityDigestItem = {
  osvId: string;
  packageName: string;
  installedVersion: string;
  summary: string;
  severity: string | null;
  fixedVersion: string | null;
  isReturned: boolean;
};

const ALERT_EMAIL_COPY = {
  advisory: {
    heading: "A vulnerability was found",
    intro: "A scan matched a stored dependency against a known advisory.",
    footer:
      "Open Supply Chain Security to review the finding and decide whether to ignore it or mark it fixed.",
  },
  approvalRequest: {
    heading: "Approval requested",
    intro: "A contributor asked to change the project's package.json.",
    footer:
      "Open the inbox in Supply Chain Security to approve or reject this request.",
  },
  approvalApproved: {
    heading: "Your package change was approved",
    intro: "The project owner approved the package.json change you requested.",
    footer: "Open Supply Chain Security to review the updated dependencies.",
  },
  approvalRejected: {
    heading: "Your package change was rejected",
    intro: "The project owner rejected the package.json change you requested.",
    footer:
      "Open Supply Chain Security if you need to submit a different change.",
  },
  general: {
    heading: "Project notification",
    intro: "There is a new update for one of your projects.",
    footer: "Open Supply Chain Security to review this notification.",
  },
} as const;

const DIGEST_FOOTER =
  "Open Supply Chain Security to review these findings and decide whether to ignore them or mark them fixed.";

export const ALERT_EMAIL = {
  body: (title: string, kind: AlertEmailKind = "general") => {
    const copy = ALERT_EMAIL_COPY[kind];
    return emailText(copy.heading, [copy.intro, "", title, "", copy.footer]);
  },
  html: (title: string, kind: AlertEmailKind = "general") => {
    const copy = ALERT_EMAIL_COPY[kind];
    return wrapEmailHtml(
      copy.heading,
      `${mutedParagraphHtml(copy.intro)}
          ${mutedParagraphHtml(title)}
          ${footerParagraphHtml(copy.footer)}`,
    );
  },
  advisoryDigestTitle: (projectName: string, count: number) =>
    count === 1
      ? `1 vulnerability found in ${projectName}`
      : `${count} vulnerabilities found in ${projectName}`,
  advisoryDigestBody: (
    projectName: string,
    findings: VulnerabilityDigestItem[],
  ) =>
    emailText(digestHeading(findings.length), [
      digestIntro(projectName, findings.length),
      "",
      ...findings.flatMap((finding) => [...digestItemLines(finding), ""]),
      DIGEST_FOOTER,
    ]),
  advisoryDigestHtml: (
    projectName: string,
    findings: VulnerabilityDigestItem[],
  ) =>
    wrapEmailHtml(
      digestHeading(findings.length),
      `${mutedParagraphHtml(digestIntro(projectName, findings.length))}
          ${findings.map(digestItemHtml).join("")}
          ${footerParagraphHtml(DIGEST_FOOTER)}`,
    ),
} as const;

export const PACKAGE_CHANGE_STATUS = {
  APPLIED: "APPLIED",
  PENDING: "PENDING",
} as const;

function digestHeading(count: number): string {
  return count === 1
    ? "A vulnerability was found"
    : "Vulnerabilities were found";
}

function digestIntro(projectName: string, count: number): string {
  return count === 1
    ? `A scan of ${projectName} found 1 vulnerability.`
    : `A scan of ${projectName} found ${count} vulnerabilities.`;
}

function digestItemLines(finding: VulnerabilityDigestItem): string[] {
  return [
    digestItemTitle(finding),
    `Explanation: ${finding.summary}`,
    finding.fixedVersion
      ? `Fixed in ${finding.fixedVersion}`
      : "No fixed version is listed.",
  ];
}

function digestItemTitle(finding: VulnerabilityDigestItem): string {
  const status = finding.isReturned ? "Returned" : "New";
  const severity = finding.severity ?? "Unknown severity";
  return `${status}: ${finding.osvId} · ${finding.packageName} ${finding.installedVersion} · ${severity}`;
}

function digestItemHtml(finding: VulnerabilityDigestItem): string {
  return `<div style="margin:0 0 16px;padding:12px 14px;background:#e7f0ef;border-radius:8px;">
            <p style="margin:0 0 8px;font-size:14px;font-weight:600;color:#12202b;">${escapeHtml(digestItemTitle(finding))}</p>
            <p style="margin:0 0 8px;font-size:14px;line-height:1.5;color:#5b6b78;">${escapeHtml(finding.summary)}</p>
            <p style="margin:0;font-size:13px;line-height:1.5;color:#5b6b78;">${escapeHtml(finding.fixedVersion ? `Fixed in ${finding.fixedVersion}` : "No fixed version is listed.")}</p>
          </div>`;
}
