import React from 'react';
import { Languages } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export function IndianLotusCrest({
  variant = 'light',
  className = ''
}: {
  variant?: 'light' | 'dark';
  className?: string;
}) {
  const lineColor = variant === 'dark' ? 'bg-white/15' : 'bg-[#E4DDD3]';
  const strokeColor =
    variant === 'dark' ? 'var(--brand-accent-light, #D4B475)' : 'var(--brand-accent, #B68D40)';

  return (
    <div
      className={`flex items-center justify-center gap-4 ${className}`}
      aria-hidden="true"
    >
      <span className={`h-px flex-1 max-w-[96px] ${lineColor}`} />
      <svg
        width="36"
        height="18"
        viewBox="0 0 36 18"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        <path
          d="M18 2C15.5 6 12.5 8.5 8.5 9C12.5 9.5 15.5 12 18 16C20.5 12 23.5 9.5 27.5 9C23.5 8.5 20.5 6 18 2Z"
          stroke={strokeColor}
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path
          d="M2 9H7M29 9H34"
          stroke={strokeColor}
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <circle cx="18" cy="9" r="1.5" fill={strokeColor} />
      </svg>
      <span className={`h-px flex-1 max-w-[96px] ${lineColor}`} />
    </div>
  );
}

export function LanguageSwitcher({
  tone = 'light'
}: {
  tone?: 'hero' | 'light' | 'dark';
}) {
  const { lang, setLang } = useLanguage();

  const containerCls =
    tone === 'hero'
      ? 'bg-[#1C1E1C]/65 backdrop-blur-sm border border-white/25 text-white'
      : tone === 'dark'
        ? 'bg-white/10 border border-white/15 text-[#F3EFEA]'
        : 'bg-[#FAF9F6] border border-[#E4DDD3] text-[#1C1E1C]';

  const activeCls = 'text-white shadow-sm';
  const inactiveCls =
    tone === 'light'
      ? 'text-[#4F524F] hover:text-[#1C1E1C]'
      : 'text-white/80 hover:text-white';

  return (
    <div
      role="group"
      aria-label="Choose website language"
      className={`inline-flex items-center gap-1 p-1 rounded-lg ${containerCls}`}
    >
      <Languages
        className="w-3.5 h-3.5 ml-1.5 mr-0.5 shrink-0 opacity-80"
        aria-hidden="true"
      />
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        style={lang === 'en' ? { backgroundColor: 'var(--brand-accent, #B68D40)' } : undefined}
        className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
          lang === 'en' ? activeCls : inactiveCls
        }`}
      >
        English
      </button>
      <button
        type="button"
        onClick={() => setLang('hi')}
        aria-pressed={lang === 'hi'}
        style={lang === 'hi' ? { backgroundColor: 'var(--brand-accent, #B68D40)' } : undefined}
        className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
          lang === 'hi' ? activeCls : inactiveCls
        }`}
      >
        हिन्दी
      </button>
    </div>
  );
}
