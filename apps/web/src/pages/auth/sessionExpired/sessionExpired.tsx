import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SESSION_EXPIRED_LOGIN_PATH } from "./sessionExpired.ts";
import { SESSION_EXPIRED_STRINGS } from "./sessionExpiredConstants.ts";
import { sessionExpiredStyles } from "./sessionExpiredStyles.ts";

export function SessionExpired() {
  return (
    <Card>
      <h1 className={sessionExpiredStyles.title}>{SESSION_EXPIRED_STRINGS.title}</h1>
      <p className={sessionExpiredStyles.description}>
        {SESSION_EXPIRED_STRINGS.description}
      </p>
      <Button asChild className={sessionExpiredStyles.action}>
        <Link to={SESSION_EXPIRED_LOGIN_PATH}>{SESSION_EXPIRED_STRINGS.action}</Link>
      </Button>
    </Card>
  );
}
