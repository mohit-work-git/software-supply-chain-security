import { useEffect } from "react";
import { APP_STRINGS } from "@/app/config/strings";

export function useDocumentTitle(pageTitle: string) {
  useEffect(() => {
    document.title = `${pageTitle} — ${APP_STRINGS.productName}`;
  }, [pageTitle]);
}
