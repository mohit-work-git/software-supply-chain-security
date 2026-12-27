import { useMutation } from "@tanstack/react-query";
import { useId, useState } from "react";
import type { z } from "zod";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { findingExplanationSchema } from "@/features/projects/schemas/project-response-schemas";
import { explainFinding } from "@/features/projects/services/project-api";
import { API_ERROR_CODES, isApiError } from "@/services/api/api-error";
import { readUserFacingError } from "@/services/api/user-facing-error";
import { PROJECT_FINDINGS_STRINGS as STRINGS } from "./projectFindingsConstants.ts";
import { projectFindingsStyles as styles } from "./projectFindingsStyles.ts";

type Explanation = z.infer<typeof findingExplanationSchema>;

const SERVER_ERROR_STATUS = 500;

export function FindingExplanation({ findingId }: { findingId: string }) {
  const panelId = useId();
  const [isVisible, setIsVisible] = useState(false);
  const explanation = useMutation({
    mutationFn: () => explainFinding(findingId),
  });

  function toggleExplanation() {
    if (explanation.data) {
      setIsVisible((visible) => !visible);
      return;
    }
    setIsVisible(true);
    explanation.mutate();
  }

  const buttonLabel = readButtonLabel(explanation, isVisible);

  return (
    <div className="mt-3">
      <Button
        variant="outline"
        size="sm"
        disabled={explanation.isPending}
        aria-expanded={isVisible && Boolean(explanation.data)}
        aria-controls={panelId}
        onClick={toggleExplanation}
      >
        {buttonLabel}
      </Button>
      <div id={panelId} aria-live="polite">
        {explanation.isError ? (
          <Alert tone="danger" className="mt-3">
            {readExplanationError(explanation.error)}
          </Alert>
        ) : null}
        {isVisible && explanation.data ? (
          <ExplanationDetails explanation={explanation.data} />
        ) : null}
      </div>
    </div>
  );
}

function readButtonLabel(
  explanation: { isPending: boolean; isError: boolean; data?: Explanation },
  isVisible: boolean,
): string {
  if (explanation.isPending) {
    return STRINGS.explaining;
  }
  if (explanation.isError) {
    return STRINGS.retryExplanation;
  }
  if (!explanation.data) {
    return STRINGS.explainWithAi;
  }
  return isVisible ? STRINGS.hideExplanation : STRINGS.showExplanation;
}

function readExplanationError(error: unknown): string {
  if (
    isApiError(error) &&
    error.status >= SERVER_ERROR_STATUS &&
    (error.code === API_ERROR_CODES.AI_EXPLANATION_FAILED ||
      error.code === API_ERROR_CODES.SERVICE_UNAVAILABLE)
  ) {
    return error.message;
  }
  return readUserFacingError(error);
}

function ExplanationDetails({ explanation }: { explanation: Explanation }) {
  const sections = [
    { title: STRINGS.aiDescription, text: explanation.description },
    { title: STRINGS.aiImpact, text: explanation.impact },
    { title: STRINGS.aiRemediation, text: explanation.remediation },
  ];

  return (
    <section className={styles.explanation} aria-label={STRINGS.aiExplanation}>
      <h3 className={styles.explanationHeading}>{STRINGS.aiExplanation}</h3>
      {sections.map((section) => (
        <div key={section.title}>
          <h4 className={styles.explanationHeading}>{section.title}</h4>
          <p className={styles.explanationText}>{section.text}</p>
        </div>
      ))}
      {explanation.codeExample ? (
        <div>
          <h4 className={styles.explanationHeading}>{STRINGS.aiCodeExample}</h4>
          <pre className={styles.codeExample}>
            <code>{explanation.codeExample}</code>
          </pre>
        </div>
      ) : null}
      <p className="text-xs text-muted">
        {STRINGS.aiDisclaimer} ({explanation.model})
      </p>
    </section>
  );
}
