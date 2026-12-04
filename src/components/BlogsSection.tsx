import React, { useEffect, useState } from 'react';
import { Search, PenLine, Loader2, User } from 'lucide-react';
import { api, Blog, LANGUAGE_LABEL } from '../lib/api';
import { linkClick } from '../lib/nav';
import { BlogSubmitModal } from './BlogSubmitModal';
import { Language, UI_TEXT } from '../lib/i18n';

/** Published blogs from MongoDB. Hides itself when the API is offline or has no published blogs, unless the user can submit. */
export const BlogsSection: React.FC<{ isDark: boolean; lang?: Language }> = ({ isDark, lang = 'kn' }) => {
  const [blogs, setBlogs] = useState<Blog[] | null>(null);
  const [q, setQ] = useState('');
  const [failed, setFailed] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const t = UI_TEXT[lang];

  useEffect(() => {
    const timer = setTimeout(() => {
      api.listBlogs({ q: q.trim() })
        .then((b) => {
          setBlogs(b);
          setFailed(false);
        })
        .catch(() => setFailed(true));
    }, 300);
    return () => clearTimeout(timer);
  }, [q]);

  return (
    <section id="blogs-section" className="scroll-mt-20 mt-14">
      <div className="ornament-divider mb-6"><span className="text-[#c6923b] text-base select-none">✦</span></div>
      <div className="text-center max-w-2xl mx-auto mb-6">
        <h2 className="text-xl sm:text-3xl font-bold font-serif">{t.blogsTitle}</h2>
        <p className={`mt-2 text-xs sm:text-sm ${isDark ? 'text-[#b8a694]' : 'text-[#625143]'}`}>{t.blogsSubtitle}</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between mb-5">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8c6d48]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.searchBlogs}
            aria-label={t.searchBlogs}
            className={`w-full pl-10 pr-3 py-2.5 text-sm rounded-xl border outline-none focus:ring-1 focus:ring-[#c6923b] ${
              isDark ? 'bg-[#221a15] border-[#85541e]/40 text-[#f5ebd7]' : 'bg-white border-[#c6923b]/30 text-[#2c221e]'
            }`}
          />
        </div>
        <button
          onClick={() => setSubmitOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#c6923b] hover:bg-[#9a6f23] text-white text-sm font-semibold cursor-pointer shadow-xs transition-colors"
        >
          <PenLine className="w-4 h-4" />{t.submitBlog}
        </button>
      </div>

      {failed ? (
        <p className="text-center text-sm opacity-70 py-8">
          {lang === 'kn' ? 'ಬ್ಲಾಗ್‌ಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಸರ್ವರ್ ಚಾಲನೆಯಲ್ಲಿದೆಯೇ ಎಂದು ಪರಿಶೀಲಿಸಿ.' : 'Could not load blogs. Please check if the server is running.'}
        </p>
      ) : blogs === null ? (
        <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-[#c6923b]" /></div>
      ) : blogs.length === 0 ? (
        <p className="text-center text-sm opacity-70 py-8">
          {q
            ? (lang === 'kn' ? 'ಯಾವುದೇ ಬ್ಲಾಗ್ ಸಿಗಲಿಲ್ಲ.' : 'No blogs found.')
            : (lang === 'kn' ? 'ಇನ್ನೂ ಯಾವುದೇ ಬ್ಲಾಗ್ ಪ್ರಕಟವಾಗಿಲ್ಲ.' : 'No blogs published yet.')}
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {blogs.map((b) => (
            <li key={b._id}>
              <a
                href={`/blog/${encodeURIComponent(b.slug)}`}
                onClick={linkClick(`/blog/${encodeURIComponent(b.slug)}`)}
                className={`block h-full rounded-2xl border p-4 transition-shadow hover:shadow-md ${
                  isDark ? 'bg-[#201813] border-[#85541e]/30' : 'bg-white border-[#c6923b]/25'
                }`}
              >
                <div className="flex items-center gap-2 text-[11px] font-semibold text-[#c6923b] mb-1.5">
                  <span>{b.category}</span>
                  <span className="opacity-60 font-normal">· {LANGUAGE_LABEL[b.language]}</span>
                </div>
                <h3 className="font-serif font-bold text-lg leading-snug line-clamp-2">{b.title}</h3>
                {b.summary && <p className="mt-1.5 text-sm opacity-80 line-clamp-3">{b.summary}</p>}
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] opacity-70">
                  {b.author && (
                    <span className="inline-flex items-center gap-1">
                      <User className="w-3 h-3" />{b.author}
                    </span>
                  )}
                  {b.tags.slice(0, 3).map((tag) => <span key={tag}>#{tag}</span>)}
                </div>
              </a>
            </li>
          ))}
        </ul>
      )}
      {submitOpen && <BlogSubmitModal isDark={isDark} onClose={() => setSubmitOpen(false)} />}
    </section>
  );
};
