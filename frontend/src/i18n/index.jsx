/*
  English / Chinese (Simplified) switch.

  Use it in any page:
      import { useT } from "../i18n";
      const t = useT();
      <h1>{t("My Assigned Tasks")}</h1>

  The English text is the key. Add the Chinese line to zh.js; anything missing
  simply shows in English, so a page never breaks.
*/
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import axios from "axios";
import zh from "./zh";
import { startTranslating, stopTranslating, patchDialogs, translateText } from "./domTranslator";

const LANGS = { en: "English", zh: "中文" };
const I18nContext = createContext({ lang: "en", setLang: () => {}, t: (s) => s });

export function getSavedLanguage() {
  const v = localStorage.getItem("lang");
  return v === "zh" ? "zh" : "en";
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(getSavedLanguage);

  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    // Chinese: translate every page, including older pages and server messages
    if (lang === "zh") startTranslating();
    else stopTranslating();
  }, [lang]);

  useEffect(() => {
    patchDialogs(getSavedLanguage);
  }, []);

  // Keep every tab in step
  useEffect(() => {
    const onStorage = (e) => e.key === "lang" && setLangState(getSavedLanguage());
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setLang = useCallback((next, { saveToAccount = true } = {}) => {
    const value = next === "zh" ? "zh" : "en";
    localStorage.setItem("lang", value);
    setLangState(value);
    const token = localStorage.getItem("token");
    if (saveToAccount && token) {
      axios
        .put("/api/me/language", { language: value }, { headers: { Authorization: `Bearer ${token}` } })
        .catch(() => {});
    }
  }, []);

  const t = useCallback(
    (text, vars) => {
      let out = lang === "zh" ? zh[text] || translateText(text) || text : text;
      if (vars) Object.entries(vars).forEach(([k, v]) => (out = out.split(`{${k}}`).join(v)));
      return out;
    },
    [lang]
  );

  return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
export const useT = () => useContext(I18nContext).t;

export function LanguageSwitcher({ className = "", dark = false }) {
  const { lang, setLang } = useI18n();
  return (
    <div
      className={`inline-flex shrink-0 whitespace-nowrap rounded-lg border text-xs font-medium overflow-hidden ${
        dark ? "border-white/30" : "border-gray-300"
      } ${className}`}
      role="group"
      aria-label="Language"
    >
      {Object.entries(LANGS).map(([code, label]) => (
        <button
          key={code}
          type="button"
          onClick={() => setLang(code)}
          aria-pressed={lang === code}
          className={`px-2.5 py-1 transition ${
            lang === code
              ? dark
                ? "bg-white text-blue-700"
                : "bg-blue-600 text-white"
              : dark
              ? "text-white hover:bg-white/10"
              : "bg-white text-gray-700 hover:bg-gray-50"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

/** Role names shown to people */
export const ROLE_LABELS = {
  superadmin: "Super Admin",
  member: "Tionix Member",
  engineer: "Engineer",
  client: "Customer",
};

/** Stage names for a task */
export const STAGE_LABELS = {
  collection: "Collect device",
  proof_submitted: "Proof waiting for check",
  proof_rejected: "Proof rejected – submit again",
  approved: "Approved – ready to work",
};
