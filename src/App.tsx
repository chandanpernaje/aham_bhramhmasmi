import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { ARTICLES, ArticleItem } from './data/articles';
import { api, CategoryItem, PublicPlaylistItem } from './lib/api';
import { TopNavbar } from './components/TopNavbar';
import { HeroHeader } from './components/HeroHeader';
import { ArticleCard } from './components/ArticleCard';
import { ArticleModal } from './components/ArticleModal';
import { BookmarksModal } from './components/BookmarksModal';
import { Footer } from './components/Footer';
import { Search, X, Sparkles, BookOpen, ListMusic } from 'lucide-react';
import { Language, UI_TEXT, getCategoryLabel } from './lib/i18n';
import { getArticleCategories, getNoTranslateAttr, getNoTranslateClass } from './lib/textUtils';

const FALLBACK_CATEGORIES: CategoryItem[] = [
  { _id: 'c1', name: 'ಸೌಂದರ್ಯಲಹರೀ', labelEn: 'Saundaryalahari', order: 1 },
  { _id: 'c2', name: 'ಗರುಡಪುರಾಣ', labelEn: 'Garuda Purana', order: 2 },
  { _id: 'c3', name: 'ಸಾಮೋಪಾಸನೆ', labelEn: 'Samopasana', order: 3 },
  { _id: 'c4', name: 'ಶಂಕರತತ್ತ್ವ', labelEn: 'Shankara Philosophy', order: 4 },
];

export default function App() {
  // Theme, Language & Reading preferences (Persisted in localStorage)
  const [isDark, setIsDark] = useState<boolean>(() => {
    return localStorage.getItem('sn_theme') === 'dark';
  });
  const [lang, setLang] = useState<Language>(() => {
    return (localStorage.getItem('sn_lang') as Language) || 'kn';
  });
  const [fontSize, setFontSize] = useState<'normal' | 'large' | 'larger'>(() => {
    return (localStorage.getItem('sn_font_size') as 'normal' | 'large' | 'larger') || 'normal';
  });
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('sn_bookmarks') || '[]');
    } catch {
      return [];
    }
  });

  // UI state
  const [articles, setArticles] = useState<ArticleItem[]>(ARTICLES);
  const [categories, setCategories] = useState<CategoryItem[]>(FALLBACK_CATEGORIES);
  const [playlists, setPlaylists] = useState<PublicPlaylistItem[]>([]);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedArticle, setSelectedArticle] = useState<ArticleItem | null>(null);
  const [isArticleModalOpen, setIsArticleModalOpen] = useState(false);
  const [isBookmarksOpen, setIsBookmarksOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const t = UI_TEXT[lang];

  const loadPublicData = useCallback(() => {
    api.listArticles()
      .then((items) => {
        if (Array.isArray(items)) {
          setArticles(items);
        }
      })
      .catch((err) => {
        console.warn('API unavailable, keeping default articles:', err);
      });

    api.listCategories()
      .then((cats) => {
        if (cats && cats.length > 0) {
          setCategories(cats);
        }
      })
      .catch(() => {});

    api.listPlaylists()
      .then((pls) => {
        if (Array.isArray(pls)) {
          setPlaylists(pls);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadPublicData();
    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        loadPublicData();
      }
    };
    window.addEventListener('focus', loadPublicData);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    return () => {
      window.removeEventListener('focus', loadPublicData);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [loadPublicData]);

  // Sync theme
  useEffect(() => {
    localStorage.setItem('sn_theme', isDark ? 'dark' : 'light');
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  // Sync language & document metadata
  useEffect(() => {
    localStorage.setItem('sn_lang', lang);
    document.documentElement.lang = lang;
    document.title = t.docTitleHome;
  }, [lang, t.docTitleHome]);

  // Sync font size
  useEffect(() => {
    localStorage.setItem('sn_font_size', fontSize);
  }, [fontSize]);

  // Sync bookmarks
  useEffect(() => {
    localStorage.setItem('sn_bookmarks', JSON.stringify(bookmarkedIds));
  }, [bookmarkedIds]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  };

  const handleToggleBookmark = (id: string) => {
    if (bookmarkedIds.includes(id)) {
      setBookmarkedIds(bookmarkedIds.filter((bId) => bId !== id));
      showToast(lang === 'kn' ? 'ಲೇಖನವನ್ನು ಪಟ್ಟಿಯಿಂದ ತೆಗೆಯಲಾಗಿದೆ' : 'Removed from bookmarks');
    } else {
      setBookmarkedIds([...bookmarkedIds, id]);
      showToast(lang === 'kn' ? 'ಲೇಖನವನ್ನು ಉಳಿಸಲಾಗಿದೆ ✓' : 'Article bookmarked ✓');
    }
  };

  const handleShare = async (article: ArticleItem) => {
    const shareUrl = `${window.location.origin}/article/${article.id}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: article.title,
          text: `${article.title} — ${t.siteTitle}`,
          url: shareUrl,
        });
        showToast(lang === 'kn' ? 'ಹಂಚಿಕೊಳ್ಳಲಾಗಿದೆ!' : 'Shared successfully!');
        return;
      } catch {
        // Fallback to clipboard if share was cancelled or failed
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(article.id);
      showToast(t.linkCopied);
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      showToast(lang === 'kn' ? 'ಲಿಂಕ್ ಕಾಪಿ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ' : 'Could not copy link');
    }
  };

  const handleOpenArticle = (article: ArticleItem) => {
    setSelectedArticle(article);
    setIsArticleModalOpen(true);
  };

  const handleCycleFontSize = () => {
    if (fontSize === 'normal') setFontSize('large');
    else if (fontSize === 'large') setFontSize('larger');
    else setFontSize('normal');
  };

  // Build map of category name -> localized labels
  const categoryMap = useMemo(() => {
    const m: Record<string, { kn: string; en: string }> = {};
    for (const c of categories) {
      m[c.name] = { kn: c.name, en: c.labelEn || c.name };
    }
    return m;
  }, [categories]);

  const selectedPlaylist = useMemo(
    () => playlists.find((pl) => pl._id === selectedPlaylistId) || null,
    [playlists, selectedPlaylistId]
  );

  const activeBaseArticles = useMemo(
    () => (selectedPlaylist ? selectedPlaylist.articles : articles),
    [selectedPlaylist, articles]
  );

  // Multi-category filtered articles calculation
  const filteredArticles = useMemo(() => {
    return activeBaseArticles.filter((art) => {
      const artCats = getArticleCategories(art);
      const matchesCategory =
        selectedCategory === 'all' || artCats.includes(selectedCategory);

      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        art.title.toLowerCase().includes(q) ||
        art.summary.toLowerCase().includes(q) ||
        artCats.some((c) => c.toLowerCase().includes(q)) ||
        (art.scriptureRef && art.scriptureRef.toLowerCase().includes(q));

      return matchesCategory && matchesSearch;
    });
  }, [activeBaseArticles, selectedCategory, searchQuery]);

  const bookmarkedArticlesList = useMemo(() => {
    return articles.filter((a) => bookmarkedIds.includes(a.id));
  }, [articles, bookmarkedIds]);

  const { orderedCategoryIds, categoryCounts } = useMemo(() => {
    const counts: Record<string, number> = { all: activeBaseArticles.length };
    const knownNames = new Set<string>(categories.map((c) => c.name));

    for (const c of categories) counts[c.name] = 0;

    activeBaseArticles.forEach((a) => {
      const artCats = getArticleCategories(a);
      artCats.forEach((c) => {
        knownNames.add(c);
        counts[c] = (counts[c] || 0) + 1;
      });
    });

    return { orderedCategoryIds: Array.from(knownNames), categoryCounts: counts };
  }, [activeBaseArticles, categories]);

  const fontSizeClass =
    fontSize === 'larger'
      ? 'text-lg [&_h1]:text-4xl sm:[&_h1]:text-6xl [&_h2]:text-2xl sm:[&_h2]:text-4xl [&_h3]:text-lg sm:[&_h3]:text-xl'
      : fontSize === 'large'
      ? 'text-base [&_h1]:text-3xl sm:[&_h1]:text-5xl [&_h2]:text-xl sm:[&_h2]:text-3xl [&_h3]:text-base sm:[&_h3]:text-lg'
      : '';

  return (
    <div
      className={`min-h-screen transition-colors duration-300 ${
        isDark ? 'bg-[#18120e] text-[#f2e7d5]' : 'bg-[#faf7f2] text-[#2c221e]'
      } ${fontSizeClass}`}
    >
      {/* Top Navbar */}
      <TopNavbar
        onOpenBookmarks={() => setIsBookmarksOpen(true)}
        bookmarksCount={bookmarkedIds.length}
        isDark={isDark}
        onToggleTheme={() => setIsDark(!isDark)}
        fontSize={fontSize}
        onCycleFontSize={handleCycleFontSize}
        onOpenSearch={() => {
          const el = document.getElementById('search-input');
          el?.focus();
          el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }}
        lang={lang}
        onToggleLang={() => setLang((l) => (l === 'kn' ? 'en' : 'kn'))}
      />

      {/* Hero Header with Full-Width Shankaracharya Artwork */}
      <HeroHeader
        isDark={isDark}
        lang={lang}
        onExploreClick={() => {
          const el = document.getElementById('articles-section');
          el?.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      {/* Main Content Area */}
      <main className="mx-auto max-w-7xl 2xl:max-w-[1600px] px-4 sm:px-6 lg:px-10 py-6 sm:py-8 md:py-10">
        {/* Section 1: Published Articles */}
        <section id="articles-section" className="scroll-mt-20">
          {/* Top Divider */}
          <div className="ornament-divider mb-6">
            <span className="text-[#c6923b] text-base select-none">✦</span>
          </div>

          <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-8">
            <h2 className="text-xl sm:text-3xl font-bold font-serif text-balance">
              {t.articlesTitle}
            </h2>
            <p
              className={`mt-2 text-xs sm:text-sm leading-relaxed ${
                isDark ? 'text-[#b8a694]' : 'text-[#625143]'
              }`}
            >
              {t.articlesSubtitle}
            </p>
          </div>

          {/* Public Playlists Showcase */}
          <div className="mb-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-serif text-sm sm:text-base font-bold flex items-center gap-2">
                <ListMusic className="w-4 h-4 text-[#c6923b]" />
                <span>{t.playlistsTitle}</span>
              </h3>
              {selectedPlaylist && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPlaylistId(null);
                    setSelectedCategory('all');
                  }}
                  className="text-xs font-semibold text-[#c6923b] hover:underline cursor-pointer"
                >
                  {t.clearPlaylistBtn}
                </button>
              )}
            </div>

            {playlists.length === 0 ? (
              <div
                className={`rounded-xl border px-4 py-3 text-xs flex items-center gap-2 ${
                  isDark ? 'bg-[#221a15] border-[#85541e]/30 text-[#b8a694]' : 'bg-white border-[#c6923b]/20 text-[#625143]'
                }`}
              >
                <ListMusic className="w-4 h-4 text-[#c6923b] shrink-0" />
                <span>{t.noPlaylistsYet}</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPlaylistId(null);
                    setSelectedCategory('all');
                  }}
                  className={`text-left rounded-xl border p-3.5 transition-all cursor-pointer flex items-center justify-between gap-3 ${
                    selectedPlaylistId === null
                      ? 'bg-[#c6923b] text-white border-[#c6923b] shadow-sm'
                      : isDark
                        ? 'bg-[#221a15] border-[#85541e]/35 text-[#e8d9c5] hover:border-[#c6923b]'
                        : 'bg-white border-[#c6923b]/25 text-[#2c221e] hover:border-[#c6923b]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-serif font-bold text-sm truncate">{t.allPlaylistsLabel}</div>
                    <div className={`text-[11px] mt-0.5 ${selectedPlaylistId === null ? 'text-white/85' : 'opacity-65'}`}>
                      {articles.length} {t.playlistArticlesCount}
                    </div>
                  </div>
                  <BookOpen className="w-4 h-4 shrink-0 opacity-80" />
                </button>

                {playlists.map((pl) => {
                  const isActive = selectedPlaylistId === pl._id;
                  const accent = pl.accentColor || '#c6923b';
                  return (
                    <button
                      key={pl._id}
                      type="button"
                      onClick={() => {
                        setSelectedPlaylistId((prev) => (prev === pl._id ? null : pl._id));
                        setSelectedCategory('all');
                      }}
                      style={{
                        borderTopWidth: '3px',
                        borderTopColor: accent,
                        ...(isActive
                          ? { backgroundColor: `${accent}18`, borderColor: accent }
                          : {}),
                      }}
                      className={`text-left rounded-xl border p-3.5 transition-all cursor-pointer flex items-start justify-between gap-3 ${
                        isActive
                          ? 'shadow-sm ring-1'
                          : isDark
                            ? 'bg-[#221a15] border-[#85541e]/35 text-[#e8d9c5] hover:border-[#c6923b]'
                            : 'bg-white border-[#c6923b]/25 text-[#2c221e] hover:border-[#c6923b]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div
                          translate={getNoTranslateAttr(pl.title)}
                          className={`font-serif font-bold text-sm truncate ${getNoTranslateClass(pl.title)}`}
                        >
                          {pl.title}
                        </div>
                        {pl.description && (
                          <p
                            translate={getNoTranslateAttr(pl.description)}
                            className={`text-[11px] opacity-70 line-clamp-1 mt-0.5 ${getNoTranslateClass(pl.description)}`}
                          >
                            {pl.description}
                          </p>
                        )}
                      </div>
                      <span
                        className="text-[11px] font-bold px-2 py-0.5 rounded-full text-white shrink-0"
                        style={{ backgroundColor: accent }}
                      >
                        {pl.articles.length} {t.playlistArticlesCount}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Search Bar */}
          <div className="mb-6 space-y-4">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              {/* Search input */}
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8c6d48]" />
                <input
                  id="search-input"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className={`w-full pl-10 pr-9 py-2.5 text-xs sm:text-sm rounded-xl border outline-none transition-all ${
                    isDark
                      ? 'bg-[#221a15] border-[#85541e]/40 text-[#f5ebd7] placeholder-[#8c6d48] focus:border-[#c6923b] focus:ring-1 focus:ring-[#c6923b]'
                      : 'bg-white border-[#c6923b]/30 text-[#2c221e] placeholder-[#8c6d48] focus:border-[#c6923b] focus:ring-1 focus:ring-[#c6923b]'
                  }`}
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    aria-label={t.clearSearch}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#8c6d48] hover:text-[#c6923b]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Category Filter Chips (Dynamic + Multi-category aware) */}
            <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 scrollbar-none">
              <button
                onClick={() => setSelectedCategory('all')}
                className={`whitespace-nowrap px-3 py-2 sm:py-1.5 text-xs font-medium rounded-lg transition-all duration-200 cursor-pointer active:scale-95 shrink-0 ${
                  selectedCategory === 'all'
                    ? 'bg-[#c6923b] text-white shadow-sm'
                    : isDark
                    ? 'bg-[#241a14] text-[#c7b7a5] hover:bg-[#2e231e]'
                    : 'bg-[#ede5d6] text-[#5c493a] hover:bg-[#e4dac8]'
                }`}
              >
                {`${getCategoryLabel('all', lang, categoryMap)} (${categoryCounts.all})`}
              </button>

              {orderedCategoryIds.map((catId) => {
                const isActive = selectedCategory === catId;
                return (
                  <button
                    key={catId}
                    onClick={() => setSelectedCategory(catId)}
                    className={`whitespace-nowrap px-3 py-2 sm:py-1.5 text-xs font-medium rounded-lg transition-all duration-200 cursor-pointer active:scale-95 shrink-0 ${
                      isActive
                        ? 'bg-[#c6923b] text-white shadow-sm'
                        : isDark
                        ? 'bg-[#241a14] text-[#c7b7a5] hover:bg-[#2e231e]'
                        : 'bg-[#ede5d6] text-[#5c493a] hover:bg-[#e4dac8]'
                    }`}
                  >
                    {`${getCategoryLabel(catId, lang, categoryMap)} (${categoryCounts[catId] || 0})`}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Playlist Header Banner */}
          {selectedPlaylist && (
            <div
              className={`mb-5 rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                isDark ? 'bg-[#221a15] border-[#85541e]/40' : 'bg-white border-[#c6923b]/30'
              }`}
              style={{ borderLeftWidth: '4px', borderLeftColor: selectedPlaylist.accentColor || '#c6923b' }}
            >
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#c6923b] flex items-center gap-1.5">
                  <ListMusic className="w-3.5 h-3.5" />
                  <span>{t.viewingPlaylistLabel} · {selectedPlaylist.articles.length} {t.playlistArticlesCount}</span>
                </div>
                <h3
                  translate={getNoTranslateAttr(selectedPlaylist.title)}
                  className={`font-serif font-bold text-base sm:text-lg mt-0.5 ${getNoTranslateClass(selectedPlaylist.title)}`}
                >
                  {selectedPlaylist.title}
                </h3>
                {selectedPlaylist.description && (
                  <p
                    translate={getNoTranslateAttr(selectedPlaylist.description)}
                    className={`text-xs opacity-75 mt-0.5 ${getNoTranslateClass(selectedPlaylist.description)}`}
                  >
                    {selectedPlaylist.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedPlaylistId(null);
                  setSelectedCategory('all');
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#c6923b]/40 text-[#c6923b] hover:bg-[#c6923b]/10 cursor-pointer shrink-0"
              >
                {t.clearPlaylistBtn}
              </button>
            </div>
          )}

          {/* Active filter summary if searching */}
          {searchQuery && (
            <div className="mb-4 text-xs text-[#8c6d48] flex items-center justify-between">
              <span>
                {lang === 'kn'
                  ? `"${searchQuery}" ಫಲಿತಾಂಶಗಳು: ${filteredArticles.length} ಲೇಖನಗಳು`
                  : `"${searchQuery}" results: ${filteredArticles.length} articles`}
              </span>
              <button
                onClick={() => setSearchQuery('')}
                className="underline hover:text-[#c6923b] cursor-pointer"
              >
                {t.clearFilter}
              </button>
            </div>
          )}

          {/* Articles List View */}
          {filteredArticles.length === 0 ? (
            <div className="text-center py-16 px-4 space-y-4 rounded-2xl border border-dashed border-[#c6923b]/30">
              <BookOpen className="w-12 h-12 mx-auto text-[#c6923b]/40" />
              <h3 className="font-serif text-lg font-bold">{t.noArticlesFound}</h3>
              <p className="text-xs sm:text-sm text-[#8c6d48] max-w-sm mx-auto">
                {selectedPlaylist && selectedPlaylist.articles.length === 0 && !searchQuery
                  ? t.emptyPlaylistMsg
                  : t.noArticlesDesc}
              </p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                  setSelectedPlaylistId(null);
                }}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#c6923b] text-white shadow cursor-pointer hover:bg-[#b07e2c] transition-colors"
              >
                {t.showAllArticles}
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {filteredArticles.map((article) => (
                <ArticleCard
                  key={article.id}
                  article={article}
                  isDark={isDark}
                  isBookmarked={bookmarkedIds.includes(article.id)}
                  onToggleBookmark={handleToggleBookmark}
                  onSelectArticle={handleOpenArticle}
                  onShare={handleShare}
                  lang={lang}
                  categoryMap={categoryMap}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <Footer isDark={isDark} lang={lang} />

      {/* Article Preview / Reading Modal */}
      <ArticleModal
        article={selectedArticle}
        isOpen={isArticleModalOpen}
        isDark={isDark}
        isBookmarked={selectedArticle ? bookmarkedIds.includes(selectedArticle.id) : false}
        onClose={() => {
          setIsArticleModalOpen(false);
          setSelectedArticle(null);
        }}
        onToggleBookmark={handleToggleBookmark}
        onShare={handleShare}
        copiedId={copiedId}
        lang={lang}
        categoryMap={categoryMap}
      />

      {/* Bookmarks Drawer Modal */}
      <BookmarksModal
        isOpen={isBookmarksOpen}
        onClose={() => setIsBookmarksOpen(false)}
        isDark={isDark}
        bookmarkedArticles={bookmarkedArticlesList}
        onRemoveBookmark={handleToggleBookmark}
        onSelectArticle={handleOpenArticle}
        lang={lang}
        categoryMap={categoryMap}
      />

      {/* Toast Notification Alert */}
      {toastMessage && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-2rem)] w-max flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#251e1a] text-[#f7eee2] text-xs font-medium shadow-2xl border border-[#c6923b]/50 text-center">
          <Sparkles className="w-3.5 h-3.5 text-[#c6923b] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
