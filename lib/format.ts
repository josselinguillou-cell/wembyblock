export const fr = (n: number, d = 0) => n.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });
export const pl = (n: number, w: string) => `${fr(n)} ${w}${n > 1 ? "s" : ""}`;
export const sn = (y: number) => `${y}-${String(y + 1).slice(2)}`;
export const day = (s: string, o: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) =>
  new Date(`${s}T12:00:00Z`).toLocaleDateString("fr-FR", { ...o, timeZone: "UTC" });
export const longDay = (s: string) => day(s, { day: "numeric", month: "long", year: "numeric" });
export const ord = (n: number) => (n === 1 ? "1er" : `${n}e`);
export const quarter = (q: number) => (q > 4 ? "Prolongation" : `${ord(q)} quart-temps`);
export const metres = (x: number, y: number) => Math.hypot(x, y) * 0.03048;
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export const bare = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const key = (s: string) => bare(s.replace(/\s+(Jr\.?|Sr\.?|II|III|IV)$/, "")).replace(/[^a-z]/g, "");
export const slug = (s: string) => bare(s).replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");
export const surname = (s: string) => s.split(" ").slice(1).join(" ") || s;
export const initials = (s: string) => s.split(/[\s-]+/).filter((w) => !/^(Jr\.?|Sr\.?|II|III|IV)$/.test(w)).map((w) => w[0]).filter((_, i, a) => i === 0 || i === a.length - 1).join("");
export const POS: Record<string, string> = { G: "Arrière", F: "Ailier", C: "Pivot" };
export const POSF: Record<string, string> = { PG: "Meneur", SG: "Arrière", SF: "Ailier", PF: "Ailier fort", C: "Pivot", "G/F": "Arrière-ailier" };
