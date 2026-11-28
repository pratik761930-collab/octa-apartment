import React from 'react';
import { ExternalLink, MapPin, Navigation } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useProperty } from '../context/PropertyContext';
import {
  getBuildingDisplayFields,
  getLocalizedSiteContent,
  translateNearby
} from '../data/translations';
import { isSafeEmbedUrl, isSafeExternalMapUrl } from '../utils/formatters';

export default function LocationSection() {
  const { building } = useProperty();
  const { lang } = useLanguage();
  const content = getLocalizedSiteContent(building, lang);
  const bDisplay = getBuildingDisplayFields(building, lang);
  const localizedNearby = (building.nearbyPlaces || []).map((p) => translateNearby(p, lang));

  const safeMapUrl = isSafeEmbedUrl(building.mapEmbedUrl)
    ? building.mapEmbedUrl
    : 'https://www.google.com/maps?q=OCTA+APARTMENT,+Bypass+Road,+Simraha,+Saharsa+852202&output=embed';
  const safeShareUrl = isSafeExternalMapUrl(building.mapShareUrl || '')
    ? building.mapShareUrl
    : 'https://share.google/SiAExYkhQvwvIbYkg';

  return (
    <section id="location" className="py-20 sm:py-24 bg-[#F3EFEA] border-b border-[#E4DDD3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
            <div>
              <p className="text-sm font-medium text-[#936F2D]">{content.locationEyebrow}</p>
              <h2 className="font-serif text-3xl sm:text-5xl text-[#1C1E1C] mt-1.5 text-balance">
                {content.locationHeading}
              </h2>
              <div className="flex items-start gap-3 text-[#4F524F] mt-4">
                <MapPin className="w-5 h-5 text-[#B68D40] shrink-0 mt-0.5" />
                <p className="text-sm sm:text-base leading-relaxed">{bDisplay.fullAddress}</p>
              </div>

              {safeShareUrl && (
                <div className="mt-5">
                  <a
                    href={safeShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1C1E1C] hover:bg-[#B68D40] text-white text-sm font-medium transition-colors"
                  >
                    <span>{content.mapShareLabel}</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              )}
            </div>

            <div className="divide-y divide-[#E4DDD3] border-t border-b border-[#E4DDD3]">
              {localizedNearby.map((item, idx) => (
                <div key={idx} className="py-4 flex items-start gap-3">
                  <Navigation className="w-4 h-4 text-[#B68D40] shrink-0 mt-1" />
                  <div>
                    <h3 className="font-sans text-xs font-semibold text-[#1C1E1C]">
                      {item.category}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#4F524F] mt-0.5">{item.details}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-2xl overflow-hidden border border-[#E4DDD3] bg-white h-[380px] sm:h-full min-h-[400px]">
              <iframe
                title={`${bDisplay.buildingName} Location Map`}
                src={safeMapUrl}
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
