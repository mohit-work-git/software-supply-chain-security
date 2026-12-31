import { APP_STRINGS } from "@/app/config/strings";
import { cn } from "@/lib/cn";

type SpinnerProps = {
  className?: string;
  label?: string;
};

export function Spinner({ className, label = APP_STRINGS.loading }: SpinnerProps) {
  return (
    <span
      className={cn(
        "inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent",
        className,
      )}
      role="status"
      aria-label={label}
    />
  );
}
