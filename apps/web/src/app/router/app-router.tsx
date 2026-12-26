import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { AccountLayout } from "@/app/layouts/account-layout";
import { AuthLayout } from "@/app/layouts/auth-layout";
import { PageLoading } from "@/components/shared/page-loading";
import { RedirectIfAuthenticated } from "@/features/authentication/components/redirect-if-authenticated";
import { RequireAuth } from "@/features/authentication/components/require-auth";
import { Home } from "@/pages/home/home.tsx";
import { NotFound } from "@/pages/notFound/notFound.tsx";
import { SessionExpiryRedirect } from "./session-expiry-redirect";

const Login = lazy(() =>
  import("@/pages/auth/login/login.tsx").then((module) => ({
    default: module.Login,
  })),
);
const Register = lazy(() =>
  import("@/pages/auth/register/register.tsx").then((module) => ({
    default: module.Register,
  })),
);
const ForgotPassword = lazy(() =>
  import("@/pages/auth/forgotPassword/forgotPassword.tsx").then((module) => ({
    default: module.ForgotPassword,
  })),
);
const ResetPassword = lazy(() =>
  import("@/pages/auth/resetPassword/resetPassword.tsx").then((module) => ({
    default: module.ResetPassword,
  })),
);
const SessionExpired = lazy(() =>
  import("@/pages/auth/sessionExpired/sessionExpired.tsx").then((module) => ({
    default: module.SessionExpired,
  })),
);
const Account = lazy(() =>
  import("@/pages/account/account/account.tsx").then((module) => ({
    default: module.Account,
  })),
);

export function AppRouter() {
  return (
    <>
      <SessionExpiryRedirect />
      <Suspense fallback={<PageLoading />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route element={<RedirectIfAuthenticated />}>
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/session-expired" element={<SessionExpired />} />
            </Route>
          </Route>
          <Route element={<RequireAuth />}>
            <Route element={<AccountLayout />}>
              <Route path="/account" element={<Account />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </>
  );
}
