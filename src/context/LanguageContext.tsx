import React, { createContext, useContext, useEffect, useState } from 'react';

export type SiteLanguage = 'en' | 'hi';

interface LanguageContextValue {
  lang: SiteLanguage;
  setLang: (next: SiteLanguage) => void;
  toggleLang: () => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<SiteLanguage>(() => {
    try {
      const saved = localStorage.getItem('octa_lang');
      if (saved === 'hi' || saved === 'en') return saved;
    } catch {
      // ignore storage failure
    }
    return 'en';
  });

  const setLang = (next: SiteLanguage) => {
    setLangState(next);
    try {
      localStorage.setItem('octa_lang', next);
    } catch {
      // ignore storage failure
    }
  };

  const toggleLang = () => setLang(lang === 'en' ? 'hi' : 'en');

  useEffect(() => {
    document.documentElement.lang = lang === 'hi' ? 'hi' : 'en';
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
