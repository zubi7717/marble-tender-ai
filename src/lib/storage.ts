import type { LangCode } from "../i18n/translations";

const KEYS = {
  apiKey: "sangtarash_api_key",
  lang: "sangtarash_lang",
};

export function getStoredApiKey(): string {
  try {
    return localStorage.getItem(KEYS.apiKey) ?? "";
  } catch {
    return "";
  }
}

export function setStoredApiKey(key: string) {
  try {
    if (key) localStorage.setItem(KEYS.apiKey, key);
    else localStorage.removeItem(KEYS.apiKey);
  } catch {
    /* localStorage unavailable — fail silently, key just won't persist */
  }
}

export function getStoredLang(): LangCode | null {
  try {
    const v = localStorage.getItem(KEYS.lang);
    if (v === "en" || v === "ar" || v === "ur") return v;
    return null;
  } catch {
    return null;
  }
}

export function setStoredLang(lang: LangCode) {
  try {
    localStorage.setItem(KEYS.lang, lang);
  } catch {
    /* ignore */
  }
}
