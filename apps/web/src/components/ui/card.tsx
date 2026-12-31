import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-lg border border-border border-t-4 border-t-primary bg-surface p-6 shadow-card",
        className,
      )}
      {...props}
    />
  );
}
