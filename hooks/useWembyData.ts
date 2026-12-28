"use client";
import { useEffect, useState } from "react";
import type { WembyData } from "@/lib/types";

export function useWembyData() {
  const [data, setData] = useState<WembyData | null>(null);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const ac = new AbortController();
    const read = (file: string) =>
      fetch(`/data/${file}`, { signal: ac.signal }).then((r) => {
        if (!r.ok) throw new Error(`${file} : HTTP ${r.status}`);
        return r.json();
      });
    // Sans les réglages vidéo, le site fonctionne avec les seules vidéos du robot.
    Promise.all([read("wemby_data.json"), read("video_overrides.json").catch(() => undefined)])
      .then(([d, overrides]) => {
        if (!ac.signal.aborted) setData({ ...d, overrides });
      })
      .catch((e) => {
        if (!ac.signal.aborted) setError(e);
      });
    return () => ac.abort();
  }, []);

  return { data, error, loading: !data && !error };
}
