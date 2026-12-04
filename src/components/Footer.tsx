import React from 'react';
import { ArrowUp } from 'lucide-react';
import { Language, UI_TEXT } from '../lib/i18n';

interface FooterProps {
  isDark: boolean;
  lang?: Language;
}

export const Footer: React.FC<FooterProps> = ({ isDark, lang = 'kn' }) => {
  const t = UI_TEXT[lang];

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer
      id="about-section"
      className={`border-t transition-colors mt-20 py-12 text-center ${isDark
          ? 'border-[#85541e]/40 bg-[#16100c] text-[#bdae9c]'
          : 'border-[#c6923b]/30 bg-[#f4ece0] text-[#5e4d3f]'
        }`}
    >
      <div className="mx-auto max-w-7xl 2xl:max-w-[1600px] px-5 sm:px-6 lg:px-10 space-y-6">
        {/* Sacred Sanskrit OM Ornament */}
        <div className="ornament-divider mx-auto max-w-xs">
          <span className="text-[#c6923b] font-serif font-bold text-sm tracking-widest select-none">
            ॥ ॐ ॥
          </span>
        </div>

        {/* Site Identity & Mission Statement */}
        <div className="max-w-xl mx-auto space-y-2">
          <h3 className="font-serif text-lg font-bold text-[#c6923b]">
            {t.siteTitle}
          </h3>
          <p className="text-xs sm:text-sm leading-relaxed">
            {t.footerDesc}
          </p>
        </div>

        {/* Back to top & Copyright */}
        <div className="pt-6 border-t border-black/5 dark:border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <p>© {new Date().getFullYear()} {t.siteTitle}. {t.footerNote}</p>

          <button
            onClick={scrollToTop}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-colors cursor-pointer active:scale-95 ${isDark
                ? 'border-[#85541e]/40 hover:bg-[#261c17] text-[#e0cfbb]'
                : 'border-[#c6923b]/30 hover:bg-[#eae2d3] text-[#5a483a]'
              }`}
          >
            <span>{lang === 'kn' ? 'ಮೇಲಕ್ಕೆ ಹೋಗಿ' : 'Back to Top'}</span>
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </footer>
  );
};
