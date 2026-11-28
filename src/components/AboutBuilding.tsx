import React from 'react';
import { Check, MapPinned, Trees } from 'lucide-react';
import { useProperty } from '../context/PropertyContext';
import SafeImage from './SafeImage';
import { DEFAULT_SITE_CONTENT, ENTRANCE_LOBBY_IMAGE } from '../data/defaults';

export default function AboutBuilding() {
  const { building } = useProperty();
  const content = { ...DEFAULT_SITE_CONTENT, ...(building.siteContent || {}) };
  const showcaseImage = building.aboutImageUrl || ENTRANCE_LOBBY_IMAGE;

  return (
    <section id="about" className="py-20 sm:py-24 bg-[#FAF9F6]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-16 items-stretch">
          {/* Left Narrative Column */}
          <div className="lg:col-span-6 flex flex-col justify-between space-y-8">
            <div className="space-y-5">
              <p className="text-sm font-medium text-[#936F2D]">
                {content.aboutEyebrow} · {building.buildingName}
              </p>
              <h2 className="font-serif text-3xl sm:text-5xl text-[#1C1E1C] leading-tight text-balance">
                {building.aboutHeadline || building.buildingName}
              </h2>
              <div className="text-[#4F524F] text-base leading-relaxed whitespace-pre-line">
                {building.aboutDescription}
              </div>
            </div>

            {/* Our Commitment */}
            {building.commitments && building.commitments.length > 0 && (
              <div className="border-t border-[#E4DDD3] pt-6">
                <h3 className="font-serif text-2xl text-[#1C1E1C] mb-4">
                  {content.commitmentsHeading}
                </h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  {building.commitments.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-2.5">
                      <Check
                        className="w-4 h-4 shrink-0 mt-1"
                        style={{ color: 'var(--brand-accent, #B68D40)' }}
                      />
                      <div>
                        <h4 className="font-sans text-sm font-semibold text-[#1C1E1C]">
                          {item.title}
                        </h4>
                        <p className="text-xs sm:text-sm text-[#4F524F] mt-0.5 leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="divide-y divide-[#E4DDD3] border-t border-b border-[#E4DDD3]">
              <div className="py-4 flex items-start gap-4">
                <Trees
                  className="w-5 h-5 shrink-0 mt-0.5"
                  style={{ color: 'var(--brand-accent, #B68D40)' }}
                />
                <div>
                  <h3 className="font-sans text-sm font-semibold text-[#1C1E1C]">
                    {content.environmentHeading}
                  </h3>
                  <p className="text-sm text-[#4F524F] mt-1 leading-relaxed">
                    {building.environmentNote}
                  </p>
                </div>
              </div>

              <div className="py-4 flex items-start gap-4">
                <MapPinned
                  className="w-5 h-5 shrink-0 mt-0.5"
                  style={{ color: 'var(--brand-accent, #B68D40)' }}
                />
                <div>
                  <h3 className="font-sans text-sm font-semibold text-[#1C1E1C]">
                    {content.locationCardHeading}
                  </h3>
                  <p className="text-sm text-[#4F524F] mt-1 leading-relaxed">
                    {building.fullAddress}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Architectural Showcase & Neighbourhood */}
          <div className="lg:col-span-6 flex flex-col bg-white border border-[#E4DDD3] rounded-2xl overflow-hidden">
            <div className="h-64 sm:h-72 overflow-hidden bg-[#F3EFEA] shrink-0">
              <SafeImage
                src={showcaseImage}
                alt={`${building.buildingName} entrance lobby`}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between">
              <div>
                <h3 className="font-serif text-2xl sm:text-3xl text-[#1C1E1C] mb-5">
                  {content.nearbyHeading}
                </h3>
                <div className="divide-y divide-[#E4DDD3] border-t border-[#E4DDD3]">
                  {(building.nearbyPlaces || []).map((place, idx) => (
                    <div key={idx} className="py-3.5">
                      <h4 className="font-sans text-xs font-semibold text-[#936F2D] mb-1">
                        {place.category}
                      </h4>
                      <p className="text-sm text-[#1C1E1C] leading-relaxed">
                        {place.details}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
