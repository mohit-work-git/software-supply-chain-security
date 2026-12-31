import { APP_STRINGS } from "@/app/config/strings";
import { AppLoader } from "@/components/shared/app-loader";

export function SessionLoading() {
  return <AppLoader message={APP_STRINGS.checkingSession} />;
}
