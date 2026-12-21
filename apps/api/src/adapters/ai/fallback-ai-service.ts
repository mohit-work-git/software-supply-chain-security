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

    const lines = matches.map((project) => {
      const packages = project.openFindings
        .map((finding) => `${finding.packageName} ${finding.installedVersion}`)
        .join(", ");
      return `${project.name}: ${packages}`;
    });

    return `Projects with matching open findings: ${lines.join("; ")}.`;
  }
}

export function buildFixNote(fixedVersion: string | null): string {
  if (!fixedVersion) {
    return `No fix version is published for this advisory.`;
  }

  return `Upgrade to ${fixedVersion}, the fixed version published on the advisory.`;
}
