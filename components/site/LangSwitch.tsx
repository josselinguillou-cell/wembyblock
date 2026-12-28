"use client";
import type { MouseEvent } from "react";
import { type Lang, LANG_NAME, LANGS } from "@/lib/i18n";
import { type PagePath, useI18n } from "./i18n";
import { useMenu } from "./ui";

/** FR | EN | ES ; sur téléphone, un bouton ouvre la liste */
export function LangSwitch({ page = "", wide }: { page?: PagePath; wide?: boolean }) {
  const { lang, tr, routed, change } = useI18n(), [open, setOpen, box] = useMenu<HTMLDivElement>();
  // De vrais liens : les moteurs de recherche et « ouvrir dans un nouvel onglet » les suivent.
  const link = (l: Lang) => ({
    href: routed ? `/${l}${page}` : `#${l}`, hrefLang: l, lang: l, "aria-current": l === lang ? ("true" as const) : undefined,
    onClick: (e: MouseEvent) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); setOpen(false); if (l !== lang) void change(l, page); },
  });
  return (
    <>
      <nav aria-label={tr("lang.label")} className={`flex shrink-0 items-center rounded-[10px] border border-dim ${wide ? "w-fit" : "max-md:hidden"}`}>
        {LANGS.map((l, i) => <a key={l} {...link(l)} title={LANG_NAME[l]} className={`relative flex h-[42px] items-center px-2.5 text-[13px] font-medium transition-colors duration-200 ${i ? "before:absolute before:left-0 before:h-3.5 before:w-px before:bg-dim" : ""} ${l === lang ? "text-teal" : "text-mut hover:text-ink"}`}>{l.toUpperCase()}</a>)}
      </nav>
      {!wide && (
        <div ref={box} className="relative shrink-0 md:hidden">
          <button className="btn w-11 px-0 text-[13px]" aria-label={`${tr("lang.change")} (${LANG_NAME[lang]})`} aria-expanded={open} onClick={() => setOpen(!open)}>{lang.toUpperCase()}</button>
          {open && <div className="card absolute top-13 right-0 grid w-40 p-1.5 text-sm shadow-xl">{LANGS.map((l) => <a key={l} {...link(l)} className={`flex min-h-11 items-center justify-between rounded-lg px-3 hover:bg-line ${l === lang ? "text-teal" : ""}`}>{LANG_NAME[l]}<span className="text-xs text-mut">{l.toUpperCase()}</span></a>)}</div>}
        </div>
      )}
    </>
  );
}
