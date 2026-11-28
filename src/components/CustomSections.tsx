import React from 'react';
import { ArrowRight, Download } from 'lucide-react';
import { useProperty } from '../context/PropertyContext';
import { isSafePublicUrl } from '../utils/formatters';
import SafeImage from './SafeImage';

export default function CustomSections() {
  const { building } = useProperty();
  const sections = (building.customSections || []).filter((s) => s.enabled && s.title.trim());

  if (sections.length === 0) return null;

  return (
    <>
      {sections.map((sec, idx) => {
        const hasMedia = sec.mediaUrl && sec.mediaKind !== 'none' && isSafePublicUrl(sec.mediaUrl);
        const safeCtaUrl = isSafePublicUrl(sec.ctaUrl) ? sec.ctaUrl : '#contact';
        const isDarkBg = idx % 2 === 1;

        return (
          <section
            key={sec.id || idx}
            className={`py-20 sm:py-24 border-b border-[#E4DDD3] ${
              isDarkBg ? 'bg-[#F3EFEA]' : 'bg-[#FAF9F6]'
            }`}
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div
                className={`grid gap-10 lg:gap-14 items-center ${
                  hasMedia ? 'lg:grid-cols-12' : 'max-w-4xl'
                }`}
              >
                <div className={hasMedia ? 'lg:col-span-6 space-y-4' : 'space-y-4'}>
                  {sec.eyebrow && (
                    <p className="text-sm font-medium text-[#936F2D]">{sec.eyebrow}</p>
                  )}
                  <h2 className="font-serif text-3xl sm:text-5xl text-[#1C1E1C] leading-tight text-balance">
                    {sec.title}
                  </h2>
                  {sec.body && (
                    <div className="text-sm sm:text-base text-[#4F524F] leading-relaxed whitespace-pre-line">
                      {sec.body}
                    </div>
                  )}

                  {sec.ctaLabel && (
                    <div className="pt-2">
                      <a
                        href={safeCtaUrl}
                        target={safeCtaUrl.startsWith('http') ? '_blank' : undefined}
                        rel={safeCtaUrl.startsWith('http') ? 'noopener noreferrer' : undefined}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#1C1E1C] hover:bg-[#B68D40] text-white text-sm font-medium transition-colors"
                      >
                        <span>{sec.ctaLabel}</span>
                        <ArrowRight className="w-4 h-4" />
                      </a>
                    </div>
                  )}
                </div>

                {hasMedia && (
                  <div className="lg:col-span-6">
                    {sec.mediaKind === 'image' && (
                      <div className="rounded-2xl overflow-hidden border border-[#E4DDD3] bg-white aspect-[4/3]">
                        <SafeImage
                          src={sec.mediaUrl}
                          alt={sec.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    {sec.mediaKind === 'video' && (
                      <div className="rounded-2xl overflow-hidden border border-[#E4DDD3] bg-[#1C1E1C] aspect-video">
                        <video
                          src={sec.mediaUrl}
                          controls
                          preload="metadata"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    {sec.mediaKind === 'document' && (
                      <div className="p-8 rounded-2xl border border-[#E4DDD3] bg-white flex flex-col items-start gap-4">
                        <p className="text-sm font-medium text-[#1C1E1C]">
                          Attached Document / File
                        </p>
                        <a
                          href={sec.mediaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#B68D40] hover:bg-[#936F2D] text-white text-sm font-medium transition-colors"
                        >
                          <Download className="w-4 h-4" />
                          <span>Open / Download Attachment</span>
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>
        );
      })}
    </>
  );
}
