import { FindingStatus } from "@sscs/shared";
import type { AdvisoryRecord } from "../../adapters/osv/vulnerability-source.js";
import type { AdvisoryRepository } from "../../repositories/advisory-repository.js";
import type { FindingRepository } from "../../repositories/finding-repository.js";
import type {
  ScanFindingRecord,
  StoredAdvisoryRecord,
} from "../../repositories/records.js";
import { ALERT_TITLES } from "../dependencies/dependency-constants.js";

export type PendingScanAlert = {
  findingId: string;
  title: string;
  dependencyId: string;
  osvId: string;
  summary: string;
  severity: string | null;
  fixedVersion: string | null;
  isReturned: boolean;
};

export type SynchronizeResult = {
  newFindings: number;
  alerts: PendingScanAlert[];
};

export type DependencyAdvisories = {
  dependencyId: string;
  advisories: AdvisoryRecord[];
};

type FindingPlan = {
  creates: Array<{ dependencyId: string; advisoryId: string; osvId: string }>;
  touchIds: string[];
  reopen: Array<{ findingId: string; osvId: string }>;
  resolveIds: string[];
};

export class ScanFindingSynchronizer {
  constructor(
    private readonly advisories: AdvisoryRepository,
    private readonly findings: FindingRepository,
  ) {}

  async synchronize(
    queries: DependencyAdvisories[],
  ): Promise<SynchronizeResult> {
    const seenAt = new Date();
    const advisoriesByOsvId = new Map(
      uniqueAdvisories(queries).map((advisory) => [advisory.osvId, advisory]),
    );
    const storedByOsvId = await this.storeAdvisories(queries);
    const existing = await this.findings.listForDependencies(
      queries.map((query) => query.dependencyId),
    );
    const plan = planFindingChanges(queries, storedByOsvId, existing);
    const created = await this.findings.createOpenMany(
      plan.creates.map((finding) => ({
        dependencyId: finding.dependencyId,
        advisoryId: finding.advisoryId,
        seenAt,
      })),
    );

    await this.findings.touch(plan.touchIds, seenAt);
    await this.findings.reopen(
      plan.reopen.map((finding) => finding.findingId),
      seenAt,
    );
    await this.findings.markResolvedMany(plan.resolveIds);

    return {
      newFindings: created.length,
      alerts: [
        ...created.map((finding) =>
          toPendingAlert({
            findingId: finding.id,
            dependencyId: finding.dependencyId,
            osvId: requireOsvId(plan.creates, finding),
            advisoriesByOsvId,
            isReturned: false,
          }),
        ),
        ...plan.reopen.map((finding) =>
          toPendingAlert({
            findingId: finding.findingId,
            dependencyId: requireDependencyId(existing, finding.findingId),
            osvId: finding.osvId,
            advisoriesByOsvId,
            isReturned: true,
          }),
        ),
      ],
    };
  }

  private async storeAdvisories(
    queries: DependencyAdvisories[],
  ): Promise<Map<string, StoredAdvisoryRecord>> {
    const storedByOsvId = new Map<string, StoredAdvisoryRecord>();
    for (const advisory of uniqueAdvisories(queries)) {
      storedByOsvId.set(advisory.osvId, await this.advisories.upsert(advisory));
    }
    return storedByOsvId;
  }
}

function uniqueAdvisories(queries: DependencyAdvisories[]): AdvisoryRecord[] {
  const unique = new Map<string, AdvisoryRecord>();
  for (const query of queries) {
    for (const advisory of query.advisories) {
      unique.set(advisory.osvId, advisory);
    }
  }
  return [...unique.values()];
}

function planFindingChanges(
  queries: DependencyAdvisories[],
  storedByOsvId: Map<string, StoredAdvisoryRecord>,
  existing: ScanFindingRecord[],
): FindingPlan {
  const existingByKey = new Map(
    existing.map((finding) => [
      findingKey(finding.dependencyId, finding.advisoryId),
      finding,
    ]),
  );
  const plan: FindingPlan = {
    creates: [],
    touchIds: [],
    reopen: [],
    resolveIds: [],
  };

  for (const query of queries) {
    const seenAdvisoryIds = new Set<string>();
    for (const advisory of query.advisories) {
      const stored = requireStoredAdvisory(storedByOsvId, advisory.osvId);
      seenAdvisoryIds.add(stored.id);
      recordSeenFinding({
        plan,
        dependencyId: query.dependencyId,
        stored,
        osvId: advisory.osvId,
        existingByKey,
      });
    }
    collectOmittedFindings(plan, query.dependencyId, seenAdvisoryIds, existing);
  }

  return plan;
}

function recordSeenFinding(input: {
  plan: FindingPlan;
  dependencyId: string;
  stored: StoredAdvisoryRecord;
  osvId: string;
  existingByKey: Map<string, ScanFindingRecord>;
}) {
  const existing = input.existingByKey.get(
    findingKey(input.dependencyId, input.stored.id),
  );
  if (!existing) {
    input.plan.creates.push({
      dependencyId: input.dependencyId,
      advisoryId: input.stored.id,
      osvId: input.osvId,
    });
    return;
  }
  if (existing.status === FindingStatus.RESOLVED || existing.status === FindingStatus.FIXED) {
    input.plan.reopen.push({ findingId: existing.id, osvId: input.osvId });
    return;
  }
  input.plan.touchIds.push(existing.id);
}

function collectOmittedFindings(
  plan: FindingPlan,
  dependencyId: string,
  seenAdvisoryIds: Set<string>,
  existing: ScanFindingRecord[],
) {
  for (const finding of existing) {
    if (finding.dependencyId !== dependencyId) {
      continue;
    }
    if (finding.status === FindingStatus.RESOLVED) {
      continue;
    }
    if (!seenAdvisoryIds.has(finding.advisoryId)) {
      plan.resolveIds.push(finding.id);
    }
  }
}

function findingKey(dependencyId: string, advisoryId: string): string {
  return `${dependencyId}:${advisoryId}`;
}

function requireStoredAdvisory(
  storedByOsvId: Map<string, StoredAdvisoryRecord>,
  osvId: string,
): StoredAdvisoryRecord {
  const stored = storedByOsvId.get(osvId);
  if (!stored) {
    throw new Error(`Advisory ${osvId} was not stored`);
  }
  return stored;
}

function toPendingAlert(input: {
  findingId: string;
  dependencyId: string;
  osvId: string;
  advisoriesByOsvId: Map<string, AdvisoryRecord>;
  isReturned: boolean;
}): PendingScanAlert {
  const advisory = requireAdvisory(input.advisoriesByOsvId, input.osvId);
  return {
    findingId: input.findingId,
    title: input.isReturned
      ? ALERT_TITLES.returnedAdvisory(input.osvId)
      : ALERT_TITLES.newAdvisory(input.osvId),
    dependencyId: input.dependencyId,
    osvId: input.osvId,
    summary: advisory.summary,
    severity: advisory.severity.found ? advisory.severity.record : null,
    fixedVersion: advisory.fixedVersion.found
      ? advisory.fixedVersion.record
      : null,
    isReturned: input.isReturned,
  };
}

function requireAdvisory(
  advisoriesByOsvId: Map<string, AdvisoryRecord>,
  osvId: string,
): AdvisoryRecord {
  const advisory = advisoriesByOsvId.get(osvId);
  if (!advisory) {
    throw new Error(`Advisory ${osvId} was not returned by the scan`);
  }
  return advisory;
}

function requireDependencyId(
  existing: ScanFindingRecord[],
  findingId: string,
): string {
  const finding = existing.find((candidate) => candidate.id === findingId);
  if (!finding) {
    throw new Error("Reopened finding is missing its dependency");
  }
  return finding.dependencyId;
}

function requireOsvId(
  creates: FindingPlan["creates"],
  created: { dependencyId: string; advisoryId: string },
): string {
  const match = creates.find(
    (finding) =>
      finding.dependencyId === created.dependencyId &&
      finding.advisoryId === created.advisoryId,
  );
  if (!match) {
    throw new Error("Created finding is missing its advisory");
  }
  return match.osvId;
}
