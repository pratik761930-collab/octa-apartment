import React, { useEffect, useMemo, useState } from 'react';
import {
  BedDouble,
  Bath,
  Maximize2,
  Building,
  Armchair,
  Calendar,
  CheckCircle2,
  Clock,
  Lock,
  ChevronLeft,
  ChevronRight,
  X
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useProperty } from '../context/PropertyContext';
import { formatINR } from '../utils/formatters';
import { SAMPLE_FLATS_TEMPLATE } from '../data/defaults';
import {
  getLocalizedSiteContent,
  translateAvailability,
  translateFlatDescription,
  translateFloor,
  translateFurnishing
} from '../data/translations';
import type { AvailabilityStatus, FlatListing } from '../types/property';
import SafeImage from './SafeImage';

const STATUS_META: Record<
  AvailabilityStatus,
  { color: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  Available: { color: 'text-emerald-800', Icon: CheckCircle2 },
  Reserved: { color: 'text-amber-800', Icon: Clock },
  Rented: { color: 'text-[#4F524F]', Icon: Lock }
};

interface AvailableFlatsProps {
  onSelectFlatForEnquiry: (flat: FlatListing) => void;
}

export default function AvailableFlats({ onSelectFlatForEnquiry }: AvailableFlatsProps) {
  const { building, flats, loading } = useProperty();
  const { lang } = useLanguage();
  const content = getLocalizedSiteContent(building, lang);
  const [statusFilter, setStatusFilter] = useState<'All' | AvailabilityStatus>('All');
  const [bhkFilter, setBhkFilter] = useState<string>('All');
  const [activeFlat, setActiveFlat] = useState<FlatListing | null>(null);
  const [photoIndex, setPhotoIndex] = useState(0);

  const sourceFlats: FlatListing[] = useMemo(() => {
    if (flats.length > 0) return flats;
    return SAMPLE_FLATS_TEMPLATE.map((item, idx) => ({
      ...item,
      id: `octa-flat-${idx + 1}`
    }));
  }, [flats]);

  const filteredFlats = useMemo(() => {
    return sourceFlats.filter((flat) => {
      const matchStatus =
        statusFilter === 'All' || flat.availabilityStatus === statusFilter;
      const configKey = flat.configurationLabel || `${flat.bedrooms} BHK`;
      const matchBhk = bhkFilter === 'All' || configKey === bhkFilter;
      return matchStatus && matchBhk;
    });
  }, [sourceFlats, statusFilter, bhkFilter]);

  const bhkOptions = useMemo(() => {
    const set = new Set(
      sourceFlats.map((f) => f.configurationLabel || `${f.bedrooms} BHK`).filter(Boolean)
    );
    return ['All', ...Array.from(set).sort()];
  }, [sourceFlats]);

  useEffect(() => {
    if (!activeFlat) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveFlat(null);
      if (e.key === 'ArrowRight' && activeFlat.photos?.length > 1) {
        setPhotoIndex((p) => (p + 1) % activeFlat.photos.length);
      }
      if (e.key === 'ArrowLeft' && activeFlat.photos?.length > 1) {
        setPhotoIndex((p) => (p === 0 ? activeFlat.photos.length - 1 : p - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeFlat]);

  const openModal = (flat: FlatListing) => {
    setActiveFlat(flat);
    setPhotoIndex(0);
  };

  const getFlatTitle = (flat: FlatListing) => {
    const rawLayout = flat.configurationLabel || `${flat.bedrooms} BHK`;
    const layoutLabel =
      lang === 'hi' && rawLayout === '2nd Unit Open' ? 'दूसरा उपलब्ध फ्लैट' : rawLayout;
    if (flat.showFlatNumberPublicly && flat.flatNumber) {
      return lang === 'hi'
        ? `फ्लैट ${flat.flatNumber} — ${layoutLabel}`
        : `Flat ${flat.flatNumber} — ${layoutLabel}`;
    }
    return lang === 'hi' ? `${layoutLabel} आवास` : `${layoutLabel} Residence`;
  };

  return (
    <section id="flats" className="py-20 sm:py-24 bg-[#F3EFEA] border-y border-[#E4DDD3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-sm font-medium text-[#936F2D]">{content.flatsEyebrow}</p>
            <h2 className="font-serif text-3xl sm:text-5xl text-[#1C1E1C] mt-1.5 text-balance">
              {content.flatsHeading}
            </h2>
            <p className="text-[#4F524F] mt-2 max-w-xl text-sm sm:text-base">
              {content.flatsSubtitle}
            </p>
          </div>

          {/* Segmented Filter Controls */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center p-1 bg-[#FAF9F6] border border-[#E4DDD3] rounded-lg">
              {(['All', 'Available', 'Reserved', 'Rented'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    statusFilter === status
                      ? 'bg-[#1C1E1C] text-white'
                      : 'text-[#4F524F] hover:text-[#1C1E1C]'
                  }`}
                >
                  {status === 'All'
                    ? lang === 'hi'
                      ? 'सभी'
                      : 'All'
                    : translateAvailability(status, lang)}
                </button>
              ))}
            </div>

            {bhkOptions.length > 2 && (
              <select
                aria-label={lang === 'hi' ? 'आकार के अनुसार छांटें' : 'Filter by layout'}
                value={bhkFilter}
                onChange={(e) => setBhkFilter(e.target.value)}
                className="px-3.5 py-2.5 rounded-lg text-xs font-medium bg-[#FAF9F6] border border-[#E4DDD3] text-[#1C1E1C] focus:outline-none focus:border-[#B68D40]"
              >
                {bhkOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt === 'All'
                      ? lang === 'hi'
                        ? 'सभी विकल्प'
                        : 'All Configurations'
                      : lang === 'hi' && opt === '2nd Unit Open'
                        ? 'दूसरा उपलब्ध फ्लैट'
                        : opt}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-7">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-[460px] rounded-2xl bg-white/80 animate-pulse border border-[#E4DDD3]"
              />
            ))}
          </div>
        ) : filteredFlats.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E4DDD3] p-10 text-center max-w-xl mx-auto">
            <h3 className="font-serif text-2xl text-[#1C1E1C] mb-2">
              {lang === 'hi' ? 'कोई मिलता-जुलता फ्लैट नहीं मिला' : 'No Matching Flats Found'}
            </h3>
            <p className="text-sm text-[#4F524F] mb-5">
              {lang === 'hi'
                ? 'कृपया फ़िल्टर बदलकर देखें या आगामी उपलब्धता के लिए सीधे संपर्क करें।'
                : 'Try adjusting your availability or layout filter, or contact us directly for upcoming vacancies.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('All');
                setBhkFilter('All');
              }}
              className="px-5 py-2.5 rounded-lg bg-[#1C1E1C] text-white text-xs font-medium cursor-pointer"
            >
              {lang === 'hi' ? 'फ़िल्टर रीसेट करें' : 'Reset Filters'}
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredFlats.map((flat) => {
              const coverPhoto = flat.photos?.[0] || '';
              const rawLayout = flat.configurationLabel || `${flat.bedrooms} BHK`;
              const layoutLabel =
                lang === 'hi' && rawLayout === '2nd Unit Open'
                  ? 'दूसरा उपलब्ध फ्लैट'
                  : rawLayout;
              const displayTitle = getFlatTitle(flat);
              const statusMeta =
                STATUS_META[flat.availabilityStatus] || STATUS_META.Available;
              const StatusIcon = statusMeta.Icon;
              const floorDisplay = translateFloor(flat.floorNumber, lang);
              const furnishingDisplay = translateFurnishing(flat.furnishingStatus, lang);
              const descDisplay = translateFlatDescription(flat, lang);

              return (
                <article
                  key={flat.id}
                  className="group bg-white rounded-2xl overflow-hidden border border-[#E4DDD3] flex flex-col transition-colors hover:border-[#B68D40]/70"
                >
                  <button
                    type="button"
                    onClick={() => openModal(flat)}
                    className="relative aspect-[4/3] w-full overflow-hidden bg-[#E4DDD3] text-left cursor-pointer"
                  >
                    <SafeImage
                      src={coverPhoto}
                      alt={`${displayTitle} interior`}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                    {flat.photos?.length > 1 && (
                      <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded bg-[#1C1E1C]/80 text-white text-xs font-medium tabular-nums">
                        {flat.photos.length} {lang === 'hi' ? 'फोटो' : 'Photos'}
                      </span>
                    )}
                  </button>

                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs mb-2">
                        <span className={`inline-flex items-center gap-1.5 font-semibold ${statusMeta.color}`}>
                          <StatusIcon className="w-3.5 h-3.5" />
                          <span>{translateAvailability(flat.availabilityStatus, lang)}</span>
                        </span>
                        <span className="text-[#4F524F]">
                          {floorDisplay} · {furnishingDisplay}
                        </span>
                      </div>

                      <h3 className="font-serif text-2xl text-[#1C1E1C] leading-snug">
                        {displayTitle}
                      </h3>

                      <div className="flex items-baseline gap-1.5 mt-2 mb-5">
                        {flat.monthlyRent > 0 ? (
                          <>
                            <span className="text-2xl font-bold text-[#1C1E1C] tabular-nums">
                              {formatINR(flat.monthlyRent)}
                            </span>
                            <span className="text-xs text-[#4F524F]">
                              {lang === 'hi' ? '/ माह' : '/ month'}
                            </span>
                          </>
                        ) : (
                          <span className="text-lg font-semibold text-[#1C1E1C]">
                            {lang === 'hi'
                              ? 'मासिक किराया पूछताछ पर'
                              : 'Monthly Rent on Enquiry'}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-y-3 gap-x-4 py-4 border-y border-[#E4DDD3] text-xs text-[#4F524F]">
                        <div className="flex items-center gap-2">
                          <BedDouble className="w-4 h-4 text-[#B68D40] shrink-0" />
                          <span className="tabular-nums">
                            {lang === 'hi'
                              ? flat.bedrooms === 2
                                ? '2 बड़े बेडरूम'
                                : `${flat.bedrooms} बेडरूम`
                              : flat.bedrooms === 2
                                ? '2 Big Bedrooms'
                                : `${flat.bedrooms} Bedrooms`}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Bath className="w-4 h-4 text-[#B68D40] shrink-0" />
                          <span className="tabular-nums">
                            {flat.bathrooms} {lang === 'hi' ? 'बाथरूम' : 'Bathrooms'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Maximize2 className="w-4 h-4 text-[#B68D40] shrink-0" />
                          <span className="tabular-nums">
                            {flat.carpetAreaSqFt > 0
                              ? `${flat.carpetAreaSqFt} ${lang === 'hi' ? 'वर्ग फीट' : 'sq. ft.'}`
                              : layoutLabel}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Building className="w-4 h-4 text-[#B68D40] shrink-0" />
                          <span>{floorDisplay}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Armchair className="w-4 h-4 text-[#B68D40] shrink-0" />
                          <span>{furnishingDisplay}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-[#B68D40] shrink-0" />
                          <span className="tabular-nums">
                            {flat.securityDeposit > 0
                              ? `${lang === 'hi' ? 'जमा' : 'Dep'}: ${formatINR(flat.securityDeposit)}`
                              : lang === 'hi'
                                ? 'मासिक किराया'
                                : 'Monthly Paying'}
                          </span>
                        </div>
                      </div>

                      {descDisplay && (
                        <p className="text-xs text-[#4F524F] mt-4 line-clamp-2 leading-relaxed">
                          {descDisplay}
                        </p>
                      )}
                    </div>

                    <div className="mt-6 flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => onSelectFlatForEnquiry(flat)}
                        disabled={flat.availabilityStatus === 'Rented'}
                        className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                          flat.availabilityStatus === 'Rented'
                            ? 'bg-[#E4DDD3] text-[#4F524F] cursor-not-allowed'
                            : 'bg-[#1C1E1C] hover:bg-[#B68D40] text-white cursor-pointer'
                        }`}
                      >
                        {flat.availabilityStatus === 'Rented'
                          ? lang === 'hi'
                            ? 'किराए पर दिया जा चुका है'
                            : 'Currently Rented'
                          : content.flatEnquireCtaLabel}
                      </button>
                      <button
                        type="button"
                        onClick={() => openModal(flat)}
                        className="px-4 py-2.5 rounded-lg border border-[#E4DDD3] hover:border-[#1C1E1C] text-xs font-medium text-[#1C1E1C] whitespace-nowrap transition-colors cursor-pointer"
                      >
                        {content.flatViewPhotosLabel}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Flat Detail & Photo Modal */}
      {activeFlat && (
        <div
          className="fixed inset-0 z-50 bg-[#1C1E1C]/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActiveFlat(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={lang === 'hi' ? 'फ्लैट विवरण' : 'Apartment details'}
            className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto border border-[#E4DDD3]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-72 sm:h-96 bg-[#1C1E1C]">
              <SafeImage
                src={activeFlat.photos?.[photoIndex] || ''}
                alt={`Flat ${activeFlat.flatNumber || ''} photo ${photoIndex + 1}`}
                className="w-full h-full object-cover"
              />

              <button
                type="button"
                aria-label="Close details modal"
                onClick={() => setActiveFlat(null)}
                className="absolute top-4 right-4 w-10 h-10 rounded-lg bg-white/95 text-[#1C1E1C] flex items-center justify-center hover:bg-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              {activeFlat.photos?.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous photo"
                    onClick={() =>
                      setPhotoIndex((p) =>
                        p === 0 ? activeFlat.photos.length - 1 : p - 1
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg bg-white/90 text-[#1C1E1C] flex items-center justify-center hover:bg-white cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next photo"
                    onClick={() =>
                      setPhotoIndex((p) => (p + 1) % activeFlat.photos.length)
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg bg-white/90 text-[#1C1E1C] flex items-center justify-center hover:bg-white cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded bg-[#1C1E1C]/80 text-white text-xs tabular-nums">
                    {photoIndex + 1} / {activeFlat.photos.length}
                  </div>
                </>
              )}
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[#936F2D] mb-1">
                    {translateAvailability(activeFlat.availabilityStatus, lang)} ·{' '}
                    {translateFloor(activeFlat.floorNumber, lang)}
                  </div>
                  <h3 className="font-serif text-3xl text-[#1C1E1C]">
                    {getFlatTitle(activeFlat)}
                  </h3>
                </div>

                <div className="sm:text-right">
                  {activeFlat.monthlyRent > 0 ? (
                    <div className="text-2xl font-bold text-[#1C1E1C] tabular-nums">
                      {formatINR(activeFlat.monthlyRent)}
                      <span className="text-sm font-normal text-[#4F524F]">
                        {lang === 'hi' ? ' / माह' : ' / month'}
                      </span>
                    </div>
                  ) : (
                    <div className="text-lg font-semibold text-[#1C1E1C]">
                      {lang === 'hi' ? 'मासिक किराया पूछताछ पर' : 'Monthly Rent on Enquiry'}
                    </div>
                  )}
                  <p className="text-xs text-[#4F524F] tabular-nums mt-0.5">
                    {activeFlat.securityDeposit > 0
                      ? `${lang === 'hi' ? 'सुरक्षा जमा' : 'Security Deposit'}: ${formatINR(activeFlat.securityDeposit)}`
                      : lang === 'hi'
                        ? 'मासिक भुगतान व्यवस्था'
                        : 'Monthly Paying Basis'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-[#E4DDD3] text-sm">
                <div>
                  <span className="text-xs text-[#4F524F] block">
                    {lang === 'hi' ? 'कमरे' : 'Layout'}
                  </span>
                  <strong className="text-[#1C1E1C] tabular-nums">
                    {lang === 'hi'
                      ? `${activeFlat.bedrooms} बेडरूम, ${activeFlat.bathrooms} बाथरूम`
                      : `${activeFlat.bedrooms} Bed, ${activeFlat.bathrooms} Bath`}
                  </strong>
                </div>
                <div>
                  <span className="text-xs text-[#4F524F] block">
                    {lang === 'hi' ? 'कॉन्फ़िगरेशन' : 'Configuration'}
                  </span>
                  <strong className="text-[#1C1E1C] tabular-nums">
                    {activeFlat.carpetAreaSqFt > 0
                      ? `${activeFlat.carpetAreaSqFt} ${lang === 'hi' ? 'वर्ग फीट' : 'sq. ft.'}`
                      : activeFlat.configurationLabel || `${activeFlat.bedrooms} BHK`}
                  </strong>
                </div>
                <div>
                  <span className="text-xs text-[#4F524F] block">
                    {lang === 'hi' ? 'मंज़िल' : 'Floor'}
                  </span>
                  <strong className="text-[#1C1E1C]">
                    {translateFloor(activeFlat.floorNumber, lang)}
                  </strong>
                </div>
                <div>
                  <span className="text-xs text-[#4F524F] block">
                    {lang === 'hi' ? 'फर्निशिंग' : 'Furnishing'}
                  </span>
                  <strong className="text-[#1C1E1C]">
                    {translateFurnishing(activeFlat.furnishingStatus, lang)}
                  </strong>
                </div>
              </div>

              {translateFlatDescription(activeFlat, lang) && (
                <p className="text-[#4F524F] text-sm leading-relaxed">
                  {translateFlatDescription(activeFlat, lang)}
                </p>
              )}

              <div className="pt-2 flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setActiveFlat(null)}
                  className="px-5 py-2.5 rounded-lg border border-[#E4DDD3] text-sm font-medium text-[#1C1E1C] hover:border-[#1C1E1C] cursor-pointer"
                >
                  {lang === 'hi' ? 'बंद करें' : 'Close'}
                </button>
                {activeFlat.availabilityStatus !== 'Rented' && (
                  <button
                    type="button"
                    onClick={() => {
                      const chosen = activeFlat;
                      setActiveFlat(null);
                      onSelectFlatForEnquiry(chosen);
                    }}
                    className="px-6 py-2.5 rounded-lg bg-[#B68D40] hover:bg-[#936F2D] text-white text-sm font-medium cursor-pointer"
                  >
                    {lang === 'hi' ? 'विज़िट बुक / पूछताछ करें' : 'Enquire / Schedule Visit'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
