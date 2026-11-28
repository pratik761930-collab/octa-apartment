import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useProperty } from '../context/PropertyContext';
import { getBuildingDisplayFields, getLocalizedSiteContent } from '../data/translations';
import { isSafePublicUrl } from '../utils/formatters';
import { IndianLotusCrest, LanguageSwitcher } from './IndianArchitectureMotif';

export default function Footer() {
  const { building } = useProperty();
  const { lang } = useLanguage();
  const content = getLocalizedSiteContent(building, lang);
  const bDisplay = getBuildingDisplayFields(building, lang);

  return (
    <footer className="bg-[#1C1E1C] text-[#F3EFEA]/80 py-12 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <IndianLotusCrest variant="dark" className="mb-8" />

        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-center md:text-left">
            <div className="inline-flex items-center gap-3 justify-center md:justify-start">
              {building.brandLogoUrl && isSafePublicUrl(building.brandLogoUrl) ? (
                <img
                  src={building.brandLogoUrl}
                  alt={`${bDisplay.buildingName} logo`}
                  className="h-10 w-auto max-w-[170px] rounded-md object-contain border border-[#B68D40]/40 bg-[#141414] px-1"
                />
              ) : (
                <p className="font-serif text-2xl text-white">{bDisplay.buildingName}</p>
              )}
            </div>
            <p className="text-xs text-[#F3EFEA]/65 mt-1">{bDisplay.fullAddress}</p>
            {building.leasingPhoneDisplay && (
              <p className="text-xs text-[#D4B475] mt-1">{building.leasingPhoneDisplay}</p>
            )}
            {bDisplay.visitHours && (
              <p className="text-[11px] text-[#F3EFEA]/55 mt-1">{bDisplay.visitHours}</p>
            )}
          </div>

          <div className="flex flex-col items-center md:items-end gap-4">
            <div className="flex flex-wrap items-center justify-center gap-6 text-xs">
              <a href="#about" className="hover:text-[#D4B475] transition-colors">
                {content.navAboutLabel}
              </a>
              <a href="#flats" className="hover:text-[#D4B475] transition-colors">
                {content.navFlatsLabel}
              </a>
              <a href="#amenities" className="hover:text-[#D4B475] transition-colors">
                {lang === 'hi' ? 'सुविधाएं' : 'Amenities'}
              </a>
              <a href="#gallery" className="hover:text-[#D4B475] transition-colors">
                {content.navGalleryLabel}
              </a>
              <a href="#contact" className="hover:text-[#D4B475] transition-colors">
                {lang === 'hi' ? 'संपर्क' : 'Contact'}
              </a>
              <Link
                to="/admin-log"
                className="text-[#F3EFEA]/75 hover:text-[#D4B475] transition-colors border-l border-white/15 pl-6 font-medium"
              >
                {content.navAdminLogLabel}
              </Link>
            </div>

            <LanguageSwitcher tone="dark" />
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-white/10 text-center text-xs text-[#F3EFEA]/50">
          © {new Date().getFullYear()} {bDisplay.buildingName}. {content.footerNote}
        </div>
      </div>
    </footer>
  );
}
