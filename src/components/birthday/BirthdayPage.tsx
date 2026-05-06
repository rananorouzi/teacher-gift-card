import { useMemo } from "react";
import { useWallMessages } from "../../hooks/useWallMessages";
import { getBirthdayStats } from "../../lib/birthdayStats";
import { HeroSection } from "./HeroSection";
import { MessageForm } from "./MessageForm";
import { MessageWall } from "./MessageWall";
import { PageShell } from "./PageShell";
import { SiteFooter } from "./SiteFooter";
import { StatsSection } from "./StatsSection";

export function BirthdayPage() {
  const { messages, loading, error, refresh } = useWallMessages();
  const stats = useMemo(() => getBirthdayStats(messages.length, loading), [messages.length, loading]);

  return (
    <PageShell>
      <HeroSection />
      <StatsSection stats={stats} />
      <section className="grid gap-10 lg:grid-cols-5 lg:items-stretch">
        <MessageWall messages={messages} loading={loading} error={error} onRefresh={refresh} />
        <MessageForm onPosted={refresh} />
      </section>
      <SiteFooter />
    </PageShell>
  );
}
