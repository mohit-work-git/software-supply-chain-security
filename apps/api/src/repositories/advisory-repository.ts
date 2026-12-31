import type { Prisma } from "../db/prisma-client.js";
import type { AdvisoryRecord } from "../adapters/osv/vulnerability-source.js";
import type { DatabaseClient } from "../db/prisma.js";
import type { StoredAdvisoryRecord } from "./records.js";

export interface AdvisoryRepository {
  upsert(advisory: AdvisoryRecord): Promise<StoredAdvisoryRecord>;
}

export class PrismaAdvisoryRepository implements AdvisoryRepository {
  constructor(private readonly prisma: DatabaseClient) {}

  async upsert(advisory: AdvisoryRecord): Promise<StoredAdvisoryRecord> {
    const stored = await this.prisma.advisory.upsert({
      where: { osvId: advisory.osvId },
      update: toAdvisoryWrite(advisory),
      create: { osvId: advisory.osvId, ...toAdvisoryWrite(advisory) },
    });
    return { id: stored.id, osvId: stored.osvId };
  }
}

function toAdvisoryWrite(advisory: AdvisoryRecord) {
  return {
    summary: advisory.summary,
    aliases: advisory.aliases,
    severity: advisory.severity.found ? advisory.severity.record : null,
    fixedVersion: advisory.fixedVersion.found ? advisory.fixedVersion.record : null,
    rawPayload: advisory.rawPayload as Prisma.InputJsonValue,
  };
}
