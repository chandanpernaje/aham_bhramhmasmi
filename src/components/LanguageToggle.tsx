import React from 'react';
import type { Language } from '../lib/i18n';

interface LanguageToggleProps {
  lang: Language;
  onToggle: () => void;
  isDark?: boolean;
  className?: string;
}

/**
 * Pill language switch matching the requested [ EN | KN ] orange-accent design.
 */
export const LanguageToggle: React.FC<LanguageToggleProps> = ({
  lang,
  onToggle,
  isDark = false,
  className = '',
}) => {
  const isKn = lang === 'kn';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isKn}
      onClick={onToggle}
      aria-label={isKn ? 'Switch language to English' : 'ಭಾಷೆಯನ್ನು ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಿ'}
      title={isKn ? 'Switch options to English (EN)' : 'ಆಯ್ಕೆಗಳನ್ನು ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಿ (KN)'}
      translate="no"
      className={`notranslate relative inline-flex h-8 w-[68px] shrink-0 items-center rounded-full border p-[3px] transition-colors cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7a00] ${
        isDark
          ? 'bg-[#2a211c] border-[#f5ebd7]/25 hover:border-[#f5ebd7]/45'
          : 'bg-[#3d322c]/90 border-[#2c221e]/25 hover:bg-[#332924]'
      } ${className}`}
    >
      {/* Sliding saffron-orange active pill */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-[2px] h-[26px] w-[30px] rounded-full bg-gradient-to-br from-[#ff921c] to-[#f96800] shadow-md transition-transform duration-200 ease-out ${
          isKn ? 'translate-x-[32px]' : 'translate-x-0'
        }`}
      />

      <span
        className={`relative z-10 w-1/2 text-center font-sans text-[11px] font-extrabold tracking-wider transition-colors duration-200 ${
          !isKn ? 'text-white' : 'text-white/55'
        }`}
      >
        EN
      </span>
      <span
        className={`relative z-10 w-1/2 text-center font-sans text-[11px] font-extrabold tracking-wider transition-colors duration-200 ${
          isKn ? 'text-white' : 'text-white/55'
        }`}
      >
        KN
      </span>
    </button>
  );
};
