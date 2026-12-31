import { z } from "zod";
import type { VulnerabilityContext } from "../adapters/gemini/vulnerability-explainer.js";
import { NPM_ECOSYSTEM } from "../adapters/osv/osv-advisory-mapper.js";
import type { DatabaseClient } from "../db/prisma.js";
import { found, missing, type Lookup } from "./lookup.js";

const MAX_ADVISORY_TEXT_LENGTH = 12_000;

const advisoryPayloadSchema = z.object({
  details: z.string().optional().catch(undefined),
  affected: z.array(z.unknown()).optional().catch(undefined),
});

const affectedPackageSchema = z.object({
  package: z.object({
    name: z.string(),
    ecosystem: z.string(),
  }),
  ranges: z.array(z.unknown()).optional(),
  versions: z.array(z.string()).optional(),
});

export type FindingExplanationSource = {
  projectId: string;
  context: VulnerabilityContext;
};

export interface FindingExplanationRepository {
  findSource(findingId: string): Promise<Lookup<FindingExplanationSource>>;
}

export class PrismaFindingExplanationRepository implements FindingExplanationRepository {
  constructor(private readonly prisma: DatabaseClient) {}

  async findSource(findingId: string): Promise<Lookup<FindingExplanationSource>> {
    const finding = await this.prisma.finding.findUnique({
      where: { id: findingId },
      include: { dependency: true, advisory: true },
    });
    if (!finding) {
      return missing;
    }
    const { dependency, advisory } = finding;
    const payload = advisoryPayloadSchema.safeParse(advisory.rawPayload);
    const advisoryContent = payload.success ? payload.data : {};
    const aliases = z.array(z.string()).safeParse(advisory.aliases);

    return found({
      projectId: dependency.projectId,
      context: {
        packageName: dependency.packageName,
        installedVersion: dependency.resolvedVersion ?? "",
        scope: dependency.scope,
        installPath: dependency.installPath,
        osvId: advisory.osvId,
        summary: advisory.summary,
        aliases: aliases.success ? aliases.data : [],
        severity: advisory.severity,
        fixedVersion: advisory.fixedVersion,
        details: (advisoryContent.details ?? "").slice(0, MAX_ADVISORY_TEXT_LENGTH),
        affectedVersions: readAffectedVersions(
          advisoryContent.affected ?? [],
          dependency.packageName,
        ),
      },
    });
  }
}

function readAffectedVersions(affected: unknown[], packageName: string): string {
  const matching = affected.flatMap((entry) => {
    const parsed = affectedPackageSchema.safeParse(entry);
    if (!parsed.success) {
      return [];
    }
    const isMatchingPackage =
      parsed.data.package.name === packageName &&
      parsed.data.package.ecosystem === NPM_ECOSYSTEM;
    return isMatchingPackage ? [parsed.data] : [];
  });
  return JSON.stringify(matching).slice(0, MAX_ADVISORY_TEXT_LENGTH);
}
