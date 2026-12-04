import React, { useEffect } from "react";
import { ArticleItem } from "../data/articles";
import {
  X,
  Bookmark,
  Share2,
  Check,
  ScrollText,
} from "lucide-react";
import { Language, UI_TEXT, getCategoryLabel } from "../lib/i18n";
import {
  getArticleCategories,
  getNoTranslateAttr,
  getNoTranslateClass,
  stripAsterisks,
} from "../lib/textUtils";

interface ArticleModalProps {
  article: ArticleItem | null;
  isOpen: boolean;
  isDark: boolean;
  isBookmarked: boolean;
  onClose: () => void;
  onToggleBookmark: (id: string) => void;
  onShare: (article: ArticleItem) => void;
  copiedId: string | null;
  lang?: Language;
  categoryMap?: Record<string, { kn: string; en: string }>;
}

export const ArticleModal: React.FC<ArticleModalProps> = ({
  article,
  isOpen,
  isDark,
  isBookmarked,
  onClose,
  onToggleBookmark,
  onShare,
  copiedId,
  lang = 'kn',
  categoryMap,
}) => {
  const t = UI_TEXT[lang];

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  if (!isOpen || !article) return null;

  const categories = getArticleCategories(article);
  const displayCategory = categories.map((c) => getCategoryLabel(c, lang, categoryMap)).join(' · ');
  const cleanTitle = stripAsterisks(article.title);
  const cleanSummary = stripAsterisks(article.summary);
  const cleanScripture = stripAsterisks(article.scriptureRef);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 md:p-6 overflow-y-auto"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/65 backdrop-blur-sm transition-opacity"
      />

      {/* Modal Container */}
      <div
        className={`relative w-full sm:max-w-2xl md:max-w-3xl lg:max-w-4xl max-h-[92vh] sm:max-h-[85vh] rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col transition-all transform duration-300 ${
          isDark
            ? "bg-[#1f1713] text-[#f2e7d5] border sm:border-[#85541e]/40"
            : "bg-[#faf6f0] text-[#2c2018] border sm:border-[#c6923b]/30"
        }`}
      >
        {/* Header Bar */}
        <div
          className={`flex items-center justify-between px-5 py-3.5 border-b ${
            isDark
              ? "border-[#85541e]/30 bg-[#261c17]"
              : "border-[#c6923b]/20 bg-[#f2ece0]"
          }`}
        >
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#c6923b]">
            <ScrollText className="w-4 h-4 shrink-0" />
            <span>{displayCategory}</span>
            {cleanScripture && (
              <>
                <span aria-hidden="true" className="opacity-40">·</span>
                <span
                  translate={getNoTranslateAttr(cleanScripture)}
                  className={`opacity-80 font-normal ${getNoTranslateClass(cleanScripture)}`}
                >
                  {cleanScripture}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onToggleBookmark(article.id)}
              aria-label={isBookmarked ? t.bookmarkedLabel : t.bookmarkLabel}
              title={isBookmarked ? t.bookmarkedLabel : t.bookmarkSaveTitle}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                isBookmarked
                  ? "text-[#c6923b] bg-[#c6923b]/10"
                  : isDark
                    ? "text-[#c7b7a5] hover:bg-[#342720]"
                    : "text-[#705e4f] hover:bg-[#eae2d3]"
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? "fill-current" : ""}`} />
            </button>

            <button
              onClick={() => onShare(article)}
              aria-label={lang === 'kn' ? 'ಹಂಚಿಕೊಳ್ಳಿ' : 'Share'}
              title={lang === 'kn' ? 'ಹಂಚಿಕೊಳ್ಳಿ' : 'Share'}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                copiedId === article.id
                  ? "text-emerald-500 bg-emerald-500/10"
                  : isDark
                    ? "text-[#c7b7a5] hover:bg-[#342720]"
                    : "text-[#705e4f] hover:bg-[#eae2d3]"
              }`}
            >
              {copiedId === article.id ? (
                <Check className="w-4 h-4" />
              ) : (
                <Share2 className="w-4 h-4" />
              )}
            </button>

            <button
              onClick={onClose}
              aria-label={t.close}
              title={t.close}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                isDark
                  ? "text-[#c7b7a5] hover:bg-[#342720] hover:text-white"
                  : "text-[#705e4f] hover:bg-[#eae2d3] hover:text-black"
              }`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body Content */}
        <div className="p-4 sm:p-7 overflow-y-auto space-y-5 sm:space-y-6">
          {/* Main Visual & Title */}
          <div className="flex flex-row gap-3.5 sm:gap-5 items-start">
            <img
              src={article.image}
              alt={cleanTitle}
              className="w-24 h-24 sm:w-44 sm:h-44 rounded-xl object-cover object-top border-2 border-[#c6923b]/30 shadow-md shrink-0"
            />
            <div className="flex-1 min-w-0 space-y-1.5 sm:space-y-2">
              <div className="text-xs text-[#8c6d48] flex items-center gap-2">
                <span>{t.scholarlyArticle}</span>
              </div>
              <h2
                id="modal-title"
                translate={getNoTranslateAttr(cleanTitle)}
                className={`font-serif text-lg sm:text-2xl font-bold leading-snug tracking-tight break-words ${getNoTranslateClass(cleanTitle)}`}
              >
                {cleanTitle}
              </h2>
            </div>
          </div>

          {/* Detailed Summary */}
          <div
            className={`p-4 rounded-xl border leading-relaxed text-sm sm:text-base ${
              isDark
                ? "bg-[#291e18] border-[#85541e]/30 text-[#dfd0be]"
                : "bg-[#f4efe4] border-[#c6923b]/25 text-[#423326]"
            }`}
          >
            <h3 className="text-xs uppercase tracking-wider font-bold text-[#c6923b] mb-2">
              {t.summaryAndBackground}
            </h3>
            <p
              translate={getNoTranslateAttr(cleanSummary)}
              className={getNoTranslateClass(cleanSummary)}
            >
              {cleanSummary}
            </p>
          </div>

          {/* Key Highlights */}
          {article.keyPoints && article.keyPoints.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold tracking-wide text-[#c6923b]">
                {t.keyPointsTitle}
              </h3>
              <ul className="space-y-2">
                {article.keyPoints.map((rawPt, idx) => {
                  const pt = stripAsterisks(rawPt);
                  if (!pt) return null;
                  return (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-xs sm:text-sm"
                    >
                      <span className="text-[#c6923b] font-bold text-base leading-none">
                        ✦
                      </span>
                      <span
                        translate={getNoTranslateAttr(pt)}
                        className={`${isDark ? "text-[#cfbeab]" : "text-[#534335]"} ${getNoTranslateClass(pt)}`}
                      >
                        {pt}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Scripture Citation Note */}
          <div className="pt-2 text-xs text-[#8c6d48] border-t border-black/5 dark:border-white/5 flex flex-wrap items-center justify-between gap-2">
            <span>
              {t.scriptureRef}:{" "}
              <span
                translate={getNoTranslateAttr(cleanScripture || t.defaultScripture)}
                className={getNoTranslateClass(cleanScripture || t.defaultScripture)}
              >
                {cleanScripture || t.defaultScripture}
              </span>
            </span>
            <span>{t.discourseSubtitle}</span>
          </div>
        </div>

        {/* Footer Actions */}
        <div
          className={`p-4 sm:p-5 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-5 border-t flex flex-wrap items-center justify-between gap-3 ${
            isDark
              ? "border-[#85541e]/30 bg-[#261c17]"
              : "border-[#c6923b]/20 bg-[#f2ece0]"
          }`}
        >
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={onClose}
              className={`flex-1 sm:flex-none px-4 py-2.5 text-xs sm:text-sm font-medium rounded-lg transition-colors border cursor-pointer ${
                isDark
                  ? "border-[#85541e]/40 text-[#c7b7a5] hover:bg-[#342720]"
                  : "border-[#c6923b]/30 text-[#625143] hover:bg-[#eae2d3]"
              }`}
            >
              {t.close}
            </button>

            <a
              href={`/article/${article.id}`}
              onClick={(e) => {
                if (!e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
                  e.preventDefault();
                  onClose();
                  window.history.pushState(null, '', `/article/${article.id}`);
                  window.dispatchEvent(new PopStateEvent('popstate'));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              className="flex-1 sm:flex-none px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors border text-center cursor-pointer bg-[#c6923b] text-white hover:bg-[#9a6f23] border-[#c6923b]"
            >
              {t.readMore}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
