import { FindingStatus } from "@sscs/shared";
import type { AdvisoryRecord } from "../../adapters/osv/vulnerability-source.js";
import type { AdvisoryRepository } from "../../repositories/advisory-repository.js";
import type { FindingRepository } from "../../repositories/finding-repository.js";
import type { FindingDetails } from "../../repositories/records.js";
import { ALERT_TITLES } from "../dependencies/dependency-constants.js";

export type PendingScanAlert = {
  findingId: string;
  title: string;
};

export type SynchronizeResult = {
  newFindings: number;
  alerts: PendingScanAlert[];
};

export class ScanFindingSynchronizer {
  constructor(
    private readonly advisories: AdvisoryRepository,
    private readonly findings: FindingRepository,
  ) {}

  async synchronizeDependency(
    dependencyId: string,
    advisories: AdvisoryRecord[],
  ): Promise<SynchronizeResult> {
    const seenOsvIds = new Set(advisories.map((advisory) => advisory.osvId));
    const alerts: PendingScanAlert[] = [];
    let newFindings = 0;

    for (const advisory of advisories) {
      const created = await this.upsertFinding(dependencyId, advisory);
      if (created) {
        newFindings += 1;
        alerts.push(created);
      }
    }

    await this.resolveOmittedFindings(dependencyId, seenOsvIds);
    return { newFindings, alerts };
  }

  private async upsertFinding(
    dependencyId: string,
    advisory: AdvisoryRecord,
  ): Promise<PendingScanAlert | null> {
    const storedAdvisory = await this.advisories.upsert(advisory);
    const existing = await this.findings.findByDependencyAndAdvisory(
      dependencyId,
      storedAdvisory.id,
    );

    if (!existing.found) {
      return this.createFinding(dependencyId, storedAdvisory.id, advisory.osvId);
    }

    return this.refreshFinding(existing.record, advisory.osvId);
  }

  private async createFinding(
    dependencyId: string,
    advisoryId: string,
    osvId: string,
  ): Promise<PendingScanAlert> {
    const finding = await this.findings.createOpen(dependencyId, advisoryId, new Date());
    return { findingId: finding.id, title: ALERT_TITLES.newAdvisory(osvId) };
  }

  private async refreshFinding(
    existing: { id: string; status: FindingDetails["status"] },
    osvId: string,
  ): Promise<PendingScanAlert | null> {
    const shouldReopen = existing.status === FindingStatus.RESOLVED;
    await this.findings.refresh(
      existing.id,
      new Date(),
      shouldReopen ? FindingStatus.OPEN : existing.status,
    );

    if (!shouldReopen) {
      return null;
    }

    return { findingId: existing.id, title: ALERT_TITLES.returnedAdvisory(osvId) };
  }

  private async resolveOmittedFindings(
    dependencyId: string,
    seenOsvIds: Set<string>,
  ): Promise<void> {
    const openFindings = await this.findings.listUnresolvedForDependency(dependencyId);

    for (const finding of openFindings) {
      if (!seenOsvIds.has(finding.osvId)) {
        await this.findings.markResolved(finding.id);
      }
    }
  }
}
