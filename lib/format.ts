export const sn = (y: number) => `${y}-${String(y + 1).slice(2)}`;
export const metres = (x: number, y: number) => Math.hypot(x, y) * 0.03048;
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export const bare = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const key = (s: string) => bare(s.replace(/\s+(Jr\.?|Sr\.?|II|III|IV)$/, "")).replace(/[^a-z]/g, "");
export const slug = (s: string) => bare(s).replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");
export const surname = (s: string) => s.split(" ").slice(1).join(" ") || s;
export const initials = (s: string) => s.split(/[\s-]+/).filter((w) => !/^(Jr\.?|Sr\.?|II|III|IV)$/.test(w)).map((w) => w[0]).filter((_, i, a) => i === 0 || i === a.length - 1).join("");
