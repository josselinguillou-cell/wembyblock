"use client";
import { Site } from "@/components/site/Site";
import { useNextSpursGame } from "@/hooks/useNextSpursGame";
import { useWembyData } from "@/hooks/useWembyData";
import type { SiteConfig, Summary } from "@/lib/types";

export default function Home({ summary, config }: { summary: Summary; config: SiteConfig }) {
  const { data, error } = useWembyData();
  const { game, source } = useNextSpursGame(data?.schedule);
  return <Site data={data} error={error} summary={summary} config={config} api={source === "api" ? game : null} />;
}
