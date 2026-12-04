import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Calendar, Loader2, Tag, User, BookMarked } from 'lucide-react';
import { api, Blog, LANGUAGE_LABEL } from '../lib/api';
import { parseBlogContent } from '../lib/blogContent';
import { buildPlan, useReadAloud } from '../lib/readAloud';
import { ReadableText, ReadAloudBar } from './ReadAloud';
import { linkClick } from '../lib/nav';

export const BlogPage: React.FC<{ slug: string }> = ({ slug }) => {
  const isDark = (() => { try { return localStorage.getItem('sn_theme') === 'dark'; } catch { return false; } })();
  const [blog, setBlog] = useState<Blog | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    setBlog(null); setError(null);
    api.getBlog(slug).then(setBlog).catch((e) => setError(e.message));
  }, [slug, isDark]);

  useEffect(() => { if (blog) document.title = `${blog.title} | ಶಾಸ್ತ್ರ ನಿರಂತರ ದರ್ಶನ`; }, [blog]);

  const blocks = useMemo(() => (blog ? parseBlogContent(blog.content) : []), [blog]);
  // Reading order: title, summary, quotation, then every block of the body.
  const parts = useMemo(() => {
    if (!blog) return null;
    const texts = [blog.title, blog.summary, blog.quotation, ...blocks.map((b) => b.text)];
    return texts;
  }, [blog, blocks]);
  const plan = useMemo(() => buildPlan(parts || []), [parts]);
  const ra = useReadAloud(blog?.language || 'kn');

  const back = (
    <a href="/#blogs-section" onClick={linkClick('/#blogs-section')}
      className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-medium ${isDark ? 'border-[#85541e]/40 text-[#c7b7a5] hover:bg-[#342720]' : 'border-[#c6923b]/30 text-[#625143] hover:bg-[#eae2d3]'}`}>
      <ArrowLeft className="h-4 w-4" /> ಮುಖ್ಯ ಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ
    </a>
  );

  const shell = (children: React.ReactNode) => (
    <div className={`min-h-screen ${isDark ? 'bg-[#18120e] text-[#f2e7d5]' : 'bg-[#faf7f2] text-[#2c221e]'}`}>
      <main className="mx-auto max-w-3xl px-4 sm:px-6 py-8 pb-28">{children}</main>
    </div>
  );

  if (error) return shell(<div className="space-y-4">{back}<p className="text-red-600">{error === 'Blog not found' ? 'ಈ ಬ್ಲಾಗ್ ಸಿಗಲಿಲ್ಲ.' : error}</p></div>);
  if (!blog) return shell(<div className="flex justify-center py-24"><Loader2 className="w-6 h-6 animate-spin text-[#c6923b]" /></div>);

  const visibleBib = blog.bibliographyVisible ? blog.bibliography.filter((b) => b.visible !== false && b.text) : [];
  const BibList = blog.bibliographyListType === 'ordered' ? 'ol' : 'ul';
  const T = { title: 0, summary: 1, quote: 2, body: 3 };
  const rd = (i: number) => <ReadableText sentences={plan.blocks[i]} offset={plan.offsets[i]} ra={ra} flat={plan.flat} />;
  const date = blog.publishedAt || blog.createdAt;

  return shell(
    <>
      {back}
      <article className={`mt-6 lang-${blog.language}`} lang={blog.language === 'kn' ? 'kn' : blog.language === 'sa' ? 'sa' : 'en'}>
        <header className="space-y-3 pb-4 border-b border-black/10 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-[#c6923b]">
            <span>{blog.category}</span>
            <span className="opacity-70 font-normal">{LANGUAGE_LABEL[blog.language]}</span>
            {blog.author && <span className="inline-flex items-center gap-1 font-normal"><User className="w-3 h-3" />{blog.author}</span>}
            {date && <span className="inline-flex items-center gap-1 font-normal"><Calendar className="w-3 h-3" />{new Date(date).toLocaleDateString('kn-IN')}</span>}
          </div>
          <h1 className="font-serif text-2xl sm:text-4xl font-bold leading-snug">{rd(T.title)}</h1>
          {blog.summary && <p className={`text-base font-medium ${isDark ? 'text-[#cbb8a2]' : 'text-[#6a5542]'}`}>{rd(T.summary)}</p>}
        </header>

        {blog.quotation && (
          <blockquote className={`sanskrit my-6 rounded-xl border-l-4 border-[#c6923b] p-4 sm:p-5 text-lg font-medium whitespace-pre-line ${isDark ? 'bg-[#261c17]' : 'bg-[#f4efe4]'}`}>
            {rd(T.quote)}
          </blockquote>
        )}

        <div className="space-y-4 mt-6 text-base sm:text-lg">
          {blocks.map((b, i) => {
            const idx = T.body + i;
            const content = rd(idx);
            if (b.type === 'h') {
              const tr = blog.translatedHeadings?.[b.text];
              return (
                <div key={i} className="pt-4">
                  <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#c6923b] border-b border-[#c6923b]/25 pb-1.5">{content}</h2>
                  {tr && <p className="mt-1 text-sm italic opacity-70">{tr}</p>}
                </div>
              );
            }
            if (b.type === 'quote') return <blockquote key={i} className={`sanskrit border-l-4 border-[#c6923b]/60 pl-4 py-1 italic whitespace-pre-line ${isDark ? 'text-[#e8d9c3]' : 'text-[#5a4636]'}`}>{content}</blockquote>;
            if (b.type === 'li') return <div key={i} className="flex gap-2.5 pl-1"><span className="text-[#c6923b] font-bold">✦</span><p className="flex-1">{content}</p></div>;
            return <p key={i} className="whitespace-pre-line">{content}</p>;
          })}
        </div>

        {blog.tags.length > 0 && (
          <div className="mt-8 flex flex-wrap gap-2">
            {blog.tags.map((t) => <span key={t} className={`inline-flex items-center gap-1 text-xs rounded-full px-2.5 py-1 ${isDark ? 'bg-[#2e231e]' : 'bg-[#ede5d6]'}`}><Tag className="w-3 h-3" />#{t}</span>)}
          </div>
        )}

        {visibleBib.length > 0 && (
          <section className="mt-10 pt-5 border-t border-black/10 dark:border-white/10" aria-label="ಆಕರ ಗ್ರಂಥಗಳು">
            <h2 className="font-serif text-lg font-bold flex items-center gap-2 mb-3"><BookMarked className="w-4 h-4 text-[#c6923b]" />ಆಕರ ಗ್ರಂಥಸೂಚಿ</h2>
            <BibList className={`space-y-1.5 text-sm pl-5 ${blog.bibliographyListType === 'ordered' ? 'list-decimal' : 'list-disc'}`}>
              {visibleBib.map((b, i) => (
                <li key={i}>
                  {b.url ? <a href={b.url} target="_blank" rel="noopener noreferrer" className="underline decoration-[#c6923b]/50 hover:text-[#c6923b]">{b.text}</a> : b.text}
                </li>
              ))}
            </BibList>
          </section>
        )}
      </article>
      <ReadAloudBar ra={ra} plan={plan} isDark={isDark} />
    </>,
  );
};
