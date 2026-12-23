import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { MetricStrip } from "../components/MetricStrip";
import { PageHeader } from "../components/PageHeader";
import { StatusBanner } from "../components/StatusBanner";
import { JoinProjectCard } from "../features/projects/JoinProjectCard";
import { ProjectListCard } from "../features/projects/ProjectListCard";
import { useProjects } from "../features/projects/use-projects";

type ProjectsPageProps = {
  token: string;
  onOpenProject: (projectId: string) => void;
  onCreateProject: () => void;
};

export function ProjectsPage({
  token,
  onOpenProject,
  onCreateProject,
}: ProjectsPageProps) {
  const { projects, loadError, isLoading, reload } = useProjects(token);
  const archivedCount = projects.filter((project) => project.archived).length;

  return (
    <section className="stack">
      <PageHeader
        kicker="Workspace"
        title="Projects"
        description="Open a project to review findings, dependencies, members, and history."
        actions={<Button onClick={onCreateProject}>New project</Button>}
      />
      <MetricStrip
        items={[
          { label: "Projects", value: String(projects.length), tone: "deps" },
          { label: "Active", value: String(projects.length - archivedCount), tone: "members" },
          { label: "Archived", value: String(archivedCount), tone: "alerts" },
        ]}
      />
      <ProjectListCard
        projects={projects}
        isLoading={isLoading}
        onOpenProject={onOpenProject}
      />
      <Card
        title="Join a project"
        description="Use an invite key from a project owner."
      >
        <JoinProjectCard token={token} onJoined={reload} />
      </Card>
      <StatusBanner message={loadError} tone="error" />
    </section>
  );
}
