import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { NOT_FOUND_HOME_PATH } from "./notFound.ts";
import { NOT_FOUND_STRINGS } from "./notFoundConstants.ts";
import { notFoundStyles } from "./notFoundStyles.ts";

export function NotFound() {
  return (
    <div className={notFoundStyles.page}>
      <Card className={notFoundStyles.card}>
        <h1 className={notFoundStyles.title}>{NOT_FOUND_STRINGS.title}</h1>
        <p className={notFoundStyles.description}>{NOT_FOUND_STRINGS.description}</p>
        <Button asChild className={notFoundStyles.action}>
          <Link to={NOT_FOUND_HOME_PATH}>{NOT_FOUND_STRINGS.action}</Link>
        </Button>
      </Card>
    </div>
  );
}
