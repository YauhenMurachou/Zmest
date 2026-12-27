import { initReactI18next } from 'react-i18next';
import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import Backend from 'i18next-http-backend';

import translationBY from './locales/by/translationBY.json';
import translationEN from './locales/en/translationEN.json';
import translationRU from './locales/ru/translationRU.json';
import { getLocale } from './utils/locale';

export const languages = [
  { code: 'en', label: 'header.english', translation: translationEN },
  { code: 'by', label: 'header.belarusian', translation: translationBY },
  { code: 'ru', label: 'header.russian', translation: translationRU },
];

const resources = Object.fromEntries(
  languages.map(({ code, translation }) => [code, { translation }])
);

i18n.on('languageChanged', () => {
  document.documentElement.lang = getLocale(i18n.resolvedLanguage);
});

i18n
  .use(Backend)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: 'en',
    debug: false,
    interpolation: {
      escapeValue: false,
    },
    resources,
    react: {
      useSuspense: false,
    },
  });

export default i18n;
