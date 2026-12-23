import type {
  FindingExplanationFacts,
  IAIService,
  InventoryFacts,
} from "./ai-service.js";

const NO_FIX_PUBLISHED = "no fix version is published";

export class FallbackAiService implements IAIService {
  async generateExplanation(facts: FindingExplanationFacts): Promise<string> {
    const fixSentence = facts.fixedVersion
      ? `The advisory marks ${facts.fixedVersion} as the fixed version.`
      : `The advisory says ${NO_FIX_PUBLISHED}.`;

    return [
      `${facts.projectName} uses ${facts.packageName} ${facts.installedVersion}.`,
      `OSV advisory ${facts.osvId} reports ${facts.summary}.`,
      fixSentence,
      `This dependency is in ${facts.scope === "PROD" ? "production" : "development"}.`,
    ].join(" ");
  }

  async answerQuestion(facts: InventoryFacts): Promise<string> {
    const matches = facts.projects.filter(
      (project) => project.openFindings.length > 0,
    );

    if (matches.length === 0) {
      return "None of your projects have an open finding that matches that question.";
    }

    return matches.map(formatProjectFindings).join("\n\n");
  }
}

function formatProjectFindings(
  project: InventoryFacts["projects"][number],
): string {
  const packages = groupFindingsByPackage(project.openFindings);
  const lines = packages.map((entry) => {
    const advisories = entry.findings
      .map((finding) => `  - ${finding.osvId}: ${finding.summary}`)
      .join("\n");
    return `- ${entry.packageName} ${entry.installedVersion}\n${advisories}`;
  });

  return `${project.name}\n${lines.join("\n")}`;
}

function groupFindingsByPackage(
  findings: InventoryFacts["projects"][number]["openFindings"],
) {
  const groups = new Map<
    string,
    {
      packageName: string;
      installedVersion: string;
      findings: typeof findings;
    }
  >();

  for (const finding of findings) {
    const key = `${finding.packageName}@${finding.installedVersion}`;
    const existing = groups.get(key);
    if (existing) {
      existing.findings.push(finding);
      continue;
    }

    groups.set(key, {
      packageName: finding.packageName,
      installedVersion: finding.installedVersion,
      findings: [finding],
    });
  }

  return [...groups.values()];
}

export function buildFixNote(fixedVersion: string | null): string {
  if (!fixedVersion) {
    return `No fix version is published for this advisory.`;
  }

  return `Upgrade to ${fixedVersion}, the fixed version published on the advisory.`;
}
