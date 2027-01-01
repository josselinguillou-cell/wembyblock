"use client";
import { ChevronUp, Download, FlaskConical, LogOut, Pencil, Play, Plus, Trash2, Undo2, Upload, WandSparkles } from "lucide-react";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { type AdminGame, changed, clockText, type Draft, draftOf, type Edit, fillDraft, type Found, isCustom, readDraft, seconds, type Slot, videoId, videoOf, videoSearch } from "@/lib/adminVideos";
import { type Region, REGIONS, siteOf, type VideoOverrides, watchUrl } from "@/lib/videoSources";
import { applyJobs, type BlockJobs, type JobEdits, jobOf, JOBS } from "@/scripts/lib/blockJobs.mjs";
import { applyEdits, stringifyOverrides } from "@/scripts/lib/videoOverrides.mjs";
import { Login } from "./Login";
import { SourceField } from "./SourceField";

const NAMES = { fr: "France", us: "Chaîne NBA américaine, bloquée en Europe", en: "Anglais, lisible en Europe", es: "Espagne, Amérique latine", pt: "Brésil, Portugal", zh: "Chine, Taïwan", ja: "Japon" };
const LEAD = 5;
const FILTERS = [["all", "Tous"], ["todo", "À compléter"], ["done", "Avec vidéo"]] as const;
const day = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
interface Loaded { overrides: VideoOverrides; jobs: BlockJobs; games: AdminGame[]; canSave: boolean; warning: string }
/** Choix du menu « Job d'été » : tous les matchs, les contres à classer, ou ceux d'un job */
const ALL = "", NONE = "none";
const when = (b: { quarter: number | null; clock: string | null }) => (b.quarter ? `${b.quarter > 4 ? `P${b.quarter - 4}` : `QT${b.quarter}`} ${b.clock}` : "non détaillé");
const victim = (b: { id: string; victimName: string | null }) => b.victimName ?? `${b.id.replace("palier-", "")}e contre en carrière`;
type Notice = { ok: boolean; text: string; url?: string };

function TimeCell({ value, label, video, onChange }: { value: string; label: string; video: string | null; onChange: (v: string) => void }) {
  const s = seconds(value), bad = !!value.trim() && s === null, small = "grid h-9 shrink-0 place-items-center rounded-md border border-line px-1.5 text-xs text-mut hover:border-dim hover:text-ink disabled:opacity-35";
  return (
    <div>
      <div className="flex items-center gap-1">
        <input aria-label={label} aria-invalid={bad} inputMode="numeric" autoComplete="off" placeholder="s" className={`num h-9 w-16 rounded-md border bg-bg px-2 text-sm ${bad ? "border-rose" : "border-line"}`} value={value} onChange={(e) => onChange(e.target.value)} onBlur={() => { if (s !== null && String(s) !== value) onChange(String(s)); }} />
        <button type="button" className={small} disabled={s === null} aria-label={`${label} : décaler de moins ${LEAD} secondes`} title="Décaler -5s : à utiliser si vous avez collé l'instant exact du contre" onClick={() => onChange(String(Math.max(0, s! - LEAD)))}>-5s</button>
        {video && s !== null && <a className={small} href={watchUrl(video, s)} target="_blank" rel="noopener noreferrer" aria-label={`${label} : vérifier sur ${siteOf(video)}`}><Play size={13} aria-hidden="true" /></a>}
      </div>
      <span className={`mt-0.5 block h-4 text-[11px] ${bad ? "text-rose" : "text-mut"}`}>{bad ? "83 ou 1:23" : s !== null ? clockText(s) : ""}</span>
    </div>
  );
}

export function Editor() {
  const [data, setData] = useState<Loaded | null>(null), [drafts, setDrafts] = useState<Record<string, Draft>>({}), [picked, setPicked] = useState(""), [search, setSearch] = useState(""), [filter, setFilter] = useState<(typeof FILTERS)[number][0]>("all");
  const [jobEdits, setJobEdits] = useState<JobEdits>({}), [job, setJob] = useState(ALL), [target, setTarget] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null), [busy, setBusy] = useState(false), [expired, setExpired] = useState(false);
  const [unfolded, setUnfolded] = useState<string[]>([]), [finding, setFinding] = useState(""), [report, setReport] = useState<{ key: string; lines: string[] } | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/admin/save-videos", { cache: "no-store" });
      if (r.status === 401) return setExpired(true);
      const x = await r.json();
      if (!r.ok) throw new Error(x.error);
      setData(x);
      setPicked((k) => k || x.games[0]?.key || "");
    } catch (e) {
      setNotice({ ok: false, text: e instanceof Error && e.message ? e.message : "Chargement impossible." });
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const dirtyVideos = useMemo(() => Object.keys(drafts).filter((k) => data && changed(data.overrides[k], drafts[k])), [data, drafts]);
  const jobs = useMemo(() => (data ? applyJobs(data.jobs, jobEdits, data.overrides) : {}), [data, jobEdits]);
  const dirtyJobs = useMemo(() => Object.keys(jobEdits).filter((k) => data?.overrides[k].blocks.some((b) => jobOf(jobs[k], b) !== jobOf(data.jobs[k], b))), [data, jobs, jobEdits]);
  const dirty = useMemo(() => [...new Set([...dirtyVideos, ...dirtyJobs])], [dirtyVideos, dirtyJobs]);
  // Contre choisi dans la liste d'un job : on l'amène à l'écran.
  useEffect(() => { if (target) document.getElementById(`contre-${target}`)?.scrollIntoView({ block: "center" }); }, [target, picked]);
  useEffect(() => {
    if (!dirty.length) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty.length]);

  if (expired && !data) return <main className="grid min-h-dvh place-items-center p-4"><Login /></main>;
  if (!data) return <main className="grid min-h-dvh place-items-center p-4 text-mut" role="status">{notice ? <span>{notice.text} <button className="btn ml-2" onClick={() => { setNotice(null); void load(); }}>Réessayer</button></span> : "Chargement…"}</main>;

  const saved = (k: string) => data.overrides[k], draft = (k: string) => drafts[k] ?? draftOf(saved(k));
  const hasVideo = (k: string) => { const d = draft(k); return REGIONS.some((r) => videoId(d.sources[r], r) || Object.values(d.custom).some((c) => videoId(c[r], r))); };
  const words = search.trim().toLowerCase(), done = data.games.filter((g) => hasVideo(g.key)).length;
  const shown = data.games.filter((g) => filter === "all" || hasVideo(g.key) === (filter === "done")), matches = (g: AdminGame, more = "") => !words || `${g.team} ${g.key} ${day(g.date)} ${more}`.toLowerCase().includes(words);
  const list = shown.filter((g) => matches(g));
  const everyBlock = data.games.flatMap((g) => saved(g.key).blocks.map((b) => jobOf(jobs[g.key], b))), count = (id: string) => everyBlock.filter((x) => x === id).length;
  const sorted = job === ALL ? [] : shown.flatMap((g) => saved(g.key).blocks.filter((b) => jobOf(jobs[g.key], b) === (job === NONE ? "" : job) && matches(g, victim(b))).map((b) => ({ g, b })));
  const pick = (key: string, id = "") => { setPicked(key); setTarget(id); };
  const chooseJob = (id: string, v: string) => { setNotice(null); setJobEdits((all) => ({ ...all, [picked]: { ...all[picked], [id]: v || null } })); };
  const game = data.games.find((g) => g.key === picked), now = game && draft(picked), blocks = game ? saved(picked).blocks : [];
  const change = (f: (d: Draft) => Draft) => { setNotice(null); setDrafts((all) => ({ ...all, [picked]: f(all[picked] ?? draftOf(saved(picked))) })); };
  const autoFind = async () => {
    if (!game) return;
    const { key, date } = game, before = draft(key);
    setFinding(key);
    setNotice(null);
    setReport(null);
    try {
      const r = await fetch("/api/admin/auto-find-videos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date, opponent: key.slice(11) }) });
      if (r.status === 401) setExpired(true);
      else {
        const x: { videos: Partial<Record<Region, Found>>; error?: string } = await r.json();
        if (!r.ok) throw new Error(x.error);
        const { filled, times } = fillDraft(before, x.videos);
        // Le brouillon est relu au moment d'écrire : une saisie faite pendant la recherche est gardée.
        setDrafts((all) => ({ ...all, [key]: fillDraft(all[key] ?? draftOf(data.overrides[key]), x.videos).draft }));
        setReport({ key, lines: [
          `${filled.length ? `Champs remplis : ${filled.join(", ").toUpperCase()}. Vérifiez les aperçus, puis publiez.` : "Aucun champ rempli."}${times ? ` ${times} départ${times > 1 ? "s" : ""} calé${times > 1 ? "s" : ""} d'après les chapitres.` : ""}`,
          ...REGIONS.flatMap((k) => { const f = x.videos[k]; return !f ? [] : !f.id ? (before.sources[k].trim() && !f.failed ? [] : [`${k.toUpperCase()} : ${f.reason}`]) : before.sources[k].trim() && videoId(before.sources[k], k) !== f.id ? [`${k.toUpperCase()} : votre vidéo est gardée. Autre proposition : ${f.title}. Videz le champ et relancez pour la prendre.`] : []; }),
        ] });
      }
    } catch (e) {
      setNotice({ ok: false, text: e instanceof Error && !(e instanceof TypeError || e instanceof SyntaxError) && e.message ? e.message : "La détection n'a pas répondu. Réessayez dans un instant." });
    }
    setFinding("");
  };
  const setTime = (id: string, slot: Slot, v: string) => change((d) => ({ ...d, times: { ...d.times, [id]: { ...d.times[id], [slot]: v } } }));
  const setCustom = (id: string, own: Partial<Record<Region, string>>) => change((d) => ({ ...d, custom: { ...d.custom, [id]: { ...d.custom[id], ...own } } }));
  const fold = (id: string) => setUnfolded((all) => (all.includes(id) ? all.filter((x) => x !== id) : [...all, id]));
  /** Vidéo enregistrée pour ce contre dans cette région */
  const before = (id: string, r: Region) => blocks.find((b) => b.id === id)?.customSources?.[r] ?? saved(picked).sources[r];
  /** Régions qui ont une vidéo, du match ou d'un seul contre */
  const active = now ? REGIONS.filter((r) => videoId(now.sources[r], r) || blocks.some((b) => videoOf(now, b.id, r))) : [];

  /** Matchs modifiés, ou null s'il reste une case mal remplie */
  const collect = (): Record<string, Edit> | null => {
    const read = dirtyVideos.map((k) => [k, readDraft(drafts[k])] as const), wrong = read.find(([, x]) => x.errors);
    if (wrong) { setPicked(wrong[0]); setNotice({ ok: false, text: `${wrong[0]} : une case en rouge est mal remplie.` }); return null; }
    return Object.fromEntries(read.map(([k, x]) => [k, x.edit]));
  };
  const publish = async (test = false) => {
    const edits = test ? null : collect();
    if (!test && !edits) return;
    setBusy(true);
    setNotice(null);
    try {
      const r = await fetch("/api/admin/save-videos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(test ? { test } : { edits, jobs: Object.fromEntries(dirtyJobs.map((k) => [k, jobEdits[k]])) }) });
      if (r.status === 401) setExpired(true);
      else {
        const x = await r.json();
        if (!r.ok) setNotice({ ok: false, text: x.error });
        else if (test) setNotice({ ok: true, text: "Test réussi : lecture et écriture sur GitHub. Aucune vidéo n'a changé.", url: x.commit });
        else {
          setData({ ...data, overrides: x.overrides, jobs: x.jobs ?? data.jobs });
          setDrafts({});
          if (!x.jobsError) setJobEdits({});
          setNotice(x.jobsError ? { ok: false, text: x.jobsError, url: x.commit } : x.commit && !dirtyVideos.length ? { ok: true, text: "Tri enregistré. Rien ne change sur le site.", url: x.commit } : x.commit ? { ok: true, text: "Enregistré. Vercel met le site à jour, en général en une à deux minutes.", url: x.commit } : { ok: true, text: "Ces valeurs étaient déjà enregistrées." });
        }
      }
    } catch {
      setNotice({ ok: false, text: "Le serveur ne répond pas. Votre saisie est conservée." });
    }
    setBusy(false);
  };
  const exportJson = () => {
    const edits = collect();
    if (!edits) return;
    const url = URL.createObjectURL(new Blob([stringifyOverrides(applyEdits(data.overrides, edits))], { type: "application/json" })), a = document.createElement("a");
    a.href = url;
    a.download = "video_overrides.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  const logout = async () => {
    if (dirty.length && !confirm("Des modifications ne sont pas publiées. Se déconnecter quand même ?")) return;
    setDrafts({});
    setJobEdits({});
    await fetch("/api/admin/auth", { method: "DELETE" });
    location.reload();
  };

  return (
    <main className="wrap pb-32 max-sm:pb-64">
      <header className="flex items-center justify-between gap-4 py-5">
        <div><h1 className="font-disp text-2xl font-medium uppercase">Gestion des vidéos</h1><p className="note">{done} matchs sur {data.games.length} ont au moins une vidéo.</p></div>
        <button className="btn" onClick={logout}><LogOut size={16} aria-hidden="true" />Quitter</button>
      </header>
      {data.warning && <p role="status" className="mb-4 rounded-lg border border-orange/50 p-3 text-sm text-orange">{data.warning}</p>}
      <div className="grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start">
        <section aria-label="Matchs" className="card p-3 lg:sticky lg:top-4">
          <input type="search" aria-label="Chercher un match" className="field" placeholder={job === ALL ? "Équipe ou date" : "Joueur, équipe ou date"} value={search} onChange={(e) => setSearch(e.target.value)} />
          <div className="mt-2 flex gap-1.5" role="group" aria-label="Filtrer">{FILTERS.map(([k, label]) => <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)} className={`min-h-9 flex-1 rounded-md border px-1.5 text-xs font-medium ${filter === k ? "border-teal text-ink" : "border-line text-mut hover:text-ink"}`}>{label}</button>)}</div>
          <label className="mt-2 flex items-center gap-2 text-xs text-mut"><span className="shrink-0">Job d&apos;été</span>
            <select className="h-9 min-w-0 flex-1 rounded-md border border-line bg-bg px-2 text-sm text-ink" value={job} onChange={(e) => setJob(e.target.value)}>
              <option value={ALL}>Tous les matchs</option>
              <option value={NONE}>À classer ({count("")})</option>
              {JOBS.map(([id, name]) => <option key={id} value={id}>{name} ({count(id)})</option>)}
            </select>
          </label>
          <ul className="mt-2 max-h-64 overflow-y-auto lg:max-h-[calc(100dvh-285px)]">
            {sorted.map(({ g, b }) => (
              <li key={`${g.key}-${b.id}`}><button aria-current={g.key === picked && b.id === target} onClick={() => pick(g.key, b.id)} className={`flex min-h-12 w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm ${g.key === picked && b.id === target ? "bg-teal/15" : "hover:bg-line/60"}`}>
                <span className="min-w-0 flex-1"><span className="block truncate">{victim(b)}</span><span className="block text-xs text-mut">{g.team}, {day(g.date)}, {when(b)}</span></span>
                {dirtyJobs.includes(g.key) && jobOf(jobs[g.key], b) !== jobOf(data.jobs[g.key], b) && <span className="size-2 shrink-0 rounded-full bg-orange" role="img" aria-label="Modifié, non publié" />}
              </button></li>
            ))}
            {job !== ALL && !sorted.length && <li className="p-3 text-sm text-mut">Aucun contre.</li>}
            {job === ALL && list.map((g) => (
              <li key={g.key}><button aria-current={g.key === picked} onClick={() => pick(g.key)} className={`flex min-h-12 w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm ${g.key === picked ? "bg-teal/15" : "hover:bg-line/60"}`}>
                <span role="img" aria-label={hasVideo(g.key) ? "Avec vidéo" : "À compléter"}>{hasVideo(g.key) ? "✅" : "⏳"}</span>
                <span className="min-w-0 flex-1"><span className="block truncate">{g.team}</span><span className="block text-xs text-mut">{day(g.date)}, {g.blocks} contre{g.blocks > 1 ? "s" : ""}</span></span>
                {dirty.includes(g.key) && <span className="size-2 rounded-full bg-orange" role="img" aria-label="Modifié, non publié" />}
              </button></li>
            ))}
            {job === ALL && !list.length && <li className="p-3 text-sm text-mut">Aucun match.</li>}
          </ul>
        </section>

        {game && now && (
          <div className="grid min-w-0 gap-5">
            <section className="card p-4 sm:p-5" aria-labelledby="match">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="match" className="font-disp text-xl font-medium">{game.team}, {day(game.date)}</h2>
                <div className="flex flex-wrap gap-2">
                <button className="btn btn-on min-h-9! px-3! disabled:opacity-45" disabled={!!finding} onClick={autoFind}><WandSparkles size={15} aria-hidden="true" />{finding === picked ? "Recherche en cours…" : "Auto-détecter les 6 vidéos"}</button>
                {dirty.includes(picked) && <button className="btn min-h-9! px-3!" onClick={() => { setDrafts((all) => { const { [picked]: _, ...rest } = all; return rest; }); setJobEdits((all) => { const { [picked]: _, ...rest } = all; return rest; }); }}><Undo2 size={14} aria-hidden="true" />Annuler les modifications</button>}
                </div>
              </div>
              {report?.key === picked && <ul role="status" className="mt-3 grid gap-1 rounded-lg border border-line p-3 text-sm text-mut">{report.lines.map((l, i) => <li key={l} className={i ? "" : "text-ink"}>{l}</li>)}</ul>}
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {REGIONS.map((r) => <SourceField key={`${picked}-${r}`} region={r} name={NAMES[r]} value={now.sources[r]} stale={(saved(picked).sources[r] ?? "") !== now.sources[r] && !!videoId(now.sources[r], r) && blocks.some((b) => b.startTimes[r] != null && !now.custom[b.id][r].trim()) ? `La vidéo a changé : vérifiez les départs ${r.toUpperCase()} ci-dessous.` : ""} search={{ ...videoSearch(r, game.team, game.date), hint: `Match du ${day(game.date)} (date américaine) : le résumé est en général en ligne le lendemain` }} onChange={(v) => change((d) => ({ ...d, sources: { ...d.sources, [r]: v } }))} />)}
              </div>
            </section>

            <section className="card p-4 sm:p-5" aria-labelledby="contres">
              <h2 id="contres" className="font-disp text-xl font-medium">Contres du match</h2>
              {!blocks.length ? <p className="note mt-2">{game.blocks ? `Le détail de ces ${game.blocks} contres n'est pas encore importé` : game.played ? "Wembanyama n'a réussi aucun contre dans ce match" : "Les statistiques de ce match ne sont pas encore importées"} : vous pouvez déjà associer les vidéos du match.</p> : !active.length ? <p className="note mt-2">Ajoutez une vidéo du match, ou une vidéo dédiée à un contre, pour saisir les départs.</p> : (
                <p className="note mt-2">Départ de la vidéo en secondes, ou 1:23. Si vous collez l&apos;instant exact du contre, cliquez sur -5s. La colonne Secours sert aux flux laissés vides. Si un contre ne figure pas dans la vidéo du match, donnez-lui une vidéo dédiée : ses départs valent alors pour elle.</p>
              )}
              {blocks.length > 0 && (
                <div className="@container mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="text-xs text-mut"><tr><th className="py-2 pr-4 font-medium">Joueur contré</th><th className="pr-4 font-medium">Moment</th><th className="pr-4 font-medium">Job d&apos;été</th>{active.map((r) => <th key={r} className="pr-3 font-mono font-medium uppercase text-teal">{r}</th>)}{active.length > 0 && <th className="font-medium">Secours</th>}</tr></thead>
                    <tbody>{blocks.map((b) => {
                      const who = victim(b), own = jobOf(jobs[picked], b);
                      const custom = isCustom(now, b.id), filled = REGIONS.some((r) => now.custom[b.id][r].trim()), open = unfolded.includes(b.id), panel = `dediee-${b.id.replace(/\W/g, "-")}`;
                      return (
                        <Fragment key={b.id}>
                          <tr id={`contre-${b.id}`} className={`border-t border-line align-top ${b.id === target ? "bg-teal/10" : ""}`}>
                            <td className="min-w-44 py-3 pr-4">
                              {who}
                              <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                                {custom && <span className="rounded-full border border-teal/50 bg-teal/10 px-2 py-0.5 text-[11px] whitespace-nowrap text-teal">Vidéo personnalisée</span>}
                                <button type="button" aria-expanded={open} aria-controls={panel} aria-label={`${open ? "Replier la vidéo dédiée" : filled ? "Modifier la vidéo dédiée" : "Ajouter une vidéo dédiée"} : ${who}`} onClick={() => fold(b.id)} className="-ml-1 inline-flex min-h-8 items-center gap-1 rounded-md px-1 text-xs whitespace-nowrap text-mut hover:text-ink">
                                  {open ? <><ChevronUp size={13} aria-hidden="true" />Replier</> : filled ? <><Pencil size={12} aria-hidden="true" />Modifier</> : <><Plus size={13} aria-hidden="true" />Vidéo dédiée</>}
                                </button>
                              </span>
                            </td>
                            <td className="num py-3 pr-4 whitespace-nowrap text-mut">{when(b)}</td>
                            <td className="py-2 pr-4"><select aria-label={`Job d'été : ${who}, ${when(b)}`} className={`h-9 rounded-md border bg-bg px-2 text-sm ${own ? "border-teal/50 text-ink" : "border-line text-mut"}`} value={own} onChange={(e) => chooseJob(b.id, e.target.value)}><option value="">À classer</option>{JOBS.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></td>
                            {active.map((r) => { const video = videoOf(now, b.id, r); return <td key={r} className="py-2 pr-3">{video || now.times[b.id][r].trim() ? <TimeCell label={`${who}, ${r.toUpperCase()}`} value={now.times[b.id][r]} video={video} onChange={(v) => setTime(b.id, r, v)} /> : <span className="grid h-9 w-16 place-items-center text-mut" role="img" aria-label={`${who}, ${r.toUpperCase()} : pas de vidéo`}>–</span>}</td>; })}
                            {active.length > 0 && <td className="py-2"><TimeCell label={`${who}, secours`} value={now.times[b.id].default} video={null} onChange={(v) => setTime(b.id, "default", v)} /></td>}
                          </tr>
                          {open && (
                            <tr id={panel}><td colSpan={active.length + 4} className="p-0">
                              {/* Largeur visible du tableau : les champs ne défilent pas avec ses colonnes. */}
                              <div className="sticky left-0 w-[100cqw] pb-4">
                                <div className="rounded-lg border border-line bg-bg/40 p-3">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="note max-w-prose">Vidéos réservées à ce contre. Elles passent avant celles du match ; une région laissée vide utilise les autres vidéos dédiées, puis la vidéo du match.</p>
                                    {filled && <button type="button" className="btn min-h-9! px-3! text-[13px]!" onClick={() => setCustom(b.id, Object.fromEntries(REGIONS.map((r) => [r, ""])))}><Trash2 size={14} aria-hidden="true" />Retirer</button>}
                                  </div>
                                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                                    {REGIONS.map((r) => <SourceField key={`${picked}-${b.id}-${r}`} id={panel} region={r} name={NAMES[r]} value={now.custom[b.id][r]} stale={b.startTimes[r] != null && (before(b.id, r) ?? null) !== videoOf(now, b.id, r) && String(b.startTimes[r]) === now.times[b.id][r] ? `La vidéo a changé : vérifiez le départ ${r.toUpperCase()} de ce contre.` : ""} search={{ ...videoSearch(r, game.team, game.date), hint: `${who}, match du ${day(game.date)} (date américaine)` }} onChange={(v) => setCustom(b.id, { [r]: v })} />)}
                                  </div>
                                </div>
                              </div>
                            </td></tr>
                          )}
                        </Fragment>
                      );
                    })}</tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-bg/95 backdrop-blur-sm">
        <div className="wrap flex flex-wrap items-center justify-end gap-2.5 py-3">
          <p role="status" className={`mr-auto text-sm whitespace-pre-line ${notice ? (notice.ok ? "text-teal" : "text-rose") : "text-mut"}`}>
            {notice ? <>{notice.text} {notice.url && <a className="underline" href={notice.url} target="_blank" rel="noopener noreferrer">Voir le commit</a>}</> : dirty.length ? `${dirty.length} match${dirty.length > 1 ? "s" : ""} modifié${dirty.length > 1 ? "s" : ""}, non publié${dirty.length > 1 ? "s" : ""}.` : data.canSave ? "Aucune modification." : "Publication désactivée : le message orange en haut de la page dit pourquoi."}
          </p>
          <button className="btn disabled:opacity-45" disabled={busy} title="Crée un vrai commit qui ne change que la date du test" onClick={() => publish(true)}><FlaskConical size={16} aria-hidden="true" />Tester la publication</button>
          <button className="btn" onClick={exportJson}><Download size={16} aria-hidden="true" />Exporter le JSON</button>
          <button className="btn btn-on disabled:opacity-45" disabled={busy || !dirty.length || !data.canSave} onClick={() => publish()}><Upload size={16} aria-hidden="true" />{busy ? "Publication…" : "Enregistrer et Publier"}</button>
        </div>
      </div>
      {expired && <div className="fixed inset-0 z-20 grid place-items-center bg-black/75 p-4" role="dialog" aria-modal="true" aria-label="Reconnexion"><Login expired onDone={() => { setExpired(false); setNotice({ ok: true, text: "Reconnecté. Vous pouvez publier." }); }} /></div>}
    </main>
  );
}
