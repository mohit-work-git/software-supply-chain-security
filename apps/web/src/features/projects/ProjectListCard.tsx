import type { ProjectDto } from "@sscs/shared";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";
import { LoadingState } from "../../components/LoadingState";
import { formatTimestamp, permissionLabel, permissionTone } from "../../lib/labels";

type ProjectListCardProps = {
  projects: ProjectDto[];
  isLoading: boolean;
  onOpenProject: (projectId: string) => void;
};

export function ProjectListCard({
  projects,
  isLoading,
  onOpenProject,
}: ProjectListCardProps) {
  return (
    <Card title="Your projects">
      {isLoading ? <LoadingState message="Loading projects…" /> : null}
      {!isLoading && projects.length === 0 ? (
        <EmptyState message="No projects yet. Create a project and upload its package.json." />
      ) : null}
      {!isLoading && projects.length > 0 ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Project</th>
                <th>Access</th>
                <th>Ecosystem</th>
                <th>Updated</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {projects.map((project) => (
                <tr key={project.id}>
                  <td data-label="Project">
                    <button
                      type="button"
                      className="table-link"
                      onClick={() => onOpenProject(project.id)}
                    >
                      {project.name}
                    </button>
                    {project.archived ? <Badge>Archived</Badge> : null}
                  </td>
                  <td data-label="Access">
                    <span
                      className={`permission-chip ${permissionTone(project.contributorPackagePermission)}`}
                    >
                      {permissionLabel(project.contributorPackagePermission)}
                    </span>
                  </td>
                  <td data-label="Ecosystem">{project.ecosystem}</td>
                  <td data-label="Updated">{formatTimestamp(project.updatedAt)}</td>
                  <td className="cell-actions">
                    <Button
                      variant="secondary"
                      onClick={() => onOpenProject(project.id)}
                    >
                      Open
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </Card>
  );
}
