import { DependencyScope, type DependencyDto } from "@sscs/shared";
import { Badge } from "../../components/Badge";
import { Card } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";
import { scopeLabel } from "../../lib/labels";

type DependencyListCardProps = {
  dependencies: DependencyDto[];
};

export function DependencyListCard({ dependencies }: DependencyListCardProps) {
  return (
    <Card title="Dependencies">
      {dependencies.length === 0 ? (
        <EmptyState message="No dependencies yet. Upload a package.json to add them." />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Package</th>
                <th>Scope</th>
                <th>Declared</th>
                <th>Resolved</th>
              </tr>
            </thead>
            <tbody>
              {dependencies.map((dependency) => (
                <tr key={dependency.id}>
                  <td data-label="Package">
                    <strong>{dependency.packageName}</strong>
                  </td>
                  <td data-label="Scope">
                    <Badge
                      tone={dependency.scope === DependencyScope.PROD ? "warning" : "neutral"}
                    >
                      {scopeLabel(dependency.scope)}
                    </Badge>
                  </td>
                  <td data-label="Declared">{dependency.declaredRange}</td>
                  <td data-label="Resolved">{dependency.resolvedVersion ?? "Unresolved"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
