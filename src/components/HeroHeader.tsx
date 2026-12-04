import React from 'react';
import { BookOpen } from 'lucide-react';
import { Language, UI_TEXT } from '../lib/i18n';

interface HeroHeaderProps {
  isDark: boolean;
  onExploreClick: () => void;
  lang?: Language;
}

export const HeroHeader: React.FC<HeroHeaderProps> = ({
  isDark,
  onExploreClick,
  lang = 'kn',
}) => {
  const t = UI_TEXT[lang];

  return (
    <header
      className={`relative overflow-hidden border-b border-[#c6923b]/30 transition-colors ${
        isDark ? 'bg-[#18120e]' : 'bg-[#faf7f2]'
      }`}
    >
      {/* Full-Screen Width Shankaracharya Showcase Image */}
      <div className="relative w-full h-[52vh] min-h-[320px] max-h-[480px] sm:h-[62vh] sm:max-h-[560px] md:h-[calc(100vh-4rem)] md:min-h-[420px] md:max-h-[56.25vw] overflow-hidden">
        {/* Mobile portrait image (preserved as approved) */}
        <img
          src="/images/shankaracharya.jpg"
          alt={t.heroImageAlt}
          className="md:hidden h-full w-full object-cover object-[50%_14%] select-none"
          loading="eager"
        />

        {/* Desktop 16:9 full-screen full image */}
        <img
          src="/images/shankaracharya-desktop.jpg"
          alt={t.heroImageAlt}
          className="hidden md:block h-full w-full object-cover object-center select-none"
          loading="eager"
        />

        {/* Seamless bottom transition into the text section below */}
        <div
          aria-hidden="true"
          className={`pointer-events-none z-20 absolute inset-x-0 bottom-0 h-20 sm:h-28 md:h-24 bg-gradient-to-t ${
            isDark
              ? 'from-[#18120e] via-[#18120e]/65 to-transparent'
              : 'from-[#faf7f2] via-[#faf7f2]/65 to-transparent'
          }`}
        />
      </div>

      {/* Text Content & Glowing CTA directly below the full-screen image */}
      <div className="relative mx-auto max-w-7xl 2xl:max-w-[1600px] px-4 sm:px-6 lg:px-10 pt-2 pb-10 sm:pt-4 sm:pb-14 text-center">
        {/* Kicker label */}
        <div className="flex items-center justify-center gap-2">
          <span className="h-px w-6 sm:w-10 bg-[#c6923b]/60" />
          <p className="text-xs sm:text-sm font-semibold tracking-[0.25em] text-[#c6923b] uppercase">
            {t.heroKicker}
          </p>
          <span className="h-px w-6 sm:w-10 bg-[#c6923b]/60" />
        </div>

        {/* Main Heading */}
        <h1
          className={`mt-3 text-2xl sm:text-4xl md:text-5xl font-bold font-serif leading-snug tracking-tight text-balance ${
            isDark ? 'text-[#faf3e3]' : 'text-[#251b14]'
          }`}
        >
          {t.heroTitle}
        </h1>

        {/* Secondary Subtitle */}
        <p
          className={`mx-auto mt-3 sm:mt-4 max-w-2xl text-sm sm:text-base md:text-lg leading-relaxed text-balance ${
            isDark ? 'text-[#c7b7a5]' : 'text-[#625143]'
          }`}
        >
          {t.heroSubtitle}
        </p>

        {/* Quick CTA Action */}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={onExploreClick}
            className={`btn-multicolor-glow flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-[#1a1411] bg-gradient-to-r from-[#d8a349] to-[#bf8c35] hover:from-[#e2b05b] hover:to-[#cd983f] hover:-translate-y-0.5 hover:shadow-lg transition-all duration-300 shadow-md active:scale-95 touch-manipulation cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c6923b] focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${
              isDark ? 'focus-visible:ring-offset-[#18120e]' : 'focus-visible:ring-offset-[#faf7f2]'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>{t.exploreBtn}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
