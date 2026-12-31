import { TRANSLATIONS } from "@/lib/translations";
import { useCallback, useSyncExternalStore } from "react";

export type Lang = "en" | "si" | "ta";

const LANG_KEY = "needly_lang";
const LANG_EVENT = "needly-lang-change";

export const LANG_LABELS: Record<Lang, string> = { en: "EN", si: "සිං", ta: "தமிழ்" };

export function getLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    return saved === "si" || saved === "ta" ? saved : "en";
  } catch { return "en"; }
}

export function setLang(lang: Lang): void {
  try { localStorage.setItem(LANG_KEY, lang); } catch { /* private browsing: the choice is not kept */ }
  document.documentElement.lang = lang;
  window.dispatchEvent(new Event(LANG_EVENT));
}

/** Looks up an English phrase. Anything without a translation stays in English. */
export function translate(text: string, lang: Lang, values: Record<string, string | number> = {}): string {
  const found = lang === "en" ? text : TRANSLATIONS[text]?.[lang === "si" ? 0 : 1] || text;
  return found.replace(/\{(\w+)\}/g, (match, key) => String(values[key] ?? match));
}

function subscribe(onChange: () => void) {
  window.addEventListener(LANG_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => { window.removeEventListener(LANG_EVENT, onChange); window.removeEventListener("storage", onChange); };
}

/** Current language and a `tr("English text")` function. Re-renders when the language changes. */
export function useLang() {
  const lang = useSyncExternalStore(subscribe, getLang);
  const tr = useCallback((text: string, values?: Record<string, string | number>) => translate(text, lang, values), [lang]);
  return { lang, tr };
}
