import { ACTION_STRINGS, FIELD_STRINGS } from "@/app/config/strings";
import { PasswordField } from "@/components/shared/password-field";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { SessionLoading } from "@/features/authentication/components/session-loading";
import { useAccount } from "./account.ts";
import { ACCOUNT_STRINGS } from "./accountConstants.ts";
import { accountStyles } from "./accountStyles.ts";

export function Account() {
  const account = useAccount();

  if (!account.user) {
    return <SessionLoading />;
  }

  return (
    <div className={accountStyles.page}>
      <div>
        <h1 className={accountStyles.title}>{ACCOUNT_STRINGS.title}</h1>
        <p className={accountStyles.description}>{ACCOUNT_STRINGS.description}</p>
      </div>
      <Card>
        <h2 className={accountStyles.sectionTitle}>{ACCOUNT_STRINGS.profile}</h2>
        <dl className={accountStyles.profileList}>
          <div>
            <dt className={accountStyles.muted}>{FIELD_STRINGS.name}</dt>
            <dd className={accountStyles.value}>{account.user.name}</dd>
          </div>
          <div>
            <dt className={accountStyles.muted}>{FIELD_STRINGS.email}</dt>
            <dd className={accountStyles.value}>{account.user.email}</dd>
          </div>
        </dl>
        <Button
          className={accountStyles.signOut}
          variant="outline"
          disabled={account.isSigningOut}
          onClick={() => void account.signOut()}
        >
          {account.isSigningOut ? (
            <>
              <Spinner label={ACCOUNT_STRINGS.signingOut} />
              {ACCOUNT_STRINGS.signingOutProgress}
            </>
          ) : (
            ACTION_STRINGS.signOut
          )}
        </Button>
      </Card>
      <Dialog open={account.isDeleteOpen} onOpenChange={account.setIsDeleteOpen}>
        <Card>
          <h2 className={accountStyles.sectionTitle}>{ACCOUNT_STRINGS.deleteAccount}</h2>
          <p className={accountStyles.deleteHint}>{ACCOUNT_STRINGS.deleteHint}</p>
          <DialogTrigger asChild>
            <Button className={accountStyles.deleteAction} variant="danger">
              {ACCOUNT_STRINGS.deleteAccount}
            </Button>
          </DialogTrigger>
        </Card>
        <DialogContent>
          <DialogTitle>{ACCOUNT_STRINGS.deleteTitle}</DialogTitle>
          <DialogDescription>{ACCOUNT_STRINGS.deleteDescription}</DialogDescription>
          <form
            className={accountStyles.deleteForm}
            onSubmit={account.deleteForm.handleSubmit(account.confirmDelete)}
            noValidate
          >
            {account.formError ? <Alert tone="danger">{account.formError}</Alert> : null}
            <PasswordField
              id="delete-password"
              label={FIELD_STRINGS.password}
              autoComplete="current-password"
              error={account.deleteForm.formState.errors.password?.message}
              registration={account.deleteForm.register("password")}
            />
            <div className={accountStyles.deleteActions}>
              <Button variant="outline" onClick={() => account.setIsDeleteOpen(false)}>
                {ACTION_STRINGS.cancel}
              </Button>
              <Button
                type="submit"
                variant="danger"
                disabled={account.deleteForm.formState.isSubmitting}
              >
                {account.deleteForm.formState.isSubmitting ? (
                  <>
                    <Spinner label={ACCOUNT_STRINGS.deletingAccount} />
                    {ACCOUNT_STRINGS.deleting}
                  </>
                ) : (
                  ACCOUNT_STRINGS.deletePermanently
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
