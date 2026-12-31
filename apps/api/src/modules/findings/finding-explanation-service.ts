import type { FindingExplanationDto } from "@sscs/shared";
import type { IVulnerabilityExplainer } from "../../adapters/gemini/vulnerability-explainer.js";
import { ERROR_MESSAGES } from "../../constants/index.js";
import { NotFoundError } from "../../errors/app-error.js";
import type { RateLimiter } from "../../middleware/rate-limit.js";
import type {
  FindingExplanationRepository,
  FindingExplanationSource,
} from "../../repositories/finding-explanation-repository.js";
import type { ProjectAccessService } from "../projects/project-access.js";

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_CACHED_EXPLANATIONS = 500;

type CachedExplanation = {
  explanation: Promise<FindingExplanationDto>;
  expiresAt: number;
};

export type FindingExplanationDependencies = {
  findings: FindingExplanationRepository;
  projectAccess: ProjectAccessService;
  explainer: IVulnerabilityExplainer;
  limiter: RateLimiter;
};

export class FindingExplanationService {
  // shortcut: cache is per API process and clears on restart; persist it if quota usage becomes a problem.
  private readonly cache = new Map<string, CachedExplanation>();

  constructor(private readonly deps: FindingExplanationDependencies) {}

  async explain(findingId: string, userId: string): Promise<FindingExplanationDto> {
    const lookup = await this.deps.findings.findSource(findingId);
    if (!lookup.found) {
      throw new NotFoundError(ERROR_MESSAGES.FINDING_NOT_FOUND);
    }
    const source = lookup.record;
    await this.deps.projectAccess.requireMember(source.projectId, userId);

    const key = JSON.stringify([findingId, source.context]);
    const cached = this.cache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.explanation;
    }

    this.deps.limiter.consume(userId);
    return this.generateAndCache(key, source);
  }

  private generateAndCache(
    key: string,
    source: FindingExplanationSource,
  ): Promise<FindingExplanationDto> {
    this.cache.delete(key);
    this.evictOldestWhenFull();
    const entry: CachedExplanation = {
      explanation: Promise.resolve().then(() => this.deps.explainer.explain(source.context)),
      expiresAt: Date.now() + CACHE_TTL_MS,
    };
    this.cache.set(key, entry);
    return this.removeOnFailure(key, entry);
  }

  private async removeOnFailure(
    key: string,
    entry: CachedExplanation,
  ): Promise<FindingExplanationDto> {
    try {
      return await entry.explanation;
    } catch (error) {
      if (this.cache.get(key) === entry) {
        this.cache.delete(key);
      }
      throw error;
    }
  }

  private evictOldestWhenFull(): void {
    if (this.cache.size < MAX_CACHED_EXPLANATIONS) {
      return;
    }
    const oldest = this.cache.keys().next();
    if (!oldest.done) {
      this.cache.delete(oldest.value);
    }
  }
}
