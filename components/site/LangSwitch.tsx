"use client";
import { Check, ChevronDown } from "lucide-react";
import { usePathname } from "next/navigation";
import type { MouseEvent } from "react";
import { type Lang, LANG_NAME, LANGS, TAG } from "@/lib/i18n";
import { pageOf } from "@/lib/pages";
import { useI18n } from "./i18n";
import { useMenu } from "./ui";

/** Menu des langues ; le bouton montre le code de la langue active */
export function LangSwitch() {
  const { lang, tr, routed, change } = useI18n(), [open, setOpen, box] = useMenu<HTMLDivElement>(), id = pageOf(usePathname()), page = id && `/${id}`;
  const pick = (e: MouseEvent, l: Lang) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); setOpen(false); box.current?.querySelector("button")?.focus();
    if (l !== lang) void change(l);
  };
  return (
    <div ref={box} className="relative shrink-0">
      <button className="btn w-11 gap-1 px-0 text-[13px] md:w-auto md:px-3" aria-label={`${tr("lang.change")} (${LANG_NAME[lang]})`} aria-expanded={open} onClick={() => setOpen(!open)}>{lang.toUpperCase()}<ChevronDown size={15} aria-hidden="true" className={`text-mut transition-transform duration-200 max-md:hidden ${open ? "rotate-180" : ""}`} /></button>
      {/* Toujours présents dans la page : de vrais liens, que les moteurs de recherche peuvent suivre */}
      <nav aria-label={tr("lang.label")} hidden={!open} className="card absolute top-13 right-0 z-10 w-48 p-1.5 text-sm shadow-xl">
        {LANGS.map((l) => (
          <a key={l} href={routed ? `/${l}${page}` : `#${l}`} hrefLang={TAG[l]} lang={TAG[l]} aria-current={l === lang ? "true" : undefined} onClick={(e) => pick(e, l)} className="flex min-h-11 items-center gap-3 rounded-lg px-3 hover:bg-line">
            <span className={`w-6 font-sans text-xs font-medium ${l === lang ? "text-accent" : "text-mut"}`}>{l.toUpperCase()}</span>{LANG_NAME[l]}{l === lang && <Check size={16} aria-hidden="true" className="ml-auto text-accent" />}
          </a>
        ))}
      </nav>
    </div>
  );
}
