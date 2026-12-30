"use client";
import { motion } from "framer-motion";
import { type ReactNode, useContext } from "react";
import type { PageId } from "@/lib/pages";
import { DashContext, useShell } from "./context";
import { useI18n } from "./i18n";
import { EASE, Title } from "./ui";

/** Vue interactive d'une page : elle attend le fichier complet. Ce qui doit être lu sans attendre se place à côté, pas dedans. */
export function Live({ page, children }: { page: PageId; children: ReactNode }) {
  const dash = useContext(DashContext), { failed } = useShell(), { tr } = useI18n();
  return (
    <div className="min-h-[80svh]">
      {failed ? <p role="alert">{tr("site.dataError")}</p>
        : !dash ? <div className="grid gap-4" aria-busy="true"><Title>{tr(`pages.${page}.title`)}</Title><div className="sk h-72" role="status" aria-label={tr("site.loading")} /><div className="sk h-40" /></div>
        : <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24, ease: EASE }}>{children}</motion.div>}
    </div>
  );
}
