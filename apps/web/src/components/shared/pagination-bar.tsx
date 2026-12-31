import { ACTION_STRINGS, pageStatus } from "@/app/config/strings";
import { Button } from "@/components/ui/button";

type PaginationBarProps = {
  page: number;
  limit: number;
  total: number;
  onPageChange: (page: number) => void;
};

export function PaginationBar({ page, limit, total, onPageChange }: PaginationBarProps) {
  const lastPage = Math.max(1, Math.ceil(total / limit));

  if (total === 0) {
    return null;
  }

  return (
    <div className="flex items-center justify-between gap-3">
      <p className="text-sm text-muted">{pageStatus(page, total, limit)}</p>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          {ACTION_STRINGS.previous}
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= lastPage}
          onClick={() => onPageChange(page + 1)}
        >
          {ACTION_STRINGS.next}
        </Button>
      </div>
    </div>
  );
}
