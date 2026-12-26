import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type BadgeTone = "muted" | "success" | "warning" | "danger" | "info";

type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: BadgeTone;
};

export function Badge({ className, tone = "muted", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium",
        tone === "muted" && "bg-surface-muted text-muted",
        tone === "success" && "bg-success/10 text-success",
        tone === "warning" && "bg-warning/10 text-warning",
        tone === "danger" && "bg-danger/10 text-danger",
        tone === "info" && "bg-info/10 text-info",
        className,
      )}
      {...props}
    />
  );
}
