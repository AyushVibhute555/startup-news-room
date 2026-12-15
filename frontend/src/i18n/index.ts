// src/i18n/index.ts
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en.json";

i18n
    .use(initReactI18next)
    .init({
        resources: {
            en: { translation: en },
        },
        lng: "en",
        fallbackLng: "en",
        supportedLngs: ["en"],
        interpolation: { escapeValue: false },
    });

if (typeof window !== "undefined") {
    const url = new URL(window.location.href);
    if (url.searchParams.has("lang")) {
        url.searchParams.delete("lang");
        window.history.replaceState({}, "", url);
    }
    window.localStorage.removeItem("snr_language");
}

function applyHtmlLang(lng: string) {
    if (typeof document !== "undefined") {
        document.documentElement.lang = lng;
    }
}
applyHtmlLang(i18n.language);
i18n.on("languageChanged", applyHtmlLang);

export default i18n;