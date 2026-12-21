import type { IAIService } from "../../adapters/ai/ai-service.js";
import { buildFixNote } from "../../adapters/ai/fallback-ai-service.js";
import { found, missing, type Lookup } from "../../repositories/lookup.js";
import type { ProjectRepository } from "../../repositories/project-repository.js";
import type { FindingService } from "../findings/finding-service.js";

export class FindingInsightService {
  constructor(
    private readonly projects: ProjectRepository,
    private readonly findingService: FindingService,
    private readonly aiService: IAIService,
  ) {}

  async explain(findingId: string, userId: string) {
    const finding = await this.findingService.getForMember(findingId, userId);
    const facts = {
      projectName: finding.dependency.project.name,
      packageName: finding.dependency.packageName,
      installedVersion: finding.dependency.resolvedVersion ?? "",
      scope: finding.dependency.scope,
      osvId: finding.advisory.osvId,
      summary: finding.advisory.summary,
      fixedVersion: finding.advisory.fixedVersion,
    };

    const explanation = await this.aiService.generateExplanation(facts);

    return {
      findingId: finding.id,
      explanation,
      fixNote: buildFixNote(finding.advisory.fixedVersion),
    };
  }

  async answerInventory(userId: string, question: string) {
    const inventory = await this.projects.listInventoryForUser(userId);
    const packageHint = extractPackageHint(question);
    const projects = inventory.map((project) => ({
      name: project.name,
      openFindings: project.dependencies.flatMap((dependency) =>
        dependency.openFindings
          .filter((finding) =>
            packageHint.found ? dependency.packageName === packageHint.record : true,
          )
          .map((finding) => ({
            packageName: dependency.packageName,
            installedVersion: dependency.resolvedVersion ?? "",
            osvId: finding.osvId,
            summary: finding.summary,
          })),
      ),
    }));

    const answer = await this.aiService.answerQuestion({ question, projects });
    return { answer };
  }
}

function extractPackageHint(question: string): Lookup<string> {
  const match = question.toLowerCase().match(/\b([a-z0-9@._/-]+)\b finding/);
  if (!match?.[1]) {
    return missing;
  }

  return found(match[1]);
}
