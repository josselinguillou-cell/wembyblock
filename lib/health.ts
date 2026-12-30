// Sans dépendance : lu aussi par scripts/, hors de Next.
export type Health = "ok" | "q" | "out";
const usDay = (iso: string) => new Date(Date.parse(iso) - 6 * 36e5).toISOString().slice(0, 10);
const plus = (d: string, n: number) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
export function health(b: [string, string, ...unknown[]] | undefined, kickoff: string): Health {
  if (!b?.[0]) return "ok";
  const d = usDay(kickoff);
  return b[0] === "O" ? (d < b[1] ? "out" : d < plus(b[1], 4) ? "q" : "ok") : d <= plus(b[1], 2) ? "q" : "ok";
}
