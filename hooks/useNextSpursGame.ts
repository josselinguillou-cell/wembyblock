"use client";
import { useEffect, useMemo, useState } from "react";
import type { NextGame, ScheduleRow } from "@/lib/types";

const SPURS_ID = 27;
const API = "/api/next-game"; // route serveur : la clé BALLDONTLIE n'est jamais envoyée au navigateur
const REFRESH_MS = 10 * 60 * 1000;
const GAME_MS = 2.6 * 60 * 60 * 1000;

interface BdlTeam { id: number; abbreviation: string; full_name: string; city: string }
interface BdlGame {
  datetime?: string | null;
  status: string;
  status_state?: string;
  postponed?: boolean;
  home_team: BdlTeam;
  visitor_team: BdlTeam;
}

const toParis = (iso: string) =>
  new Date(iso).toLocaleString("fr-FR", { timeZone: "Europe/Paris", dateStyle: "medium", timeStyle: "short" });

function fromLocal(schedule: ScheduleRow[]): NextGame | null {
  const row = schedule.find((g) => Date.parse(g[0]) + GAME_MS > Date.now());
  return row ? { date: row[0], opponent: row[1], home: !!row[2], venue: row[3], kickoffParis: toParis(row[0]) } : null;
}

function fromApi(games: BdlGame[], schedule: ScheduleRow[]): NextGame | null {
  const start = (g: BdlGame) => Date.parse(g.datetime ?? "");
  const g = games
    .filter((x) => x.status !== "Final" && x.status_state !== "final" && !["postponed", "canceled"].includes(x.status_state ?? "") && !x.postponed && !Number.isNaN(start(x)))
    .filter((x) => x.home_team.id === SPURS_ID || x.visitor_team.id === SPURS_ID)
    .sort((a, b) => start(a) - start(b))[0];
  if (!g) return null;
  const home = g.home_team.id === SPURS_ID;
  const opponent = (home ? g.visitor_team : g.home_team).abbreviation;
  const date = new Date(start(g)).toISOString();
  // L'API ne donne pas la salle : on la reprend du calendrier local quand le match y figure.
  const row = schedule.find((r) => r[1] === opponent && Math.abs(Date.parse(r[0]) - start(g)) < 24 * 36e5);
  const venue = row?.[3] ?? (home ? "Frost Bank Center, San Antonio" : g.home_team.city);
  return { date, opponent, home, venue, kickoffParis: toParis(date) };
}

export function useNextSpursGame(schedule: ScheduleRow[] | undefined) {
  const [live, setLive] = useState<NextGame | null>(null);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!schedule) return;
    let ac: AbortController | undefined;
    let stopped = false;
    const stop = () => clearInterval(id);

    const load = async () => {
      ac?.abort();
      const current = (ac = new AbortController());
      const timeout = setTimeout(() => current.abort(), 8000);
      try {
        const r = await fetch(API, { signal: current.signal });
        if (r.status === 503) return stop(); // aucune clé configurée : calendrier local
        if (!r.ok) throw new Error(`Prochain match : HTTP ${r.status}`);
        const next = fromApi((await r.json()).data ?? [], schedule);
        if (!stopped && ac === current) {
          setLive(next);
          setError(null);
        }
      } catch (e) {
        if (!stopped && ac === current) {
          setLive(null); // retour au calendrier local
          setError(e as Error);
        }
      } finally {
        clearTimeout(timeout);
      }
    };

    const id = setInterval(load, REFRESH_MS);
    load();
    return () => {
      stopped = true;
      stop();
      ac?.abort();
    };
  }, [schedule]);

  const local = useMemo(() => (schedule ? fromLocal(schedule) : null), [schedule]);
  return { game: live ?? local, source: live ? ("api" as const) : ("local" as const), error };
}
