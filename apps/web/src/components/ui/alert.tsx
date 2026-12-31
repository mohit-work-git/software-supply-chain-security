import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type AlertProps = HTMLAttributes<HTMLDivElement> & {
  tone?: "danger" | "success" | "info";
};

export function Alert({ className, tone = "info", ...props }: AlertProps) {
  return (
    <div
      role="alert"
      className={cn(
        "rounded-md border px-3 py-2 text-sm",
        tone === "danger" && "border-danger/30 bg-danger/10 text-danger",
        tone === "success" && "border-success/30 bg-success/10 text-success",
        tone === "info" && "border-info/30 bg-info/10 text-info",
        className,
      )}
      {...props}
    />
  );
}
