"use client";
import { type ReactNode, useEffect, useRef } from "react";
import { ADS, ADS_PREVIEW, askAgain, choose, useAsked, useChoice } from "@/lib/consent";
import { useI18n } from "./i18n";

/** Question sur la publicité : refuser et accepter ont la même place et la même forme. La page reste utilisable derrière. */
export function ConsentBanner({ legal }: { legal: string }) {
  const { tr } = useI18n(), choice = useChoice(), asked = useAsked(), box = useRef<HTMLElement>(null);
  useEffect(() => { if (asked) box.current?.focus(); }, [asked]);
  if (!ADS || (choice !== "none" && !asked)) return null;
  return (
    <section ref={box} tabIndex={-1} aria-labelledby="consent" className="card fixed inset-x-3 bottom-[calc(70px+env(safe-area-inset-bottom))] z-20 mx-auto max-w-xl p-4 outline-none sm:p-5 lg:right-5 lg:bottom-5 lg:left-auto lg:mx-0 lg:w-[440px]">
      <h2 id="consent" className="font-disp text-xl font-medium uppercase">{tr("consent.title")}</h2>
      <p className="mt-2 text-sm leading-relaxed">{tr("consent.text")}</p>
      <p className="mt-1.5 text-sm leading-relaxed text-mut">{tr("consent.later")}{legal && <> <a className="text-ink underline underline-offset-2" href={legal}>{tr("consent.more")}</a></>}</p>
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <button className="btn btn-on" onClick={() => choose(false)}>{tr("consent.no")}</button>
        <button className="btn btn-on" onClick={() => choose(true)}>{tr("consent.yes")}</button>
      </div>
    </section>
  );
}

export function ConsentLink() {
  const { tr } = useI18n();
  return ADS ? <button className="min-h-11 text-ink underline underline-offset-2" onClick={askAgain}>{tr("consent.manage")}</button> : null;
}

/** Emplacement publicitaire : son contenu n'existe pas dans la page tant que le visiteur n'a pas accepté. */
export function AdSlot({ children }: { children?: ReactNode }) {
  const { tr } = useI18n(), choice = useChoice();
  if (!ADS || choice !== "yes" || !(children || ADS_PREVIEW)) return null;
  return <aside aria-label={tr("consent.ad")} className="wrap mt-8"><p className="mb-1.5 text-xs text-mut">{tr("consent.ad")}</p>{children ?? <div className="grid min-h-28 place-items-center rounded-xl border border-dashed border-dim p-4 text-center text-sm text-mut">{tr("consent.sample")}</div>}</aside>;
}
