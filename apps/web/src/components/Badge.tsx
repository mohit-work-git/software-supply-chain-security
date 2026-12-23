import type { ReactNode } from "react";

export type BadgeTone = "neutral" | "warning" | "danger" | "success";

type BadgeProps = {
  tone?: BadgeTone;
  children: ReactNode;
};

export function Badge({ tone = "neutral", children }: BadgeProps) {
  const className = tone === "neutral" ? "badge" : `badge badge-${tone}`;
  return <span className={className}>{children}</span>;
}
