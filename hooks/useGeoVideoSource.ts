"use client";
import { useEffect, useMemo, useState } from "react";
import { regionOrder, type Region } from "@/lib/videoSources";

let country: Promise<string | null> | undefined;
/** Une seule demande par visite. Sans réponse en 1,5 s, la langue du site décide seule. */
const findCountry = () => (country ??= fetch("/api/geo", { signal: AbortSignal.timeout(1500) }).then((r) => (r.ok ? r.json() : null)).then((x) => x?.country ?? null).catch(() => null));

/**
 * Ordre des flux régionaux pour ce visiteur : pays de l'adresse IP (en-tête Vercel `x-vercel-ip-country`, lu par /api/geo)
 * et langue active du site, qui est celle du navigateur tant que le visiteur n'en choisit pas une autre.
 * null tant que le pays n'est pas connu.
 */
export function useGeoVideoSource(language: Region, enabled = true): Region[] | null {
  const [found, setFound] = useState<string | null | undefined>(enabled ? undefined : null);
  useEffect(() => {
    if (!enabled) return;
    let on = true;
    findCountry().then((c) => { if (on) setFound(c); });
    return () => { on = false; };
  }, [enabled]);
  return useMemo(() => (found === undefined ? null : regionOrder(found, language)), [found, language]);
}
