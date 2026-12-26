import { useLocation } from "react-router-dom";
import { APP_ROUTES } from "@/app/config/routes";
import { APP_STRINGS } from "@/app/config/strings";
import { useDocumentTitle } from "@/lib/document-title";
import { ACCOUNT_STRINGS } from "@/pages/account/account/accountConstants";
import { FORGOT_PASSWORD_STRINGS } from "@/pages/auth/forgotPassword/forgotPasswordConstants";
import { LOGIN_STRINGS } from "@/pages/auth/login/loginConstants";
import { REGISTER_STRINGS } from "@/pages/auth/register/registerConstants";
import { RESET_PASSWORD_STRINGS } from "@/pages/auth/resetPassword/resetPasswordConstants";
import { SESSION_EXPIRED_STRINGS } from "@/pages/auth/sessionExpired/sessionExpiredConstants";
import { INBOX_STRINGS } from "@/pages/inbox/inbox/inboxConstants";
import { NOT_FOUND_STRINGS } from "@/pages/notFound/notFoundConstants";
import { CREATE_PROJECT_STRINGS } from "@/pages/projects/createProject/createProjectConstants";
import { IMPORT_PROJECT_STRINGS } from "@/pages/projects/importProject/importProjectConstants";
import { JOIN_PROJECT_STRINGS } from "@/pages/projects/joinProject/joinProjectConstants";
import { PROJECT_LIST_STRINGS } from "@/pages/projects/projectList/projectListConstants";

const ROUTE_TITLES: Record<string, string> = {
  [APP_ROUTES.home]: APP_STRINGS.productName,
  [APP_ROUTES.login]: LOGIN_STRINGS.title,
  [APP_ROUTES.register]: REGISTER_STRINGS.title,
  [APP_ROUTES.forgotPassword]: FORGOT_PASSWORD_STRINGS.title,
  [APP_ROUTES.resetPassword]: RESET_PASSWORD_STRINGS.title,
  [APP_ROUTES.sessionExpired]: SESSION_EXPIRED_STRINGS.title,
  [APP_ROUTES.projects]: PROJECT_LIST_STRINGS.title,
  [APP_ROUTES.createProject]: CREATE_PROJECT_STRINGS.title,
  [APP_ROUTES.importProject]: IMPORT_PROJECT_STRINGS.title,
  [APP_ROUTES.joinProject]: JOIN_PROJECT_STRINGS.title,
  [APP_ROUTES.inbox]: INBOX_STRINGS.title,
  [APP_ROUTES.account]: ACCOUNT_STRINGS.title,
};

export function RouteDocumentTitle() {
  const { pathname } = useLocation();
  useDocumentTitle(titleForPath(pathname));
  return null;
}

function titleForPath(pathname: string): string {
  if (ROUTE_TITLES[pathname]) {
    return ROUTE_TITLES[pathname];
  }
  if (pathname.startsWith(`${APP_ROUTES.projects}/`)) {
    return PROJECT_LIST_STRINGS.title;
  }
  return NOT_FOUND_STRINGS.title;
}
