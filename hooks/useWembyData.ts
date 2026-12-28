"use client";
import { useEffect, useState } from "react";
import type { WembyData } from "@/lib/types";

export function useWembyData() {
  const [data, setData] = useState<WembyData | null>(null);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const ac = new AbortController();
    fetch("/data/wemby_data.json", { signal: ac.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`wemby_data.json : HTTP ${r.status}`);
        return r.json();
      })
      .then(setData)
      .catch((e) => {
        if (!ac.signal.aborted) setError(e);
      });
    return () => ac.abort();
  }, []);

  return { data, error, loading: !data && !error };
}
