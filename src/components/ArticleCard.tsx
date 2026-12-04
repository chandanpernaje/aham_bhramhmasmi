import React, { useState } from "react";
import { ArticleItem } from "../data/articles";
import { Bookmark, Share2 } from "lucide-react";
import { Language, getCategoryLabel } from "../lib/i18n";
import {
  getArticleCategories,
  getNoTranslateAttr,
  getNoTranslateClass,
  stripAsterisks,
} from "../lib/textUtils";

interface ArticleCardProps {
  article: ArticleItem;
  isDark: boolean;
  isBookmarked: boolean;
  onToggleBookmark: (id: string) => void;
  onSelectArticle: (article: ArticleItem) => void;
  onShare: (article: ArticleItem) => void;
  lang?: Language;
  categoryMap?: Record<string, { kn: string; en: string }>;
}

export const ArticleCard: React.FC<ArticleCardProps> = ({
  article,
  isDark,
  isBookmarked,
  onToggleBookmark,
  onSelectArticle,
  onShare,
  lang = "kn",
  categoryMap,
}) => {
  const [imgError, setImgError] = useState(false);
  const categories = getArticleCategories(article);
  const displayCategories = categories.map((c) =>
    getCategoryLabel(c, lang, categoryMap),
  );
  const cleanTitle = stripAsterisks(article.title);
  const cleanSummary = stripAsterisks(article.summary);
  const publisherName =
    article.publishedBy && typeof article.publishedBy === "object"
      ? article.publishedBy.name
      : "";

  return (
    <div
      className={`group relative flex flex-col sm:flex-row items-stretch overflow-hidden rounded-xl border transition-all duration-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 ${
        isDark
          ? "border-[#85541e]/30 bg-[#221a15] hover:border-[#c6923b]"
          : "border-[#c6923b]/25 bg-white hover:border-[#c6923b]"
      }`}
    >
      {/* Thumbnail Image */}
      <div
        onClick={() => onSelectArticle(article)}
        className="relative w-full sm:w-48 sm:min-w-[12rem] h-44 sm:h-auto overflow-hidden bg-[#ecdcc5] cursor-pointer"
      >
        {!imgError ? (
          <img
            src={article.image}
            alt={cleanTitle}
            loading="lazy"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#f0e6d6] text-[#c6923b] font-serif text-3xl">
            ॐ
          </div>
        )}
      </div>

      {/* Content Box */}
      <div className="flex flex-1 min-w-0 flex-col justify-between p-4 sm:p-5">
        <div>
          <h3
            onClick={() => onSelectArticle(article)}
            translate={getNoTranslateAttr(cleanTitle)}
            className={`font-serif text-base sm:text-lg font-bold leading-snug break-words group-hover:text-[#c6923b] transition-colors cursor-pointer ${getNoTranslateClass(cleanTitle)}`}
          >
            {cleanTitle}
          </h3>

          {publisherName && (
            <span className="mt-1 inline-flex rounded-full bg-[#c6923b]/10 px-2 py-0.5 text-[10px] font-semibold text-[#8b6424]">
              {lang === "kn" ? "ಪ್ರಕಟಿಸಿದವರು" : "Published by"}: {publisherName}
            </span>
          )}

          <p
            onClick={() => onSelectArticle(article)}
            translate={getNoTranslateAttr(cleanSummary)}
            className={`mt-2 text-xs sm:text-sm line-clamp-2 leading-relaxed cursor-pointer ${
              isDark ? "text-[#b8a694]" : "text-[#625143]"
            } ${getNoTranslateClass(cleanSummary)}`}
          >
            {cleanSummary}
          </p>
        </div>

        {/* Footer Bar: "ವಿಸ್ತೃತವಾಗಿ ಓದಿ →" + Category Tags inline on the same row */}
        <div className="mt-4 flex items-center justify-between gap-3 border-t pt-3 border-black/5 dark:border-white/5">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 min-w-0">
            <button
              onClick={() => onSelectArticle(article)}
              className="text-xs font-semibold text-[#c6923b] hover:text-[#9a6f23] transition-colors cursor-pointer inline-flex items-center gap-1 shrink-0"
            >
              <span>
                {lang === "kn" ? "ವಿಸ್ತೃತವಾಗಿ ಓದಿ" : "Read in detail"}
              </span>
              <span>→</span>
            </button>

            {displayCategories.map((label, idx) => (
              <span
                key={idx}
                className="font-semibold text-[#c6923b] uppercase tracking-wider text-[11px] bg-[#c6923b]/10 border border-[#c6923b]/20 px-2 py-0.5 rounded-md whitespace-nowrap"
              >
                {label}
              </span>
            ))}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => onShare(article)}
              title={lang === "kn" ? "ಹಂಚಿಕೊಳ್ಳಿ" : "Share"}
              aria-label={lang === "kn" ? "ಹಂಚಿಕೊಳ್ಳಿ" : "Share"}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                isDark
                  ? "hover:bg-[#342720] text-[#c7b7a5]"
                  : "hover:bg-[#f2ece0] text-[#705e4f]"
              }`}
            >
              <Share2 className="w-4 h-4" />
            </button>

            <button
              onClick={() => onToggleBookmark(article.id)}
              title={
                isBookmarked
                  ? lang === "kn"
                    ? "ಉಳಿಸಲಾಗಿದೆ"
                    : "Bookmarked"
                  : lang === "kn"
                    ? "ನಂತರ ಓದಲು ಉಳಿಸಿ"
                    : "Bookmark"
              }
              aria-label={
                isBookmarked
                  ? lang === "kn"
                    ? "ಉಳಿಸಲಾಗಿದೆ"
                    : "Bookmarked"
                  : lang === "kn"
                    ? "ಉಳಿಸಿ"
                    : "Bookmark"
              }
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                isBookmarked
                  ? "text-[#c6923b]"
                  : isDark
                    ? "hover:bg-[#342720] text-[#c7b7a5]"
                    : "hover:bg-[#f2ece0] text-[#705e4f]"
              }`}
            >
              <Bookmark
                className={`w-4 h-4 ${isBookmarked ? "fill-current" : ""}`}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
