"use client";
import { useEffect, useState } from "react";

export type Save = (name: string, blob: Blob) => Promise<void>;
type Host = { use?: (n: string) => Promise<{ save: (r: { filename: string; data: Blob }) => Promise<unknown> } | null> };

const anchor: Save = async (name, blob) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};

/** Téléchargement direct sur le site ; dans Claude, passe par l'enregistrement proposé par l'application. */
export function useSave(): Save | null {
  const [save, set] = useState<Save | null>(null);
  useEffect(() => {
    const host = (window as unknown as { claude?: Host }).claude;
    if (!host) return set(() => anchor);
    host.use?.("downloads").then((d) => { if (d) set(() => async (filename: string, data: Blob) => { await d.save({ filename, data }); }); }).catch(() => {});
  }, []);
  return save;
}
