export type FindingExplanationFacts = {
  projectName: string;
  packageName: string;
  installedVersion: string;
  scope: string;
  osvId: string;
  summary: string;
  fixedVersion: string | null;
};

export type InventoryFacts = {
  question: string;
  projects: Array<{
    name: string;
    openFindings: Array<{
      packageName: string;
      installedVersion: string;
      osvId: string;
      summary: string;
    }>;
  }>;
};

export interface IAIService {
  generateExplanation(facts: FindingExplanationFacts): Promise<string>;
  answerQuestion(facts: InventoryFacts): Promise<string>;
}
