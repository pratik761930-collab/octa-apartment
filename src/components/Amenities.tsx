import React from 'react';
import {
  Droplets,
  Zap,
  ArrowUpDown,
  Car,
  Sun,
  TrainFront,
  ShoppingBag,
  CheckCircle2
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useProperty } from '../context/PropertyContext';
import { getLocalizedSiteContent, translateAmenity } from '../data/translations';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  water: Droplets,
  power: Zap,
  lift: ArrowUpDown,
  parking: Car,
  balcony: Sun,
  transport: TrainFront,
  delivery: ShoppingBag
};

export default function Amenities() {
  const { building } = useProperty();
  const { lang } = useLanguage();
  const content = getLocalizedSiteContent(building, lang);
  const activeAmenities = (building.amenities || [])
    .filter((item) => item.enabled && item.key !== 'security')
    .map((item) => translateAmenity(item, lang));

  if (activeAmenities.length === 0) return null;

  return (
    <section id="amenities" className="py-20 sm:py-24 bg-[#FAF9F6]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <p className="text-sm font-medium text-[#936F2D]">{content.amenitiesEyebrow}</p>
          <h2 className="font-serif text-3xl sm:text-5xl text-[#1C1E1C] mt-1.5 text-balance">
            {content.amenitiesHeading}
          </h2>
          <p className="text-[#4F524F] mt-3 text-sm sm:text-base">
            {content.amenitiesSubtitle}
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {activeAmenities.map((item, idx) => {
            const Icon = ICON_MAP[item.key] || CheckCircle2;
            return (
              <div
                key={item.key || idx}
                className="p-6 rounded-2xl bg-white border border-[#E4DDD3] transition-colors hover:border-[#B68D40]/70"
              >
                <div className="w-10 h-10 rounded-lg bg-[#F3EFEA] text-[#B68D40] flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-serif text-xl text-[#1C1E1C] mb-1.5">{item.label}</h3>
                {item.description && (
                  <p className="text-xs sm:text-sm text-[#4F524F] leading-relaxed">
                    {item.description}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
