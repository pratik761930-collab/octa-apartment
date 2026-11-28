import React from 'react';
import { Download, ExternalLink, FileText, Film, Music, File as FileIcon } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useProperty } from '../context/PropertyContext';
import { getLocalizedSiteContent } from '../data/translations';
import { formatFileSize, isSafePublicUrl } from '../utils/formatters';
import SafeImage from './SafeImage';

export default function PublicUploadsSection() {
  const { building, publicUploads } = useProperty();
  const { lang } = useLanguage();
  const content = getLocalizedSiteContent(building, lang);

  if (publicUploads.length === 0) return null;

  const translateMediaKind = (kind: string) => {
    if (lang === 'en') return kind;
    if (kind === 'image') return 'फ़ोटो';
    if (kind === 'video') return 'वीडियो';
    if (kind === 'audio') return 'ऑडियो';
    if (kind === 'document') return 'दस्तावेज़';
    return 'फ़ाइल';
  };

  return (
    <section id="downloads" className="py-20 sm:py-24 bg-[#FAF9F6] border-b border-[#E4DDD3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <p className="text-sm font-medium text-[#936F2D]">{content.uploadsEyebrow}</p>
          <h2 className="font-serif text-3xl sm:text-5xl text-[#1C1E1C] mt-1.5 text-balance">
            {content.uploadsHeading}
          </h2>
          {content.uploadsSubtitle && (
            <p className="text-[#4F524F] mt-3 text-sm sm:text-base">{content.uploadsSubtitle}</p>
          )}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {publicUploads.map((item) => {
            const safeUrl = isSafePublicUrl(item.url) ? item.url : '#';
            return (
              <article
                key={item.id}
                className="bg-white rounded-2xl border border-[#E4DDD3] overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {item.mediaKind === 'image' ? (
                    <div className="aspect-[16/10] bg-[#F3EFEA] overflow-hidden">
                      <SafeImage
                        src={safeUrl}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : item.mediaKind === 'video' ? (
                    <div className="aspect-[16/10] bg-[#1C1E1C]">
                      <video
                        src={safeUrl}
                        controls
                        preload="metadata"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="p-6 pb-0">
                      <div className="w-11 h-11 rounded-xl bg-[#F3EFEA] text-[#B68D40] flex items-center justify-center">
                        {item.mediaKind === 'audio' ? (
                          <Music className="w-5 h-5" />
                        ) : item.mediaKind === 'document' ? (
                          <FileText className="w-5 h-5" />
                        ) : (
                          <FileIcon className="w-5 h-5" />
                        )}
                      </div>
                    </div>
                  )}

                  <div className="p-6 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#936F2D] font-medium">
                      <span className="inline-flex items-center gap-1 capitalize">
                        {item.mediaKind === 'video' && <Film className="w-3.5 h-3.5" />}
                        <span>{translateMediaKind(item.mediaKind)}</span>
                      </span>
                      <span className="text-[#4F524F] tabular-nums">
                        {formatFileSize(item.sizeBytes)}
                      </span>
                    </div>

                    <h3 className="font-serif text-2xl text-[#1C1E1C] leading-snug">
                      {item.title}
                    </h3>

                    {item.description && (
                      <p className="text-xs sm:text-sm text-[#4F524F] leading-relaxed">
                        {item.description}
                      </p>
                    )}

                    {item.mediaKind === 'audio' && (
                      <audio src={safeUrl} controls className="w-full pt-2" />
                    )}
                  </div>
                </div>

                <div className="px-6 pb-6">
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={item.mediaKind === 'document' || item.mediaKind === 'other' ? item.fileName : undefined}
                    className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-lg bg-[#1C1E1C] hover:bg-[#B68D40] text-white text-xs font-medium transition-colors"
                  >
                    {item.mediaKind === 'document' || item.mediaKind === 'other' ? (
                      <>
                        <Download className="w-3.5 h-3.5" />
                        <span>
                          {lang === 'hi'
                            ? `डाउनलोड करें (${item.fileName.split('.').pop()?.toUpperCase() || 'फ़ाइल'})`
                            : `Download ${item.fileName.split('.').pop()?.toUpperCase() || 'File'}`}
                        </span>
                      </>
                    ) : (
                      <>
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>{lang === 'hi' ? 'मीडिया खोलें' : 'Open Media'}</span>
                      </>
                    )}
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
