import { Link } from "react-router-dom";
import { APP_ROUTES } from "@/app/config/routes";
import { ACTION_STRINGS } from "@/app/config/strings";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { isApiError } from "@/services/api/api-error";
import { readUserFacingError } from "@/services/api/user-facing-error";

type QueryErrorProps = {
  error: unknown;
  onRetry: () => void;
};

export function QueryError({ error, onRetry }: QueryErrorProps) {
  const isMissing = isApiError(error) && error.status === 404;

  return (
    <div className="flex flex-col gap-3">
      <Alert tone="danger">{readUserFacingError(error)}</Alert>
      <div>
        {isMissing ? (
          <Button asChild variant="outline">
            <Link to={APP_ROUTES.projects}>{ACTION_STRINGS.backToProjects}</Link>
          </Button>
        ) : (
          <Button variant="outline" onClick={onRetry}>
            {ACTION_STRINGS.retry}
          </Button>
        )}
      </div>
    </div>
  );
}
