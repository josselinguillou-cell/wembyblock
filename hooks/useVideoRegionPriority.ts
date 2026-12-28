"use client";
import { useEffect, useMemo, useState } from "react";
import { regionPriority, type VideoSourceName } from "@/lib/videoSources";

let country: Promise<string | null> | undefined;
/** Une seule demande par visite. Sans réponse en 1,5 s, la langue du navigateur décide seule. */
const findCountry = () => (country ??= fetch("/api/geo", { signal: AbortSignal.timeout(1500) }).then((r) => (r.ok ? r.json() : null)).then((x) => x?.country ?? null).catch(() => null));

/** Ordre des sources vidéo pour ce visiteur ; null tant que son pays n'est pas connu */
export function useVideoRegionPriority(enabled = true): VideoSourceName[] | null {
  const [found, setFound] = useState<string | null | undefined>(enabled ? undefined : null);
  useEffect(() => {
    if (!enabled) return;
    let on = true;
    findCountry().then((c) => { if (on) setFound(c); });
    return () => { on = false; };
  }, [enabled]);
  return useMemo(() => (found === undefined ? null : regionPriority(found, typeof navigator === "undefined" ? null : navigator.language)), [found]);
}
