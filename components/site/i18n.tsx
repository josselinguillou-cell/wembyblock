"use client";
import { usePathname } from "next/navigation";
import { createContext, Fragment, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createI18n, type I18n, isLang, type Key, type Lang, LANG_COOKIE, type Messages, TAG, type Vars } from "@/lib/i18n";
import { isPage, pageOf } from "@/lib/pages";
import { site } from "@/lib/site";

const LOAD: Record<Lang, () => Promise<{ default: Messages }>> = {
  fr: () => import("@/messages/fr.json"),
  en: () => import("@/messages/en.json"),
  es: () => import("@/messages/es.json"),
  pt: () => import("@/messages/pt.json"),
  zh: () => import("@/messages/zh.json"),
  ja: () => import("@/messages/ja.json"),
};
export interface I18nContext extends I18n {
  /** Texte avec balises : <b>…</b> passe par tags.b */
  rich: (key: Key, vars?: Vars, tags?: Record<string, (text: string) => ReactNode>) => ReactNode;
  /** false quand la page n'a pas d'adresse par langue */
  routed: boolean;
  change: (lang: Lang) => Promise<void>;
}
const Context = createContext<I18nContext | null>(null);

export function I18nProvider({ lang, messages, routed = true, children }: { lang: Lang; messages: Messages; routed?: boolean; children: ReactNode }) {
  const [now, setNow] = useState({ lang, messages });
  /* Changement sur place : l'onglet, les filtres et la position dans la page sont conservés. */
  const change = useCallback(async (next: Lang) => {
    const id = pageOf(location.pathname), page = id && `/${id}`;
    if (routed) document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
    try {
      const { default: m } = await LOAD[next]();
      setNow({ lang: next, messages: m });
      document.documentElement.lang = TAG[next];
      if (!routed) return;
      history.replaceState(null, "", `/${next}${page}${location.search}${location.hash}`);
      const title = isPage(id) ? m.pages[id].title : id === "games" ? m.games.title : id ? m.meta.legalTitle : "";
      document.title = title ? `${title} | ${site.searchName}` : m.meta.title;
    } catch (e) {
      if (!routed) throw e;
      // Dictionnaire injoignable : le navigateur recharge la page entière.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      location.assign(`/${next}${page}${location.hash}`);
    }
  }, [routed]);
  // Retour en arrière après un changement de langue sur place : la page reprend la langue de son adresse.
  const path = usePathname();
  useEffect(() => { const l = location.pathname.split("/")[1]; if (routed && isLang(l) && l !== now.lang) void change(l); }, [path, now.lang, routed, change]);
  const value = useMemo<I18nContext>(() => {
    const i = createI18n(now.lang, now.messages);
    const rich: I18nContext["rich"] = (key, vars, tags = {}) =>
      i.tr(key, vars).split(/(<(\w+)>.*?<\/\2>)/).filter((_, k) => k % 3 !== 2).map((part, k) => {
        const m = /^<(\w+)>(.*)<\/\1>$/.exec(part);
        return <Fragment key={k}>{m ? (tags[m[1]]?.(m[2]) ?? m[2]) : part}</Fragment>;
      });
    return { ...i, rich, routed, change };
  }, [now, routed, change]);
  return <Context value={value}>{children}</Context>;
}

export const useI18n = () => {
  const c = useContext(Context);
  if (!c) throw new Error("I18nProvider absent");
  return c;
};
