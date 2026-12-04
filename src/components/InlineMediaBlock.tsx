import React, { useState } from 'react';
import { ExternalLink, Headphones, Link2, PlayCircle, Video } from 'lucide-react';
import type { SectionMediaItem } from '../data/articleDetails';
import type { Language } from '../lib/i18n';
import {
  getNoTranslateAttr,
  getNoTranslateClass,
  parseYouTubeEmbedUrl,
  stripAsterisks,
} from '../lib/textUtils';

function sanitizeSafeHref(raw: string): string {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (s.startsWith('/uploads/') || s.startsWith('/images/')) return s;
  try {
    const parsed = new URL(s);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return s;
  } catch {
    return '';
  }
  return '';
}

function getDisplayHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

interface InlineMediaBlockProps {
  item: SectionMediaItem;
  isDark: boolean;
  lang: Language;
}

export const InlineMediaBlock: React.FC<InlineMediaBlockProps> = ({ item, isDark, lang }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const safeUrl = sanitizeSafeHref(item.url);
  if (!safeUrl) return null;

  const cleanTitle = stripAsterisks(item.title || '');
  const cleanCaption = stripAsterisks(item.caption || '');
  const isEn = lang === 'en';

  const frameBorder = isDark
    ? 'border-[#85541e]/40 bg-[#201813]'
    : 'border-[#c6923b]/30 bg-[#f7f2e8]';

  // YouTube (or YouTube link dropped under Video)
  const yt = item.type === 'youtube' || item.type === 'video' ? parseYouTubeEmbedUrl(safeUrl) : null;
  if (yt) {
    return (
      <figure className={`my-5 rounded-xl border overflow-hidden shadow-xs ${frameBorder}`}>
        {cleanTitle && (
          <div className="px-4 py-2.5 border-b border-black/10 dark:border-white/10 flex items-center justify-between gap-2">
            <span
              translate={getNoTranslateAttr(cleanTitle)}
              className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold ${getNoTranslateClass(cleanTitle)}`}
            >
              <PlayCircle className="w-4 h-4 text-[#c6923b] shrink-0" />
              {cleanTitle}
            </span>
            <a
              href={yt.watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] text-[#c6923b] hover:underline inline-flex items-center gap-1 shrink-0"
            >
              YouTube <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}
        <div className="aspect-video w-full bg-black">
          <iframe
            src={yt.embedUrl}
            title={cleanTitle || 'YouTube Video'}
            className="w-full h-full border-0"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
        {(cleanCaption || !cleanTitle) && (
          <figcaption className="px-4 py-2.5 text-xs flex items-center justify-between gap-3 opacity-85">
            <span translate={getNoTranslateAttr(cleanCaption)} className={getNoTranslateClass(cleanCaption)}>
              {cleanCaption || (isEn ? 'Embedded YouTube video' : 'ಯೂಟ್ಯೂಬ್ ವೀಡಿಯೊ')}
            </span>
            {!cleanTitle && (
              <a
                href={yt.watchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] text-[#c6923b] hover:underline inline-flex items-center gap-1 shrink-0"
              >
                YouTube <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </figcaption>
        )}
      </figure>
    );
  }

  if (item.type === 'image') {
    return (
      <figure className={`my-5 rounded-xl border overflow-hidden shadow-xs ${frameBorder}`}>
        {!imgFailed ? (
          <div className={isDark ? 'bg-[#140f0c]' : 'bg-[#efe6d6]/55'}>
            <img
              src={safeUrl}
              alt={cleanTitle || cleanCaption || (isEn ? 'Article illustration' : 'ಲೇಖನದ ಚಿತ್ರ')}
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="w-full max-h-[540px] object-contain mx-auto block"
            />
          </div>
        ) : (
          <div className="p-4 text-xs flex items-center justify-between gap-2">
            <span className="opacity-75">{isEn ? 'Image unavailable inline' : 'ಚಿತ್ರ ಲೋಡ್ ಆಗಲಿಲ್ಲ'}</span>
            <a href={safeUrl} target="_blank" rel="noopener noreferrer" className="text-[#c6923b] hover:underline inline-flex items-center gap-1">
              {isEn ? 'Open image' : 'ಚಿತ್ರ ತೆರೆಯಿರಿ'} <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}
        {(cleanTitle || cleanCaption) && (
          <figcaption className="px-4 py-2.5 text-xs sm:text-[13px] border-t border-black/10 dark:border-white/10 space-y-0.5">
            {cleanTitle && (
              <div translate={getNoTranslateAttr(cleanTitle)} className={`font-semibold ${getNoTranslateClass(cleanTitle)}`}>
                {cleanTitle}
              </div>
            )}
            {cleanCaption && (
              <div translate={getNoTranslateAttr(cleanCaption)} className={`opacity-80 ${getNoTranslateClass(cleanCaption)}`}>
                {cleanCaption}
              </div>
            )}
          </figcaption>
        )}
      </figure>
    );
  }

  if (item.type === 'video') {
    return (
      <figure className={`my-5 rounded-xl border overflow-hidden shadow-xs ${frameBorder}`}>
        {cleanTitle && (
          <div className="px-4 py-2.5 border-b border-black/10 dark:border-white/10 flex items-center gap-1.5 text-xs sm:text-sm font-semibold">
            <Video className="w-4 h-4 text-[#c6923b] shrink-0" />
            <span translate={getNoTranslateAttr(cleanTitle)} className={getNoTranslateClass(cleanTitle)}>
              {cleanTitle}
            </span>
          </div>
        )}
        <video
          controls
          playsInline
          preload="metadata"
          src={safeUrl}
          className="w-full max-h-[540px] bg-black block"
        />
        {cleanCaption && (
          <figcaption
            translate={getNoTranslateAttr(cleanCaption)}
            className={`px-4 py-2.5 text-xs opacity-85 border-t border-black/10 dark:border-white/10 ${getNoTranslateClass(cleanCaption)}`}
          >
            {cleanCaption}
          </figcaption>
        )}
      </figure>
    );
  }

  if (item.type === 'audio') {
    return (
      <figure className={`my-5 rounded-xl border p-4 shadow-xs space-y-2.5 ${frameBorder}`}>
        <div className="flex items-start gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#c6923b]/15 text-[#c6923b] flex items-center justify-center shrink-0">
            <Headphones className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div
              translate={getNoTranslateAttr(cleanTitle)}
              className={`text-xs sm:text-sm font-semibold ${getNoTranslateClass(cleanTitle)}`}
            >
              {cleanTitle || (isEn ? 'Audio Recording' : 'ಶ್ರವಣ / ಆಡಿಯೋ')}
            </div>
            {cleanCaption && (
              <p
                translate={getNoTranslateAttr(cleanCaption)}
                className={`text-xs opacity-75 mt-0.5 ${getNoTranslateClass(cleanCaption)}`}
              >
                {cleanCaption}
              </p>
            )}
          </div>
        </div>
        <audio controls preload="metadata" src={safeUrl} className="w-full h-10" />
      </figure>
    );
  }

  // External link / reference card
  return (
    <a
      href={safeUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={`group my-4 flex items-center justify-between gap-3 rounded-xl border p-3.5 sm:p-4 transition-all hover:border-[#c6923b] shadow-xs ${frameBorder}`}
    >
      <div className="flex items-start gap-3 min-w-0">
        <div className="w-9 h-9 rounded-lg bg-[#c6923b]/15 text-[#c6923b] flex items-center justify-center shrink-0">
          <Link2 className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div
            translate={getNoTranslateAttr(cleanTitle)}
            className={`text-xs sm:text-sm font-semibold group-hover:text-[#c6923b] transition-colors truncate ${getNoTranslateClass(cleanTitle)}`}
          >
            {cleanTitle || getDisplayHost(safeUrl)}
          </div>
          {cleanCaption && (
            <p
              translate={getNoTranslateAttr(cleanCaption)}
              className={`text-xs opacity-80 mt-0.5 line-clamp-2 ${getNoTranslateClass(cleanCaption)}`}
            >
              {cleanCaption}
            </p>
          )}
          <div className="text-[11px] opacity-60 truncate mt-0.5">{safeUrl}</div>
        </div>
      </div>
      <ExternalLink className="w-4 h-4 text-[#c6923b] shrink-0 opacity-75 group-hover:opacity-100" />
    </a>
  );
};

export const SectionMediaList: React.FC<{
  items: SectionMediaItem[];
  isDark: boolean;
  lang: Language;
}> = ({ items, isDark, lang }) => {
  if (!items || items.length === 0) return null;
  return (
    <>
      {items.map((item, idx) => (
        <InlineMediaBlock key={item.id || `${item.type}-${idx}-${item.url}`} item={item} isDark={isDark} lang={lang} />
      ))}
    </>
  );
};
