import { PageHeader } from "../components/PageHeader";
import { HealthCard } from "../features/health/HealthCard";
import { AiQueryCard } from "../features/tools/AiQueryCard";
import { ProfileCard } from "../features/tools/ProfileCard";

type ToolsPageProps = {
  token: string;
  onAccountDeleted: () => void;
};

export function ToolsPage({ token, onAccountDeleted }: ToolsPageProps) {
  return (
    <section className="stack">
      <PageHeader
        kicker="Assistant"
        title="Chat"
        description="Ask about packages and open findings. Account and API status stay below."
      />
      <AiQueryCard token={token} />
      <div className="split-grid">
        <HealthCard />
        <ProfileCard token={token} onAccountDeleted={onAccountDeleted} />
      </div>
    </section>
  );
}
