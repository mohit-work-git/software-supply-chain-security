import { ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { APP_ROUTES } from "@/app/config/routes";
import { APP_STRINGS } from "@/app/config/strings";
import { cn } from "@/lib/cn";

type ProductMarkProps = {
  tone?: "default" | "inverse";
};

export function ProductMark({ tone = "default" }: ProductMarkProps) {
  const isInverse = tone === "inverse";

  return (
    <Link
      to={APP_ROUTES.home}
      className={cn(
        "inline-flex items-center gap-2",
        isInverse ? "text-primary-foreground" : "text-foreground",
      )}
    >
      <span
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-md",
          isInverse
            ? "bg-primary-foreground text-primary"
            : "bg-primary text-primary-foreground",
        )}
      >
        <ShieldCheck className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="text-sm font-semibold tracking-tight">
        {APP_STRINGS.productName}
      </span>
    </Link>
  );
}
