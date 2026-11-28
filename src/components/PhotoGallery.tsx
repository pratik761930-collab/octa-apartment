import React, { useEffect, useMemo, useState } from 'react';
import { X, ChevronLeft, ChevronRight, Film } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useProperty } from '../context/PropertyContext';
import { GALLERY_CATEGORIES } from '../data/defaults';
import {
  getLocalizedSiteContent,
  translateGalleryCategory,
  translateGalleryPhoto
} from '../data/translations';
import SafeImage from './SafeImage';

export default function PhotoGallery() {
  const { building, gallery } = useProperty();
  const { lang } = useLanguage();
  const content = getLocalizedSiteContent(building, lang);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const localizedGallery = useMemo(
    () => gallery.map((item) => translateGalleryPhoto(item, lang)),
    [gallery, lang]
  );

  const filtered = useMemo(() => {
    if (selectedCategory === 'All') return localizedGallery;
    return localizedGallery.filter((g) => g.category === selectedCategory);
  }, [localizedGallery, selectedCategory]);

  const categories = ['All', ...GALLERY_CATEGORIES] as const;

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight' && filtered.length > 1) {
        setLightboxIdx((i) => (i === null ? 0 : (i + 1) % filtered.length));
      }
      if (e.key === 'ArrowLeft' && filtered.length > 1) {
        setLightboxIdx((i) => (i === null ? 0 : i === 0 ? filtered.length - 1 : i - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIdx, filtered.length]);

  return (
    <section id="gallery" className="py-20 sm:py-24 bg-[#1C1E1C] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-sm font-medium text-[#D4B475]">{content.galleryEyebrow}</p>
            <h2 className="font-serif text-3xl sm:text-5xl text-white mt-1.5 text-balance">
              {content.galleryHeading}
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  setLightboxIdx(null);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#B68D40] text-white'
                    : 'bg-white/10 text-[#F3EFEA] hover:bg-white/20'
                }`}
              >
                {translateGalleryCategory(cat, lang)}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-12 text-center border border-white/10 rounded-2xl">
            <p className="text-[#F3EFEA]/75 text-sm">
              {lang === 'hi'
                ? `${translateGalleryCategory(selectedCategory as typeof categories[number], lang)} श्रेणी में अभी कोई फोटो या वीडियो नहीं जोड़ा गया है।`
                : `No media items have been added under ${selectedCategory} yet.`}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((photo, index) => {
              const isVideo = photo.mediaType === 'video';
              return (
                <button
                  key={photo.id || index}
                  type="button"
                  onClick={() => setLightboxIdx(index)}
                  className="group relative aspect-[4/3] rounded-2xl overflow-hidden bg-white/5 text-left focus-visible:outline-2 focus-visible:outline-[#D4B475] cursor-pointer"
                >
                  {isVideo ? (
                    <video
                      src={photo.url}
                      muted
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <SafeImage
                      src={photo.url}
                      alt={photo.caption || photo.category}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1C1E1C]/85 via-transparent to-transparent flex flex-col justify-end p-5">
                    <span className="text-xs font-medium text-[#D4B475] inline-flex items-center gap-1.5">
                      {isVideo && <Film className="w-3.5 h-3.5" />}
                      <span>{translateGalleryCategory(photo.category, lang)}</span>
                    </span>
                    {photo.caption && (
                      <span className="text-sm text-white font-medium mt-0.5 line-clamp-1">
                        {photo.caption}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      {lightboxIdx !== null && filtered[lightboxIdx] && (
        <div
          className="fixed inset-0 z-50 bg-black/92 flex items-center justify-center p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            type="button"
            aria-label="Close gallery lightbox"
            onClick={() => setLightboxIdx(null)}
            className="absolute top-5 right-5 w-11 h-11 rounded-lg bg-white/15 text-white flex items-center justify-center hover:bg-white/25 cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>

          {filtered.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous media"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((i) =>
                    i === null ? 0 : i === 0 ? filtered.length - 1 : i - 1
                  );
                }}
                className="absolute left-4 w-11 h-11 rounded-lg bg-white/15 text-white flex items-center justify-center hover:bg-white/25 cursor-pointer"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                aria-label="Next media"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((i) => (i === null ? 0 : (i + 1) % filtered.length));
                }}
                className="absolute right-4 w-11 h-11 rounded-lg bg-white/15 text-white flex items-center justify-center hover:bg-white/25 cursor-pointer"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <div
            className="max-w-5xl max-h-[85vh] flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            {filtered[lightboxIdx].mediaType === 'video' ? (
              <video
                src={filtered[lightboxIdx].url}
                controls
                autoPlay
                className="max-h-[75vh] w-auto rounded-xl bg-black"
              />
            ) : (
              <SafeImage
                src={filtered[lightboxIdx].url}
                alt={filtered[lightboxIdx].caption || 'Property photograph'}
                className="max-h-[75vh] w-auto rounded-xl object-contain"
              />
            )}
            <div className="text-center mt-4">
              <span className="text-xs font-medium text-[#D4B475]">
                {translateGalleryCategory(filtered[lightboxIdx].category, lang)}
              </span>
              {filtered[lightboxIdx].caption && (
                <p className="text-white text-sm mt-1">{filtered[lightboxIdx].caption}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
