import React from "react";
import { Moon, Sun, Type, Search, Bookmark } from "lucide-react";
import { Language, UI_TEXT } from "../lib/i18n";
import { LanguageToggle } from "./LanguageToggle";

interface TopNavbarProps {
  onOpenBookmarks: () => void;
  bookmarksCount: number;
  isDark: boolean;
  onToggleTheme: () => void;
  fontSize: "normal" | "large" | "larger";
  onCycleFontSize: () => void;
  onOpenSearch: () => void;
  lang: Language;
  onToggleLang: () => void;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({
  onOpenBookmarks,
  bookmarksCount,
  isDark,
  onToggleTheme,
  fontSize,
  onCycleFontSize,
  onOpenSearch,
  lang,
  onToggleLang,
}) => {
  const t = UI_TEXT[lang];

  return (
    <header
      className={`sticky top-0 z-40 w-full backdrop-blur-md transition-colors border-b ${isDark
          ? "bg-[#1a1411]/90 border-[#85541e]/30 text-[#f5ebd7]"
          : "bg-[#faf7f2]/90 border-[#c6923b]/25 text-[#2c221e]"
        }`}
    >
      <div className="mx-auto max-w-7xl 2xl:max-w-[1600px] px-3 sm:px-6 lg:px-10 h-14 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-2">
        {/* Brand Zone */}
        <a
          href="/"
          className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c6923b] rounded-md px-1 py-1"
        >
          <span className="text-[#c6923b] font-serif text-lg sm:text-2xl font-bold tracking-tight select-none shrink-0">
            ॐ
          </span>
          <div className="flex flex-col min-w-0">
            <span className="font-serif font-bold text-sm sm:text-lg tracking-tight group-hover:text-[#c6923b] transition-colors leading-tight truncate">
              {t.siteTitle}
            </span>
            <span className="text-[10px] uppercase tracking-wider opacity-60 hidden sm:inline truncate">
              {t.siteSubtitle}
            </span>
          </div>
        </a>

        {/* Action Controls */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Language Switcher Pill ([ EN | KN ]) */}
          <LanguageToggle lang={lang} onToggle={onToggleLang} isDark={isDark} />

          {/* Quick Search */}
          <button
            onClick={onOpenSearch}
            aria-label={t.searchPlaceholder}
            title={t.searchPlaceholder}
            className={`p-1.5 sm:p-2 rounded-lg transition-colors flex items-center justify-center cursor-pointer ${isDark
                ? "hover:bg-[#2e231e] text-[#e0cfbb]"
                : "hover:bg-[#efe6d6] text-[#6b5847]"
              }`}
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Saved Bookmarks */}
          <button
            onClick={onOpenBookmarks}
            aria-label={t.savedArticles}
            title={t.savedArticles}
            className={`relative p-1.5 sm:p-2 rounded-lg transition-colors flex items-center justify-center cursor-pointer ${isDark
                ? "hover:bg-[#2e231e] text-[#e0cfbb]"
                : "hover:bg-[#efe6d6] text-[#6b5847]"
              }`}
          >
            <Bookmark className="w-4 h-4" />
            {bookmarksCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-[#c6923b] text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold">
                {bookmarksCount}
              </span>
            )}
          </button>

          {/* Font Size Adjuster */}
          <button
            onClick={onCycleFontSize}
            aria-label={lang === 'en' ? 'Adjust font size' : 'ಅಕ್ಷರ ಗಾತ್ರ ಬದಲಾಯಿಸಿ'}
            title={
              lang === 'en'
                ? `Font size: ${fontSize === 'normal' ? 'Normal' : fontSize === 'large' ? 'Large' : 'Extra Large'}`
                : `ಅಕ್ಷರ ಗಾತ್ರ: ${fontSize === 'normal' ? 'ಸಾಮಾನ್ಯ' : fontSize === 'large' ? 'ದೊಡ್ಡದು' : 'ಅತಿ ದೊಡ್ಡದು'}`
            }
            className={`px-1.5 sm:px-2 py-1 text-xs font-semibold rounded-lg transition-colors flex items-center gap-0.5 sm:gap-1 cursor-pointer ${isDark
                ? "hover:bg-[#2e231e] text-[#e0cfbb] border border-[#85541e]/40"
                : "hover:bg-[#efe6d6] text-[#6b5847] border border-[#c6923b]/30"
              }`}
          >
            <Type className="w-3.5 h-3.5" />
            <span className="text-[11px]">
              {fontSize === "normal"
                ? "A"
                : fontSize === "large"
                  ? "A+"
                  : "A++"}
            </span>
          </button>

          {/* Dark / Parchment Theme Toggle */}
          <button
            onClick={onToggleTheme}
            aria-label={
              lang === 'en'
                ? isDark ? 'Light mode' : 'Dark mode'
                : isDark ? 'ಬೆಳಕಿನ ಮೋಡ್' : 'ಕತ್ತಲೆಯ ಮೋಡ್'
            }
            title={
              lang === 'en'
                ? isDark ? 'Switch to Light mode' : 'Switch to Dark mode'
                : isDark ? 'ಬೆಳಕಿನ ಮೋಡ್' : 'ಕತ್ತಲೆಯ ಮೋಡ್'
            }
            className={`p-1.5 sm:p-2 rounded-lg transition-colors flex items-center justify-center cursor-pointer ${isDark
                ? "hover:bg-[#2e231e] text-[#d9aa52]"
                : "hover:bg-[#efe6d6] text-[#8c571e]"
              }`}
          >
            {isDark ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
