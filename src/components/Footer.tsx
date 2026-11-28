import React from 'react';
import { Link } from 'react-router-dom';
import { useProperty } from '../context/PropertyContext';
import { DEFAULT_SITE_CONTENT } from '../data/defaults';

import { isSafePublicUrl } from '../utils/formatters';

export default function Footer() {
  const { building } = useProperty();
  const content = { ...DEFAULT_SITE_CONTENT, ...(building.siteContent || {}) };

  return (
    <footer className="bg-[#1C1E1C] text-[#F3EFEA]/80 py-12 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="text-center md:text-left">
          <div className="inline-flex items-center gap-2.5 justify-center md:justify-start">
            {building.brandLogoUrl && isSafePublicUrl(building.brandLogoUrl) && (
              <img
                src={building.brandLogoUrl}
                alt={`${building.buildingName} logo`}
                className="w-7 h-7 rounded-md object-cover border border-white/15"
              />
            )}
            <p className="font-serif text-2xl text-white">{building.buildingName}</p>
          </div>
          <p className="text-xs text-[#F3EFEA]/65 mt-1">{building.fullAddress}</p>
          {building.leasingPhoneDisplay && (
            <p className="text-xs text-[#D4B475] mt-1">{building.leasingPhoneDisplay}</p>
          )}
          {building.visitHours && (
            <p className="text-[11px] text-[#F3EFEA]/55 mt-1">{building.visitHours}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-6 text-xs">
          <a href="#about" className="hover:text-[#D4B475] transition-colors">
            {content.navAboutLabel}
          </a>
          <a href="#flats" className="hover:text-[#D4B475] transition-colors">
            {content.navFlatsLabel}
          </a>
          <a href="#amenities" className="hover:text-[#D4B475] transition-colors">
            Amenities
          </a>
          <a href="#gallery" className="hover:text-[#D4B475] transition-colors">
            {content.navGalleryLabel}
          </a>
          <a href="#contact" className="hover:text-[#D4B475] transition-colors">
            Contact
          </a>
          <Link
            to="/admin-log"
            className="text-[#F3EFEA]/75 hover:text-[#D4B475] transition-colors border-l border-white/15 pl-6 font-medium"
          >
            {content.navAdminLogLabel || 'Admin Log'}
          </Link>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 pt-6 border-t border-white/10 text-center text-xs text-[#F3EFEA]/50">
        © {new Date().getFullYear()} {building.buildingName}. {content.footerNote}
      </div>
    </footer>
  );
}
