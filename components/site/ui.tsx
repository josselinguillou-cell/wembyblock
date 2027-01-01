"use client";
import { type HTMLMotionProps, motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { Share2 } from "lucide-react";
import { type PointerEvent as ReactPointerEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";
import type { SeasonFilter } from "@/lib/stats";
import type { Card } from "@/lib/share";
import { initials, key, slug } from "@/lib/format";
import ids from "@/lib/nbaIds.json";
import { useDash } from "./context";
import { useI18n } from "./i18n";

export const EASE = [0.2, 0.7, 0.2, 1] as const;

export function Segmented<T extends string | number>({ value, onChange, options, label, full }: { value: T; onChange: (v: T) => void; options: [T, string][]; label: string; full?: boolean }) {
  const id = useId();
  return (
    <div role="group" aria-label={label} className={`card flex max-w-full gap-0.5 overflow-x-auto p-1 [scrollbar-width:none] ${full ? "w-full" : "w-fit"}`}>
      {options.map(([v, l]) => (
        <button key={v} aria-pressed={v === value} onClick={() => onChange(v)} className={`relative min-h-10 flex-auto shrink-0 rounded-lg px-3 text-sm font-medium whitespace-nowrap transition-colors duration-200 max-sm:px-2 max-sm:text-[13px] ${v === value ? "text-bg" : "text-mut hover:text-ink"}`}>
          {v === value && <motion.span layoutId={id} className="absolute inset-0 rounded-lg bg-accent" transition={{ duration: 0.25, ease: EASE }} />}
          <span className="relative">{l}</span>
        </button>
      ))}
    </div>
  );
}

export function SeasonPicker() {
  const { d, season, setSeason } = useDash(), { tr } = useI18n();
  return <Segmented<SeasonFilter> label={tr("common.season")} value={season} onChange={setSeason} options={[["all", tr("common.career")], ...d.seasons.map((s): [SeasonFilter, string] => [s.annee, s.season])]} />;
}

export function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return <button aria-pressed={on} onClick={onClick} className={`btn ${on ? "border-accent! bg-accent text-bg" : "bg-card text-mut hover:text-ink"}`}>{children}</button>;
}

export function Select({ value, onChange, options, label }: { value: string; onChange: (v: string) => void; options: [string, string][]; label: string }) {
  return <select aria-label={label} className="field" value={value} onChange={(e) => onChange(e.target.value)}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>;
}

/** Jauge horizontale ; largeur en pourcentage */
export function Bar({ pct, color = "var(--accent)", className = "" }: { pct: number; color?: string; className?: string }) {
  return (
    <span className={`block h-2 overflow-hidden rounded bg-line ${className}`}>
      <motion.span className="block h-full origin-left rounded" style={{ background: color, width: "100%" }} initial={{ scaleX: 0 }} animate={{ scaleX: Math.min(1, pct / 100) }} transition={{ duration: 0.3, ease: EASE }} />
    </span>
  );
}

/** Adresse du portrait ; null si le modèle demande un identifiant NBA inconnu */
const portraitUrl = (model: string, name: string) => {
  const id = (ids as Record<string, number>)[key(name)];
  return !model || (model.includes("{id}") && !id) ? null : model.replace("{id}", String(id)).replace("{slug}", slug(name));
};

/** Portrait détouré ; les initiales restent visibles tant que l'image manque */
export function Face({ name, model, size, cut }: { name: string; model: string; size: number; cut?: boolean }) {
  const [state, set] = useState<"wait" | "ok" | "ko">("wait"), img = useRef<HTMLImageElement>(null), url = portraitUrl(model, name);
  // Image déjà en cache : l'événement « load » a pu passer avant l'hydratation.
  useEffect(() => { const i = img.current; if (i?.complete) set(i.naturalWidth ? "ok" : "ko"); }, [url]);
  return (
    <span aria-hidden="true" className={`relative grid shrink-0 place-items-center overflow-hidden font-disp font-medium text-mut ${cut ? "rounded-xl" : "rounded-full border border-line border-t-white/25"} bg-[radial-gradient(circle_at_50%_25%,color-mix(in_srgb,var(--accent)_38%,#0d1016),#0d1016_75%)]`} style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {state !== "ok" && initials(name)}
      {/* Images servies par la NBA ou par l’éditeur du site : pas d’optimisation côté serveur. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url && state !== "ko" && <img key={url} ref={img} src={url} alt="" loading="lazy" decoding="async" className={`absolute inset-0 size-full object-cover object-top transition-opacity duration-300 ${state === "ok" ? "" : "opacity-0"}`} onLoad={() => set("ok")} onError={() => set("ko")} />}
    </span>
  );
}
export function Portrait({ name, size = 44, cut }: { name: string; size?: number; cut?: boolean }) {
  const { config } = useDash();
  return <Face key={name} name={name} model={config.portraits} size={size} cut={cut} />;
}

/** Bouton d'action : léger ressort au survol et au clic */
export const Action = ({ className = "", ...p }: HTMLMotionProps<"button">) => <motion.button className={`btn ${className}`} whileHover={{ scale: 1.045 }} whileTap={{ scale: 0.95 }} transition={{ type: "spring", stiffness: 420, damping: 18 }} {...p} />;

/** Carte qui s'incline vers la souris, avec reflet holographique */
export function Tilt({ className = "", max = 9, children, ...p }: { className?: string; max?: number; children: ReactNode; "data-tip"?: string }) {
  const still = useReducedMotion(), rx = useMotionValue(0), ry = useMotionValue(0), spring = { stiffness: 220, damping: 20 };
  const rotateX = useSpring(rx, spring), rotateY = useSpring(ry, spring);
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (still || e.pointerType !== "mouse") return;
    const b = e.currentTarget.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
    e.currentTarget.style.setProperty("--hx", `${x * 100}%`); e.currentTarget.style.setProperty("--hy", `${y * 100}%`);
    ry.set((x - 0.5) * 2 * max); rx.set((0.5 - y) * 2 * max);
  };
  return <motion.div {...p} className={`card holo ${className}`} style={{ rotateX, rotateY, transformPerspective: 900 }} onPointerMove={move} onPointerLeave={() => { rx.set(0); ry.set(0); }}>{children}</motion.div>;
}

export function ShareButton({ card, compact }: { card: () => Card; compact?: string }) {
  const { save } = useDash(), i18n = useI18n(), { tr } = i18n, [state, set] = useState<"" | "busy" | "done" | "failed">(""), t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(t.current), []);
  if (!save) return null;
  const go = async () => {
    if (state === "busy") return; // pas de « disabled » : le bouton garderait mal le focus
    set("busy");
    try {
      const { draw } = await import("@/lib/share");
      const { name, blob } = await draw(card(), i18n);
      await save(name, blob);
      set("done");
    } catch (e) {
      set((e as { code?: string })?.code === "declined" ? "" : "failed");
    }
    t.current = setTimeout(() => set(""), 2500);
  };
  return (
    <button className={compact ? "btn w-11 shrink-0 border-transparent px-0 text-mut hover:text-ink" : "btn"} onClick={(e) => { e.stopPropagation(); go(); }} aria-label={compact ? tr("share.buttonFor", { name: compact }) : undefined}>
      <Share2 size={17} aria-hidden="true" className={compact && state === "done" ? "text-accent" : ""} />
      {compact ? <span className="sr-only" role="status">{state && tr(`share.${state}`)}</span> : <span role="status">{tr(state ? `share.${state}` : "share.button")}</span>}
    </button>
  );
}

/** Fenêtre modale : ouverture, page figée derrière, focus rendu à la fermeture */
export function useModal() {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const root = document.documentElement, from = document.activeElement as HTMLElement | null;
    ref.current!.showModal();
    root.style.overflow = "hidden";
    return () => { root.style.overflow = ""; from?.focus?.({ preventScroll: true }); };
  }, []);
  return ref;
}

/** Petit menu : se ferme au clic en dehors et avec Échap */
export function useMenu<T extends HTMLElement>() {
  const [open, setOpen] = useState(false), box = useRef<T>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => { if (!box.current?.contains(e.target as Node) || (e as KeyboardEvent).key === "Escape") setOpen(false); };
    addEventListener("click", close); addEventListener("keydown", close);
    return () => { removeEventListener("click", close); removeEventListener("keydown", close); };
  }, [open]);
  return [open, setOpen, box] as const;
}

/** Infobulle partagée : tout élément portant data-tip="titre\nligne" */
export function Tip() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const hide = () => { el.style.opacity = "0"; };
    const show = (t: string, x: number, y: number) => {
      const [a, ...b] = t.split("\n"), h = document.createElement("b");
      h.textContent = a; h.className = "block text-sm";
      el.replaceChildren(h, b.join("\n"));
      const w = el.offsetWidth, k = el.offsetHeight;
      el.style.transform = `translate(${Math.max(8, Math.min(innerWidth - w - 8, x - w / 2))}px,${y - k - 14 < 4 ? y + 18 : y - k - 14}px)`;
      el.style.opacity = "1";
    };
    const move = (e: PointerEvent) => {
      const t = (e.target as Element).closest?.<HTMLElement>("[data-tip]");
      if (t) show(t.dataset.tip!, e.clientX, e.clientY); else hide();
    };
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerdown", move);
    window.addEventListener("scroll", hide, { passive: true });
    return () => { document.removeEventListener("pointermove", move); document.removeEventListener("pointerdown", move); window.removeEventListener("scroll", hide); };
  }, []);
  return <div ref={ref} aria-hidden="true" className="pointer-events-none fixed top-0 left-0 z-60 max-w-64 rounded-lg border border-dim bg-bg px-3 py-2 text-[13px] leading-normal whitespace-pre-line text-mut opacity-0 shadow-xl transition-opacity duration-150 [&_b]:text-ink" />;
}

/** Titre de la page */
export const Title = ({ children, sub }: { children: ReactNode; sub?: ReactNode }) => (
  <header><h1 className="text-3xl font-semibold sm:text-4xl">{children}</h1><span aria-hidden="true" className="ruban mt-3" />{sub && <p className="note mt-3">{sub}</p>}</header>
);
export const KV = ({ rows }: { rows: [string, ReactNode][] }) => (
  <dl>{rows.map(([a, b]) => <div key={a} className="flex justify-between gap-4 border-t border-line py-2.5 text-[15px]"><dt className="text-mut">{a}</dt><dd className="num text-right">{b}</dd></div>)}</dl>
);
