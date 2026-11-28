import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useProperty } from '../context/PropertyContext';
import { getBuildingDisplayFields, getLocalizedSiteContent } from '../data/translations';
import { isSafePublicUrl } from '../utils/formatters';
import { LanguageSwitcher } from './IndianArchitectureMotif';

export default function Navbar() {
  const { building } = useProperty();
  const { lang } = useLanguage();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const content = getLocalizedSiteContent(building, lang);
  const bDisplay = getBuildingDisplayFields(building, lang);

  const navLinks = [
    { label: content.navAboutLabel, href: '#about', isRoute: false },
    { label: content.navFlatsLabel, href: '#flats', isRoute: false },
    { label: content.navGalleryLabel, href: '#gallery', isRoute: false },
    { label: content.navLocationLabel, href: '#location', isRoute: false },
    { label: content.navAdminLogLabel, href: '/admin-log', isRoute: true }
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const announcementHref = isSafePublicUrl(content.announcementLinkHref)
    ? content.announcementLinkHref
    : '#contact';

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 transition-colors duration-200 ${
        scrolled
          ? 'bg-[#FAF9F6]/95 backdrop-blur-md border-b border-[#E4DDD3]'
          : 'bg-gradient-to-b from-[#1C1E1C]/80 to-transparent'
      }`}
    >
      {content.announcementEnabled && content.announcementText && (
        <div
          className="text-white text-xs py-1.5 px-4 text-center flex items-center justify-center gap-2 flex-wrap"
          style={{ backgroundColor: 'var(--brand-accent-dark, #936F2D)' }}
        >
          <span>{content.announcementText}</span>
          {content.announcementLinkText && (
            <a
              href={announcementHref}
              className="underline font-semibold hover:opacity-90 whitespace-nowrap"
            >
              {content.announcementLinkText}
            </a>
          )}
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          className={`inline-flex items-center gap-2.5 font-serif text-xl sm:text-2xl font-semibold tracking-tight whitespace-nowrap shrink-0 transition-colors ${
            scrolled ? 'text-[#1C1E1C]' : 'text-white'
          }`}
        >
          {building.brandLogoUrl && isSafePublicUrl(building.brandLogoUrl) ? (
            <img
              src={building.brandLogoUrl}
              alt={`${bDisplay.buildingName} logo`}
              className="h-9 sm:h-10 w-auto max-w-[155px] object-contain rounded-md border border-[#B68D40]/40 bg-[#141414] px-1 shrink-0"
            />
          ) : (
            <span>{bDisplay.buildingName}</span>
          )}
        </a>

        {/* Zone 2: 5 concise single-line text links */}
        <nav className="hidden md:flex items-center gap-7">
          {navLinks.map((link) =>
            link.isRoute ? (
              <Link
                key={link.href}
                to={link.href}
                className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors underline-offset-4 hover:underline ${
                  scrolled
                    ? 'text-[#4F524F] hover:text-[#1C1E1C]'
                    : 'text-white/90 hover:text-white'
                }`}
              >
                {link.label}
              </Link>
            ) : (
              <a
                key={link.href}
                href={link.href}
                className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors underline-offset-4 hover:underline ${
                  scrolled
                    ? 'text-[#4F524F] hover:text-[#1C1E1C]'
                    : 'text-white/90 hover:text-white'
                }`}
              >
                {link.label}
              </a>
            )
          )}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="hidden md:flex items-center shrink-0">
          <a
            href="#contact"
            style={{ backgroundColor: 'var(--brand-accent, #B68D40)' }}
            className="px-5 py-2 rounded-lg hover:opacity-90 text-white text-sm font-medium whitespace-nowrap shrink-0 transition-opacity"
          >
            {content.navCtaLabel}
          </a>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          aria-label="Toggle navigation menu"
          onClick={() => setOpen((prev) => !prev)}
          className={`md:hidden p-2.5 rounded-lg min-w-[44px] min-h-[44px] flex items-center justify-center ${
            scrolled ? 'text-[#1C1E1C]' : 'text-white'
          }`}
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Menu Drawer */}
      {open && (
        <div className="md:hidden bg-[#FAF9F6] border-b border-[#E4DDD3] px-4 py-4 space-y-2 shadow-lg">
          <div className="pb-2 border-b border-[#E4DDD3]/70 flex items-center justify-between">
            <span className="text-xs font-medium text-[#4F524F]">
              {lang === 'hi' ? 'भाषा चुनें' : 'Language'}
            </span>
            <LanguageSwitcher tone="light" />
          </div>

          {navLinks.map((link) =>
            link.isRoute ? (
              <Link
                key={link.href}
                to={link.href}
                onClick={() => setOpen(false)}
                className="block py-3 px-2 text-sm font-medium text-[#1C1E1C] border-b border-[#E4DDD3]/70 last:border-none"
              >
                {link.label}
              </Link>
            ) : (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="block py-3 px-2 text-sm font-medium text-[#1C1E1C] border-b border-[#E4DDD3]/70 last:border-none"
              >
                {link.label}
              </a>
            )
          )}
          <div className="pt-2">
            <a
              href="#contact"
              onClick={() => setOpen(false)}
              style={{ backgroundColor: 'var(--brand-accent, #B68D40)' }}
              className="block w-full text-center py-3 px-4 rounded-lg text-white text-sm font-medium"
            >
              {content.navCtaLabel}
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
