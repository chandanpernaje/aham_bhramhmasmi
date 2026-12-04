import React from 'react';
import { ArticleItem } from '../data/articles';
import { X, Bookmark, Trash2, BookOpen } from 'lucide-react';
import { Language, UI_TEXT, getCategoryLabel } from '../lib/i18n';
import {
  getArticleCategories,
  getNoTranslateAttr,
  getNoTranslateClass,
  stripAsterisks,
} from '../lib/textUtils';

interface BookmarksModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDark: boolean;
  bookmarkedArticles: ArticleItem[];
  onRemoveBookmark: (id: string) => void;
  onSelectArticle: (article: ArticleItem) => void;
  lang?: Language;
  categoryMap?: Record<string, { kn: string; en: string }>;
}

export const BookmarksModal: React.FC<BookmarksModalProps> = ({
  isOpen,
  onClose,
  isDark,
  bookmarkedArticles,
  onRemoveBookmark,
  onSelectArticle,
  lang = 'kn',
  categoryMap,
}) => {
  if (!isOpen) return null;
  const t = UI_TEXT[lang];

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      <div onClick={onClose} className="fixed inset-0 bg-black/60 backdrop-blur-xs" />

      <div
        className={`relative w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] border ${isDark
            ? 'bg-[#1f1713] text-[#f2e7d5] border-[#85541e]/40'
            : 'bg-[#faf6f0] text-[#2c2018] border-[#c6923b]/30'
          }`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between px-5 py-4 border-b ${isDark ? 'border-[#85541e]/30 bg-[#261c17]' : 'border-[#c6923b]/20 bg-[#f2ece0]'
            }`}
        >
          <div className="flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-[#c6923b] fill-current" />
            <h2 className="font-serif font-bold text-base sm:text-lg">
              {t.savedArticles} ({bookmarkedArticles.length})
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label={t.close}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${isDark ? 'hover:bg-[#342720] text-[#c7b7a5]' : 'hover:bg-[#eae2d3] text-[#705e4f]'
              }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content list */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 divide-y divide-black/5 dark:divide-white/5 space-y-3">
          {bookmarkedArticles.length === 0 ? (
            <div className="text-center py-10 space-y-3">
              <Bookmark className="w-10 h-10 mx-auto text-[#c6923b]/40" />
              <p className="text-sm text-[#8c6d48]">
                {t.noBookmarks}
              </p>
              <p className="text-xs opacity-60 max-w-xs mx-auto">
                {t.bookmarkEmptyHint}
              </p>
            </div>
          ) : (
            bookmarkedArticles.map((article) => {
              const cleanTitle = stripAsterisks(article.title);
              const displayCats = getArticleCategories(article)
                .map((c) => getCategoryLabel(c, lang, categoryMap))
                .join(' · ');

              return (
                <div
                  key={article.id}
                  className="pt-3 first:pt-0 flex items-center justify-between gap-3 group"
                >
                  <div
                    onClick={() => {
                      onSelectArticle(article);
                      onClose();
                    }}
                    className="flex items-center gap-3 cursor-pointer flex-1 min-w-0"
                  >
                    <img
                      src={article.image}
                      alt={cleanTitle}
                      className="w-12 h-12 rounded-lg object-cover border border-[#c6923b]/30 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <h3
                        translate={getNoTranslateAttr(cleanTitle)}
                        className={`font-serif text-sm font-semibold truncate group-hover:text-[#c6923b] transition-colors ${getNoTranslateClass(cleanTitle)}`}
                      >
                        {cleanTitle}
                      </h3>
                      <div className="text-[11px] text-[#8c6d48] flex items-center gap-1.5 mt-0.5 truncate">
                        <span>{displayCats}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => {
                        onSelectArticle(article);
                        onClose();
                      }}
                      title={t.readMore}
                      className="p-1.5 rounded text-[#c6923b] hover:bg-[#c6923b]/10 transition-colors cursor-pointer"
                    >
                      <BookOpen className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onRemoveBookmark(article.id)}
                      title={lang === 'kn' ? 'ತೆಗೆದುಹಾಕಿ' : 'Remove'}
                      className="p-1.5 rounded text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
