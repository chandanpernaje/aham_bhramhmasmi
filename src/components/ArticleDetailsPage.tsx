import React, { useMemo, useState, useEffect } from 'react';
import { ArrowLeft, ScrollText, BookOpen, Moon, Sun } from 'lucide-react';
import { ArticleItem, ARTICLES } from '../data/articles';
import { ARTICLE_DETAILS, ArticleFullContent } from '../data/articleDetails';
import { api, CategoryItem } from '../lib/api';
import { buildPlan, useReadAloud } from '../lib/readAloud';
import { ReadableText, ReadAloudBar } from './ReadAloud';
import { LanguageToggle } from './LanguageToggle';
import { SectionMediaList } from './InlineMediaBlock';
import { Language, UI_TEXT, getCategoryLabel } from '../lib/i18n';
import {
  getArticleCategories,
  getNoTranslateAttr,
  getNoTranslateClass,
  groupSectionParagraphs,
  ParagraphBlock,
  partitionSectionMedia,
  stripAsterisks,
} from '../lib/textUtils';

interface ArticleDetailsPageProps {
  article?: ArticleItem;
  articleId?: string;
  lang?: Language;
}

export const ArticleDetailsPage: React.FC<ArticleDetailsPageProps> = ({
  article: initialArticle,
  articleId,
  lang: propLang,
}) => {
  const [isDark, setIsDark] = useState<boolean>(() => localStorage.getItem('sn_theme') === 'dark');
  const [lang, setLang] = useState<Language>(() => propLang || ((localStorage.getItem('sn_lang') as Language) || 'kn'));
  const [categoryList, setCategoryList] = useState<CategoryItem[]>([]);
  const t = UI_TEXT[lang];
  const effectiveId = articleId || initialArticle?.id || '';

  const [article, setArticle] = useState<ArticleItem | null>(() => {
    return initialArticle || ARTICLES.find((a) => a.id === effectiveId) || null;
  });

  useEffect(() => {
    localStorage.setItem('sn_theme', isDark ? 'dark' : 'light');
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  useEffect(() => {
    localStorage.setItem('sn_lang', lang);
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    if (article) {
      document.title = `${stripAsterisks(article.title)} | ${t.siteTitle}`;
    }
  }, [article, t.siteTitle]);

  useEffect(() => {
    api.listCategories()
      .then((cats) => {
        if (cats && cats.length > 0) setCategoryList(cats);
      })
      .catch(() => { });
  }, []);

  useEffect(() => {
    if (effectiveId) {
      api.getArticle(effectiveId)
        .then((fetched) => {
          if (fetched) setArticle(fetched);
        })
        .catch(() => {
          // keep fallback
        });
    }
  }, [effectiveId]);

  const categoryMap = useMemo(() => {
    const m: Record<string, { kn: string; en: string }> = {};
    for (const c of categoryList) {
      m[c.name] = { kn: c.name, en: c.labelEn || c.name };
    }
    return m;
  }, [categoryList]);

  const detail: ArticleFullContent | null = useMemo(() => {
    if (article?.sections && article.sections.length > 0) {
      return {
        id: article.id,
        title: stripAsterisks(article.title),
        subtitle: stripAsterisks(article.subtitle),
        sections: article.sections,
      };
    }
    return ARTICLE_DETAILS[effectiveId] || null;
  }, [article, effectiveId]);

  const processedSections = useMemo(() => {
    if (!detail) return [];
    return detail.sections.map((sec) => {
      const blocks = groupSectionParagraphs(sec.paragraphs || []);
      const { topMedia, afterBlockMedia, tailMedia } = partitionSectionMedia(sec.media, blocks);
      return {
        heading: stripAsterisks(sec.heading),
        blocks,
        topMedia,
        afterBlockMedia,
        tailMedia,
        quote: sec.quote
          ? {
            sanskrit: stripAsterisks(sec.quote.sanskrit),
            kannada: stripAsterisks(sec.quote.kannada),
            translation: stripAsterisks(sec.quote.translation),
          }
          : null,
        keyNotes: (sec.keyNotes || []).map(stripAsterisks).filter(Boolean),
      };
    });
  }, [detail]);

  // Build synchronized read-aloud plan using cleaned & grouped text blocks
  const { plan, keyIndex } = useMemo(() => {
    const texts: string[] = [];
    const keys: Record<string, number> = {};
    const add = (key: string, text?: string) => {
      if (text) {
        keys[key] = texts.length;
        texts.push(text);
      }
    };
    const titleText = stripAsterisks(detail?.title || article?.title);
    const subText = stripAsterisks(detail?.subtitle);
    add('title', titleText);
    add('subtitle', subText);

    processedSections.forEach((sec, sIdx) => {
      add(`${sIdx}:h`, sec.heading);
      sec.blocks.forEach((blk: ParagraphBlock, bIdx: number) => {
        if (blk.type === 'verse') {
          blk.lines.forEach((ln, lIdx) => add(`${sIdx}:b${bIdx}:l${lIdx}`, ln));
          if (blk.citation) add(`${sIdx}:b${bIdx}:cit`, blk.citation);
        } else {
          add(`${sIdx}:b${bIdx}`, blk.text);
        }
      });
      add(`${sIdx}:qs`, sec.quote?.sanskrit);
      add(`${sIdx}:qk`, sec.quote?.kannada);
      add(`${sIdx}:qt`, sec.quote?.translation);
      sec.keyNotes.forEach((n, nIdx) => add(`${sIdx}:k${nIdx}`, n));
    });

    if (!detail && article) add('summary', stripAsterisks(article.summary));
    const p = buildPlan(texts);
    return { plan: p, keyIndex: keys };
  }, [detail, article, processedSections]);

  const ra = useReadAloud('auto');
  const rd = (key: string, fallback: string) => {
    const i = keyIndex[key];
    return i === undefined ? (
      fallback
    ) : (
      <ReadableText sentences={plan.blocks[i]} offset={plan.offsets[i]} ra={ra} flat={plan.flat} lang={lang} />
    );
  };

  const scrollToSection = (idx: number) => {
    const el = document.getElementById(`sec-${idx}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleBack = (e: React.MouseEvent) => {
    if (!e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
      e.preventDefault();
      window.history.pushState(null, '', '/#articles-section');
      window.dispatchEvent(new PopStateEvent('popstate'));
      setTimeout(() => {
        const el = document.getElementById('articles-section');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 50);
    }
  };

  if (!article) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDark ? 'bg-[#18120e] text-[#f2e7d5]' : 'bg-[#faf7f2] text-[#2c221e]'}`}>
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[#c6923b] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-serif">{t.loadingArticle}</p>
        </div>
      </div>
    );
  }

  const displayTitle = stripAsterisks(detail?.title || article.title);
  const displaySubtitle = stripAsterisks(detail?.subtitle);
  const cleanScripture = stripAsterisks(article.scriptureRef);
  const displayCategories = getArticleCategories(article).map((c) => getCategoryLabel(c, lang, categoryMap));

  return (
    <div
      className={`min-h-screen transition-colors duration-300 ${isDark ? 'bg-[#18120e] text-[#f2e7d5]' : 'bg-[#faf7f2] text-[#2c221e]'
        }`}
    >
      <main className="w-full max-w-7xl 2xl:max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12 pt-5 sm:pt-8 pb-36 sm:pb-28">
        {/* Top Utility Strip (Mobile back + Language & Theme controls) */}
        <div className="flex items-center justify-between gap-3 mb-5">
          <a
            href="/#articles-section"
            onClick={handleBack}
            className={`lg:hidden inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors ${isDark
              ? 'border-[#85541e]/40 text-[#c7b7a5] hover:bg-[#342720]'
              : 'border-[#c6923b]/30 text-[#4a392c] hover:bg-[#eae2d3]'
              }`}
          >
            <ArrowLeft className="h-4 w-4" />
            {t.backToHome}
          </a>

          <div className="ml-auto flex items-center gap-2">
            <LanguageToggle
              lang={lang}
              onToggle={() => setLang((l) => (l === 'kn' ? 'en' : 'kn'))}
              isDark={isDark}
            />

            <button
              onClick={() => setIsDark((d) => !d)}
              aria-label={lang === 'en' ? (isDark ? 'Light mode' : 'Dark mode') : (isDark ? 'ಬೆಳಕಿನ ಮೋಡ್' : 'ಕತ್ತಲೆಯ ಮೋಡ್')}
              title={lang === 'en' ? (isDark ? 'Switch to Light mode' : 'Switch to Dark mode') : (isDark ? 'ಬೆಳಕಿನ ಮೋಡ್' : 'ಕತ್ತಲೆಯ ಮೋಡ್')}
              className={`p-2 rounded-lg border transition-colors cursor-pointer ${isDark
                ? 'border-[#85541e]/40 bg-[#261c17] text-[#d9aa52] hover:bg-[#342720]'
                : 'border-[#c6923b]/35 bg-[#f4ece0] text-[#7c4d0f] hover:bg-[#eae2d3]'
                }`}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Desktop 2-column Grid / Mobile 1-column Flow */}
        <div className="lg:grid lg:grid-cols-12 lg:gap-8 xl:gap-10 items-start">
          {/* Left Column / Desktop Sticky Sidebar */}
          <aside className="lg:col-span-4 xl:col-span-3.5 min-w-0 space-y-5 lg:sticky lg:top-8">
            {/* Desktop Back Button */}
            <div className="hidden lg:block">
              <a
                href="/#articles-section"
                onClick={handleBack}
                className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors w-full justify-center shadow-xs ${isDark
                  ? 'border-[#85541e]/40 text-[#f2e7d5] hover:bg-[#342720]'
                  : 'border-[#c6923b]/40 bg-white text-[#2c221e] hover:bg-[#eae2d3]'
                  }`}
              >
                <ArrowLeft className="h-4 w-4" />
                {t.backToHome}
              </a>
            </div>

            {/* Meta Information Card (no reading time) */}
            <div
              className={`rounded-2xl border p-4 sm:p-5 shadow-xs space-y-3.5 ${isDark ? 'bg-[#201813] border-[#85541e]/40' : 'bg-white border-[#c6923b]/30'
                }`}
            >
              <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[#c6923b]">
                <ScrollText className="h-4 w-4 shrink-0" />
                <span>{displayCategories.join(' · ')}</span>
              </div>

              {cleanScripture && (
                <div className="text-xs space-y-1 pt-2 border-t border-black/5 dark:border-white/5">
                  <span className="text-[11px] uppercase tracking-wider opacity-70 block">{t.scriptureRef}</span>
                  <p
                    translate={getNoTranslateAttr(cleanScripture)}
                    className={`font-medium opacity-95 ${getNoTranslateClass(cleanScripture)}`}
                  >
                    {cleanScripture}
                  </p>
                </div>
              )}
            </div>

            {/* Quick Section Jump Navigator — High Contrast / Dark Table of Contents */}
            {processedSections.some((s) => s.heading) && (
              <div
                className={`rounded-2xl border p-4 shadow-xs ${isDark
                  ? 'bg-[#201813] border-[#85541e]/50'
                  : 'bg-[#f4ece0] border-[#c6923b]/45'
                  }`}
              >
                <div
                  className={`flex items-center gap-2 text-xs font-bold mb-3 uppercase tracking-wider pb-2 border-b ${isDark
                    ? 'text-[#e5b35c] border-[#85541e]/30'
                    : 'text-[#5b380c] border-[#c6923b]/30'
                    }`}
                >
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.tableOfContents}</span>
                </div>
                <nav
                  aria-label={t.tableOfContents}
                  className="max-h-[45vh] overflow-y-auto space-y-1 pr-1 text-xs"
                >
                  {processedSections.map((section, sIdx) => {
                    if (!section.heading) return null;
                    return (
                      <button
                        key={sIdx}
                        onClick={() => scrollToSection(sIdx)}
                        translate={getNoTranslateAttr(section.heading)}
                        className={`w-full text-left py-1.5 px-2.5 rounded-md transition-colors line-clamp-2 cursor-pointer font-serif text-[13px] font-semibold ${isDark
                          ? 'text-[#f2e7d5] hover:bg-[#c6923b]/20 hover:text-[#ffd88c]'
                          : 'text-[#1b120c] hover:bg-[#c6923b]/20 hover:text-[#5c3608]'
                          } ${getNoTranslateClass(section.heading)}`}
                        title={section.heading}
                      >
                        {section.heading}
                      </button>
                    );
                  })}
                </nav>
              </div>
            )}
          </aside>

          {/* Right Column / Main Article Reading Area */}
          <article className="lg:col-span-8 xl:col-span-8.5 min-w-0 break-words space-y-6 mt-6 lg:mt-0">
            {/* Header */}
            <header className="space-y-3 pb-4 border-b border-black/10 dark:border-white/10">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#c6923b]">
                <span className="flex items-center gap-1.5">
                  <ScrollText className="h-3.5 w-3.5" />
                  <span>{displayCategories.join(' · ')}</span>
                </span>
                {cleanScripture && (
                  <>
                    <span aria-hidden="true" className="opacity-40">·</span>
                    <span
                      translate={getNoTranslateAttr(cleanScripture)}
                      className={`opacity-90 font-normal ${getNoTranslateClass(cleanScripture)}`}
                    >
                      {cleanScripture}
                    </span>
                  </>
                )}
              </div>

              <h1
                translate={getNoTranslateAttr(displayTitle)}
                className={`font-serif text-2xl sm:text-3xl lg:text-4xl font-bold leading-snug sm:leading-tight ${getNoTranslateClass(displayTitle)}`}
              >
                {rd('title', displayTitle)}
              </h1>

              {displaySubtitle && (
                <p
                  translate={getNoTranslateAttr(displaySubtitle)}
                  className={`text-sm sm:text-base font-medium leading-relaxed ${isDark ? 'text-[#cbb8a2]' : 'text-[#5b4736]'
                    } ${getNoTranslateClass(displaySubtitle)}`}
                >
                  {rd('subtitle', displaySubtitle)}
                </p>
              )}
            </header>

            {/* Detailed Content Body */}
            <div
              className={`space-y-5 text-sm sm:text-base leading-relaxed sm:leading-8 ${isDark ? 'text-[#dfd0be]' : 'text-[#36281d]'
                }`}
            >
              {detail ? (
                processedSections.map((section, sIdx) => (
                  <section
                    key={sIdx}
                    id={`sec-${sIdx}`}
                    className="space-y-3.5 pt-2 scroll-mt-20"
                  >
                    {section.heading && (
                      <h2
                        translate={getNoTranslateAttr(section.heading)}
                        className={`font-serif text-lg sm:text-xl lg:text-2xl font-bold text-[#a97622] dark:text-[#d9aa52] border-b border-[#c6923b]/25 pb-1.5 mb-2 ${getNoTranslateClass(section.heading)}`}
                      >
                        {rd(`${sIdx}:h`, section.heading)}
                      </h2>
                    )}

                    <SectionMediaList items={section.topMedia} isDark={isDark} lang={lang} />

                    {section.blocks.map((block, bIdx) => {
                      const slotAfter = (
                        <SectionMediaList items={section.afterBlockMedia[bIdx]} isDark={isDark} lang={lang} />
                      );
                      if (block.type === 'verse') {
                        const combinedVerseText = block.lines.join(' ');
                        return (
                          <React.Fragment key={bIdx}>
                            <div
                              translate={getNoTranslateAttr(combinedVerseText)}
                              className={`my-3.5 p-4 sm:p-5 rounded-xl border-l-4 border-[#c6923b] border shadow-xs ${isDark
                                ? 'bg-[#261c17] border-[#85541e]/50 text-[#f5ebd7]'
                                : 'bg-[#f3ece0] border-[#c6923b]/40 text-[#231914]'
                                } ${getNoTranslateClass(combinedVerseText)}`}
                            >
                              <div
                                translate="yes"
                                className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#9a6f23] dark:text-[#d9aa52] mb-2 select-none"
                              >
                                <span>✦</span>
                                <span>{t.shlokaLabel}</span>
                              </div>
                              <div className="space-y-1.5 font-serif text-base sm:text-lg leading-relaxed">
                                {block.lines.map((line, lIdx) => (
                                  <p
                                    key={lIdx}
                                    lang={block.isDevanagari ? 'sa' : undefined}
                                    className={`${block.isDevanagari ? 'sanskrit' : ''} font-medium`}
                                  >
                                    {rd(`${sIdx}:b${bIdx}:l${lIdx}`, line)}
                                  </p>
                                ))}
                              </div>
                              {block.citation && (
                                <p
                                  translate={getNoTranslateAttr(block.citation)}
                                  className={`mt-2.5 pt-2 border-t border-black/10 dark:border-white/10 text-xs sm:text-sm font-medium italic opacity-85 ${getNoTranslateClass(block.citation)}`}
                                >
                                  {rd(`${sIdx}:b${bIdx}:cit`, block.citation)}
                                </p>
                              )}
                            </div>
                            {slotAfter}
                          </React.Fragment>
                        );
                      }

                      if (block.type === 'bullet') {
                        return (
                          <React.Fragment key={bIdx}>
                            <div
                              translate={getNoTranslateAttr(block.text)}
                              className={`flex items-start gap-2.5 my-1 pl-1 ${getNoTranslateClass(block.text)}`}
                            >
                              <span className="text-[#c6923b] font-bold text-base leading-none mt-1">✦</span>
                              <p className="flex-1 leading-relaxed">
                                {rd(`${sIdx}:b${bIdx}`, block.text)}
                              </p>
                            </div>
                            {slotAfter}
                          </React.Fragment>
                        );
                      }

                      return (
                        <React.Fragment key={bIdx}>
                          <p
                            translate={getNoTranslateAttr(block.text)}
                            className={`leading-relaxed ${getNoTranslateClass(block.text)}`}
                          >
                            {rd(`${sIdx}:b${bIdx}`, block.text)}
                          </p>
                          {slotAfter}
                        </React.Fragment>
                      );
                    })}

                    <SectionMediaList items={section.tailMedia} isDark={isDark} lang={lang} />

                    {/* Explicit Shastra Verse Quote Box (from quote field) */}
                    {section.quote && (section.quote.sanskrit || section.quote.kannada || section.quote.translation) && (
                      <div
                        className={`my-3.5 p-4 sm:p-5 rounded-xl border-l-4 border-[#c6923b] border leading-relaxed shadow-xs ${isDark
                          ? 'bg-[#261c17] border-[#85541e]/50'
                          : 'bg-[#f3ece0] border-[#c6923b]/40'
                          }`}
                      >
                        {section.quote.sanskrit && (
                          <p
                            lang="sa"
                            translate={getNoTranslateAttr(section.quote.sanskrit)}
                            className={`sanskrit font-semibold text-base sm:text-lg mb-2 text-[#9a6f23] dark:text-[#e5b35c] whitespace-pre-line ${getNoTranslateClass(section.quote.sanskrit)}`}
                          >
                            {rd(`${sIdx}:qs`, section.quote.sanskrit)}
                          </p>
                        )}
                        {section.quote.kannada && (
                          <p
                            translate={getNoTranslateAttr(section.quote.kannada)}
                            className={`font-serif font-medium text-sm sm:text-base mb-2 opacity-90 ${getNoTranslateClass(section.quote.kannada)}`}
                          >
                            {rd(`${sIdx}:qk`, section.quote.kannada)}
                          </p>
                        )}
                        {section.quote.translation && (
                          <p className="text-xs sm:text-sm italic opacity-85 pt-2 border-t border-black/10 dark:border-white/10">
                            <span className="font-bold not-italic">{lang === 'kn' ? 'ಅನುವಾದ: ' : 'Translation: '}</span>
                            <span
                              translate={getNoTranslateAttr(section.quote.translation)}
                              className={getNoTranslateClass(section.quote.translation)}
                            >
                              {rd(`${sIdx}:qt`, section.quote.translation)}
                            </span>
                          </p>
                        )}
                      </div>
                    )}

                    {/* Bullet Key Points */}
                    {section.keyNotes.length > 0 && (
                      <ul className="space-y-2 my-2.5 pl-1">
                        {section.keyNotes.map((note, nIdx) => (
                          <li
                            key={nIdx}
                            translate={getNoTranslateAttr(note)}
                            className={`flex items-start gap-2.5 text-xs sm:text-sm ${getNoTranslateClass(note)}`}
                          >
                            <span className="text-[#c6923b] font-bold text-base leading-none">✦</span>
                            <span className={isDark ? 'text-[#cfbeab]' : 'text-[#534335]'}>
                              {rd(`${sIdx}:k${nIdx}`, note)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                ))
              ) : (
                <div
                  translate={getNoTranslateAttr(article.summary)}
                  className={`space-y-4 ${getNoTranslateClass(article.summary)}`}
                >
                  <p>{rd('summary', stripAsterisks(article.summary))}</p>
                </div>
              )}
            </div>

            {/* Bottom Footer Actions */}
            <div className="pt-6 border-t border-black/10 dark:border-white/10 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              <a
                href="/#articles-section"
                onClick={handleBack}
                className={`inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors ${isDark
                  ? 'border-[#85541e]/40 text-[#f2e7d5] hover:bg-[#342720]'
                  : 'border-[#c6923b]/40 bg-white text-[#2c221e] hover:bg-[#eae2d3]'
                  }`}
              >
                <ArrowLeft className="h-4 w-4" />
                {t.allArticlesBtn}
              </a>
            </div>
          </article>
        </div>
      </main>
      <ReadAloudBar ra={ra} plan={plan} isDark={isDark} lang={lang} />
    </div>
  );
};
