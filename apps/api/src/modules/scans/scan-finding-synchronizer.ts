import { FindingStatus } from "@sscs/shared";
import type { AdvisoryRecord } from "../../adapters/osv/vulnerability-source.js";
import type { AdvisoryRepository } from "../../repositories/advisory-repository.js";
import type { FindingRepository } from "../../repositories/finding-repository.js";
import type { FindingDetails } from "../../repositories/records.js";
import type { AlertService } from "../alerts/alert-service.js";

type ScanOwner = {
  id: string;
  email: string;
};

export class ScanFindingSynchronizer {
  constructor(
    private readonly advisories: AdvisoryRepository,
    private readonly findings: FindingRepository,
    private readonly alertService: AlertService,
  ) {}

  async synchronizeDependency(
    dependencyId: string,
    advisories: AdvisoryRecord[],
    owner: ScanOwner,
  ): Promise<number> {
    const seenOsvIds = new Set(advisories.map((advisory) => advisory.osvId));
    let newFindings = 0;

    for (const advisory of advisories) {
      const created = await this.upsertFinding(dependencyId, advisory, owner);
      if (created) {
        newFindings += 1;
      }
    }

    await this.resolveOmittedFindings(dependencyId, seenOsvIds);
    return newFindings;
  }

  private async upsertFinding(
    dependencyId: string,
    advisory: AdvisoryRecord,
    owner: ScanOwner,
  ): Promise<boolean> {
    const storedAdvisory = await this.advisories.upsert(advisory);
    const existing = await this.findings.findByDependencyAndAdvisory(
      dependencyId,
      storedAdvisory.id,
    );

    if (!existing.found) {
      return this.createFinding(dependencyId, storedAdvisory.id, advisory, owner);
    }

    return this.refreshFinding(existing.record, advisory, owner);
  }

  private async createFinding(
    dependencyId: string,
    advisoryId: string,
    advisory: AdvisoryRecord,
    owner: ScanOwner,
  ): Promise<boolean> {
    const finding = await this.findings.createOpen(
      dependencyId,
      advisoryId,
      new Date(),
    );

    await this.alertService.notifyNewAdvisory({
      userId: owner.id,
      email: owner.email,
      findingId: finding.id,
      title: `New advisory ${advisory.osvId} for a stored dependency`,
    });

    return true;
  }

  private async refreshFinding(
    existing: { id: string; status: FindingDetails["status"] },
    advisory: AdvisoryRecord,
    owner: ScanOwner,
  ): Promise<boolean> {
    const shouldReopen = existing.status === FindingStatus.RESOLVED;
    await this.findings.refresh(
      existing.id,
      new Date(),
      shouldReopen ? FindingStatus.OPEN : existing.status,
    );

    if (!shouldReopen) {
      return false;
    }

    await this.alertService.notifyNewAdvisory({
      userId: owner.id,
      email: owner.email,
      findingId: existing.id,
      title: `Advisory ${advisory.osvId} returned again for a stored dependency`,
    });
    return true;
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
