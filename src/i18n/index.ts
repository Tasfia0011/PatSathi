import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';
import bn from './bn.json';

const STORAGE_KEY = 'patshathi_lang';

export function hasSavedLanguage(): boolean {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'bn' || saved === 'en';
  } catch {
    return false;
  }
}

export function getSavedLanguage(): 'en' | 'bn' {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'bn' || saved === 'en') return saved;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

const initialLang = getSavedLanguage();
if (typeof document !== 'undefined') {
  document.documentElement.lang = initialLang;
}

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    bn: { translation: bn },
  },
  lng: initialLang,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

export function setAppLanguage(lang: 'en' | 'bn') {
  if (i18n.language !== lang) {
    void i18n.changeLanguage(lang);
  }
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // ignore
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
  }
}

// Keep language synchronized across browser tabs without reverting to English.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return;
    if (event.newValue === 'bn' || event.newValue === 'en') {
      if (i18n.language !== event.newValue) {
        void i18n.changeLanguage(event.newValue);
      }
      document.documentElement.lang = event.newValue;
    }
  });
}

export default i18n;
