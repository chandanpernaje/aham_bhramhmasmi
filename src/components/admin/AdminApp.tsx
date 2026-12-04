import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FileEdit,
  FilePlus2,
  FolderPlus,
  LayoutDashboard,
  ListMusic,
  Loader2,
  LogOut,
  Palette,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Tag as TagIcon,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import {
  AdminAccount,
  api,
  ApiError,
  ArticleItem,
  CategoryItem,
  getToken,
  PlaylistItem,
  setToken,
  Stats,
  TagItem,
} from '../../lib/api';
import { ADMIN_TEXT, getCategoryLabel, Language } from '../../lib/i18n';
import { go as navigate, linkClick } from '../../lib/nav';
import { getNoTranslateAttr, getNoTranslateClass } from '../../lib/textUtils';
import { LanguageToggle } from '../LanguageToggle';
import { ArticleEditor } from './ArticleEditor';
import { TagsManager, PlaylistsManager } from './TagsAndPlaylists';
import { DashboardCustomizer, ProfileEditor } from './ProfileAndTheme';
import { SuperAdminAccounts } from './SuperAdminAccounts';
import { resolveTheme } from './themePresets';

const card = 'rounded-2xl border border-black/10 bg-white shadow-sm';
const field = 'w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm outline-none focus:ring-2';
const btn = 'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer transition-all disabled:opacity-50';
const ghost = `${btn} border border-black/15 text-[#4a3b31] hover:bg-black/5`;

/* ------------------------------ Login Screen ------------------------------ */
const Login: React.FC<{
  onDone: () => void;
  lang: Language;
  onToggleLang: () => void;
}> = ({ onDone, lang, onToggleLang }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const t = ADMIN_TEXT[lang];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const r = await api.login(email, password);
      setToken(r.token);
      if (r.admin.role === 'super_admin') {
        navigate('/admin/super');
      } else {
        navigate(`/admin/dashboard/${encodeURIComponent(r.admin._id)}`);
      }
      onDone();
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Login failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#faf7f2] px-4">
      <div className="w-full max-w-sm space-y-3">
        <div className="flex justify-end">
          <LanguageToggle lang={lang} onToggle={onToggleLang} isDark={false} />
        </div>

        <form onSubmit={submit} className={`${card} w-full p-6 space-y-4 border-[#c6923b]/30`}>
          <div className="text-center">
            <div className="text-[#c6923b] text-3xl font-serif">ॐ</div>
            <h1 className="font-serif text-xl font-bold mt-1">{t.loginTitle}</h1>
            <p className="text-xs opacity-70 mt-1">{t.loginSubtitle}</p>
          </div>
          <label className="block text-xs font-semibold">
            {t.emailLabel}
            <input type="email" required autoComplete="username" className={`${field} mt-1`} value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="block text-xs font-semibold">
            {t.passwordLabel}
            <input type="password" required autoComplete="current-password" className={`${field} mt-1`} value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          {err && <p className="text-sm text-red-600" role="alert">{err}</p>}
          <button disabled={busy} className={`${btn} bg-[#c6923b] text-white hover:bg-[#9a6f23] w-full justify-center py-2.5 text-sm`}>
            {busy ? t.verifying : t.loginBtn}
          </button>
          <a href="/" onClick={linkClick('/')} className="block text-center text-xs underline opacity-70">
            {t.backHome}
          </a>
        </form>
      </div>
    </div>
  );
};

/* ----------------------- Global Category Manager (Super Admin) ----------------------- */
const CategoryManager: React.FC<{
  categories: CategoryItem[];
  accentColor: string;
  canDelete: boolean;
  onRefresh: () => void;
  lang: Language;
}> = ({ categories, accentColor, canDelete, onRefresh, lang }) => {
  const t = ADMIN_TEXT[lang];
  const primaryStyle = { backgroundColor: accentColor, color: '#fff' };
  const [name, setName] = useState('');
  const [labelEn, setLabelEn] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setErr(null);
    try {
      await api.createCategory({ name: name.trim(), labelEn: labelEn.trim() || undefined });
      setName('');
      setLabelEn('');
      onRefresh();
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Failed to create category');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (cat: CategoryItem) => {
    const label = lang === 'en' ? cat.labelEn || getCategoryLabel(cat.name, 'en') : cat.name;
    if (!window.confirm(`${t.confirmDeleteCategory} (${label})`)) return;
    try {
      await api.deleteCategory(cat._id);
      onRefresh();
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Failed to delete category');
    }
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleCreate} className={`${card} p-5 space-y-4`}>
        <div className="flex items-center gap-2">
          <FolderPlus className="w-5 h-5" style={{ color: accentColor }} />
          <h3 className="font-serif font-bold text-base">{t.addNewCategoryHeading}</h3>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="block text-xs font-semibold">
            {t.catNameKnLabel}
            <input required className={`${field} mt-1`} value={name} onChange={(e) => setName(e.target.value)} placeholder={t.catNamePlaceholder} />
          </label>
          <label className="block text-xs font-semibold">
            {t.catNameEnLabel}
            <input className={`${field} mt-1`} value={labelEn} onChange={(e) => setLabelEn(e.target.value)} placeholder={t.catEnPlaceholder} />
          </label>
        </div>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <div className="flex justify-end">
          <button disabled={busy || !name.trim()} style={primaryStyle} className={btn}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            {t.addCategoryBtn}
          </button>
        </div>
      </form>

      <div className={`${card} overflow-hidden`}>
        <div className="p-4 border-b border-black/10 bg-[#fcf9f4] flex items-center justify-between">
          <h4 className="font-serif font-bold text-sm">{t.allCategoriesHeading} ({categories.length})</h4>
        </div>
        <div className="divide-y divide-black/10">
          {categories.map((c) => {
            const display = lang === 'en' ? c.labelEn || getCategoryLabel(c.name, 'en') : c.name;
            return (
              <div key={c._id || c.name} className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <TagIcon className="w-4 h-4" style={{ color: accentColor }} />
                  <div>
                    <span className="font-bold text-sm">{display}</span>
                    {lang === 'kn' && c.labelEn && c.labelEn !== c.name && <span className="text-xs opacity-60 ml-2">({c.labelEn})</span>}
                  </div>
                </div>
                {canDelete && (
                  <button type="button" onClick={() => handleDelete(c)} className={`${ghost} text-red-700 hover:bg-red-50`} title={t.deleteCategoryTitle}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ----------------------- Access Denied View (403 RBAC UI Guard) ----------------------- */
const AccessDeniedPanel: React.FC<{
  lang: Language;
  message?: string;
  onGoHome: () => void;
}> = ({ lang, message, onGoHome }) => {
  const t = ADMIN_TEXT[lang];
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#faf7f2] px-4">
      <div className={`${card} max-w-md w-full p-7 text-center space-y-4 border-red-200`}>
        <ShieldAlert className="w-12 h-12 mx-auto text-red-600" />
        <h2 className="font-serif text-xl font-bold text-red-800">{t.accessDeniedTitle}</h2>
        <p className="text-sm opacity-80">{message || t.accessDeniedDesc}</p>
        <button onClick={onGoHome} className={`${btn} bg-[#c6923b] text-white justify-center px-5 py-2.5`}>
          <ArrowLeft className="w-4 h-4" />
          {t.goToMyDashboard}
        </button>
      </div>
    </div>
  );
};

/* ----------------------- Delete Confirmation Prompt Modal ----------------------- */
const DeleteConfirmModal: React.FC<{
  targets: ArticleItem[] | null;
  busy: boolean;
  lang: Language;
  onCancel: () => void;
  onConfirm: () => void;
}> = ({ targets, busy, lang, onCancel, onConfirm }) => {
  const t = ADMIN_TEXT[lang];
  const isEn = lang === 'en';

  useEffect(() => {
    if (!targets || targets.length === 0) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [targets, busy, onCancel]);

  if (!targets || targets.length === 0) return null;
  const isSingle = targets.length === 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-confirm-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[1px]"
      onClick={() => { if (!busy) onCancel(); }}
    >
      <div
        className={`${card} w-full max-w-md p-5 sm:p-6 space-y-4 border-red-200 shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-100 text-red-700 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 id="delete-confirm-title" className="font-serif font-bold text-base text-red-900">
              {t.deletePromptTitle}
            </h3>
            <p className="text-xs opacity-80 mt-1">
              {isSingle ? t.deleteSinglePromptDesc : t.deleteBulkPromptDesc}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-red-200/80 bg-red-50/60 p-3 space-y-1.5 max-h-44 overflow-y-auto">
          {!isSingle && (
            <div className="text-[11px] font-bold text-red-800">
              {targets.length} {t.selectedCountLabel}
            </div>
          )}
          {targets.slice(0, 6).map((art) => (
            <div
              key={art._id || art.id}
              translate={getNoTranslateAttr(art.title)}
              className={`text-xs font-semibold text-[#2c221e] truncate ${getNoTranslateClass(art.title)}`}
            >
              • {art.title}
            </div>
          ))}
          {targets.length > 6 && (
            <div className="text-[11px] font-semibold text-red-700">
              +{targets.length - 6} {isEn ? 'more articles' : 'ಇನ್ನಷ್ಟು ಲೇಖನಗಳು'}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button type="button" disabled={busy} onClick={onCancel} className={ghost}>
            {t.cancelBtn}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`${btn} bg-red-600 text-white hover:bg-red-700`}
          >
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
            {busy ? t.deletingBtn : t.confirmDeleteBtn}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ----------------------- Reusable Articles List Component ----------------------- */
const getArticleKey = (art: ArticleItem): string => String(art._id || art.id);

const ArticleListView: React.FC<{
  articles: ArticleItem[];
  categories: CategoryItem[];
  myTags: TagItem[];
  accentColor: string;
  showOwnerBadge?: boolean;
  isSuperAdmin?: boolean;
  adminAccounts?: AdminAccount[];
  ownerFilter?: string;
  onOwnerFilterChange?: (val: string) => void;
  lang: Language;
  onEdit: (art: ArticleItem) => void;
  onToggleStatus: (art: ArticleItem) => void;
  onDelete: (art: ArticleItem) => void;
  onBulkDelete: (arts: ArticleItem[]) => void;
  onCreateNew: () => void;
}> = ({
  articles,
  categories,
  myTags,
  accentColor,
  showOwnerBadge = false,
  isSuperAdmin = false,
  adminAccounts = [],
  ownerFilter = '',
  onOwnerFilterChange,
  lang,
  onEdit,
  onToggleStatus,
  onDelete,
  onBulkDelete,
  onCreateNew,
}) => {
  const t = ADMIN_TEXT[lang];
  const isEn = lang === 'en';
  const primaryStyle = { backgroundColor: accentColor, color: '#fff' };

  const [catFilter, setCatFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);

  useEffect(() => {
    const valid = new Set(articles.map(getArticleKey));
    setSelectedKeys((prev) => {
      const next = prev.filter((k) => valid.has(k));
      return next.length === prev.length ? prev : next;
    });
  }, [articles]);

  const dynamicCatMap = useMemo(() => {
    const m: Record<string, { kn: string; en: string }> = {};
    for (const c of categories) m[c.name] = { kn: c.name, en: c.labelEn || c.name };
    return m;
  }, [categories]);

  const filtered = articles.filter((art) => {
    const artCats = art.categories && art.categories.length > 0 ? art.categories : [art.category || ''];
    const matchCat = catFilter === 'all' || artCats.includes(catFilter);
    const matchTag = tagFilter === 'all' || (art.tags || []).includes(tagFilter);
    const artOwnerId = typeof art.ownerId === 'string' ? art.ownerId : art.ownerId?._id || '';
    const matchOwner = !ownerFilter || ownerFilter === 'all' || artOwnerId === ownerFilter;
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      art.title.toLowerCase().includes(q) ||
      (art.summary && art.summary.toLowerCase().includes(q)) ||
      (art.tags || []).some((tg) => tg.toLowerCase().includes(q));
    return matchCat && matchTag && matchOwner && matchQ;
  });

  const selectedSet = useMemo(() => new Set(selectedKeys), [selectedKeys]);
  const visibleKeys = filtered.map(getArticleKey);
  const allVisibleSelected = visibleKeys.length > 0 && visibleKeys.every((k) => selectedSet.has(k));
  const selectedArticles = useMemo(
    () => articles.filter((art) => selectedSet.has(getArticleKey(art))),
    [articles, selectedSet]
  );

  const toggleSelectOne = (key: string) => {
    setSelectedKeys((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(visibleKeys);
      setSelectedKeys((prev) => prev.filter((k) => !visibleSet.has(k)));
    } else {
      setSelectedKeys((prev) => Array.from(new Set([...prev, ...visibleKeys])));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex flex-nowrap md:flex-wrap gap-1.5 items-center overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          <button
            onClick={() => setCatFilter('all')}
            style={catFilter === 'all' ? primaryStyle : undefined}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
              catFilter === 'all' ? 'border-transparent' : 'bg-white border-black/15 hover:bg-black/5'
            }`}
          >
            {t.allFilter}
          </button>
          {categories.map((cat) => {
            const label = getCategoryLabel(cat.name, lang, dynamicCatMap);
            const active = catFilter === cat.name;
            return (
              <button
                key={cat._id || cat.name}
                onClick={() => setCatFilter(cat.name)}
                style={active ? primaryStyle : undefined}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                  active ? 'border-transparent' : 'bg-white border-black/15 hover:bg-black/5'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {showOwnerBadge && onOwnerFilterChange && adminAccounts.length > 0 && (
            <select
              className="rounded-xl border border-black/15 bg-white px-2.5 py-1.5 text-xs outline-none"
              value={ownerFilter}
              onChange={(e) => onOwnerFilterChange(e.target.value)}
            >
              <option value="all">{isEn ? 'All Admins' : 'ಎಲ್ಲಾ ಅಡ್ಮಿನ್‌ಗಳು'}</option>
              {adminAccounts.map((acc) => (
                <option key={acc._id} value={acc._id}>{acc.name}</option>
              ))}
            </select>
          )}

          {myTags.length > 0 && (
            <select
              className="rounded-xl border border-black/15 bg-white px-2.5 py-1.5 text-xs outline-none"
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
            >
              <option value="all">{isEn ? 'All Tags' : 'ಎಲ್ಲಾ ಟ್ಯಾಗ್'}</option>
              {myTags.map((tg) => (
                <option key={tg._id} value={tg.name}>#{tg.name}</option>
              ))}
            </select>
          )}

          <div className="relative min-w-[160px] flex-1 sm:flex-initial sm:w-56">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 opacity-55" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-black/15 bg-white outline-none focus:ring-2"
            />
          </div>

          <button style={primaryStyle} className={btn} onClick={onCreateNew}>
            <FilePlus2 className="w-4 h-4" />{t.addNewArticleBtn}
          </button>
        </div>
      </div>

      {/* Bulk Select & Delete Bar */}
      {filtered.length > 0 && (
        <div className={`${card} px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 bg-[#fcf9f4]`}>
          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer select-none">
            <input
              type="checkbox"
              className="w-4 h-4 rounded cursor-pointer accent-[#c6923b]"
              checked={allVisibleSelected}
              onChange={toggleSelectAllVisible}
            />
            <span>{t.selectAllLabel} ({filtered.length})</span>
          </label>

          {selectedArticles.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-black/5">
                {selectedArticles.length} {t.selectedCountLabel}
              </span>
              <button type="button" onClick={() => setSelectedKeys([])} className={ghost}>
                {t.clearSelectionBtn}
              </button>
              <button
                type="button"
                onClick={() => onBulkDelete(selectedArticles)}
                className={`${btn} bg-red-600 text-white hover:bg-red-700`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t.deleteSelectedBtn} ({selectedArticles.length})
              </button>
            </div>
          )}
        </div>
      )}

      {filtered.length === 0 ? (
        <p className={`${card} p-8 text-center text-sm opacity-70`}>{t.noArticlesFound}</p>
      ) : (
        <ul className="space-y-3">
          {filtered.map((art) => {
            const artKey = getArticleKey(art);
            const isSelected = selectedSet.has(artKey);
            const cats = art.categories && art.categories.length > 0 ? art.categories : [art.category || ''];
            const ownerObj = typeof art.ownerId === 'object' ? art.ownerId : null;
            return (
              <li
                key={art.id || art._id}
                className={`${card} p-4 transition-all hover:border-black/25 ${isSelected ? 'ring-2 ring-red-400/60 border-red-300 bg-red-50/20' : ''}`}
              >
                <div className="flex flex-col sm:flex-row items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <input
                      type="checkbox"
                      aria-label={art.title}
                      checked={isSelected}
                      onChange={() => toggleSelectOne(artKey)}
                      className="mt-1.5 w-4 h-4 rounded cursor-pointer shrink-0 accent-[#c6923b]"
                    />
                    <img src={art.image || '/images/shankaracharya.jpg'} alt="" className="w-12 h-12 rounded-lg object-cover border border-black/10 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            art.status === 'draft'
                              ? 'bg-amber-100 text-amber-900'
                              : art.status === 'unpublished'
                                ? 'bg-slate-100 text-slate-700'
                                : 'bg-emerald-100 text-emerald-900'
                          }`}
                        >
                          {art.status === 'draft'
                            ? t.draftBadge
                            : art.status === 'unpublished'
                              ? t.unpublishedBadge
                              : t.publishedBadge}
                        </span>

                        {showOwnerBadge && ownerObj && (
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                            style={{ backgroundColor: ownerObj.dashboardConfig?.accentColor || accentColor }}
                          >
                            {ownerObj.name}
                          </span>
                        )}

                        {art.status === 'published' && (
                          <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold bg-blue-50 text-blue-800">
                            {t.publishedByLabel}: {art.publishedBy && typeof art.publishedBy === 'object' ? art.publishedBy.name : ownerObj?.name || '—'}
                          </span>
                        )}

                        {cats.map((cName) => (
                          <span key={cName} className="text-[11px] font-semibold" style={{ color: accentColor }}>
                            {getCategoryLabel(cName, lang, dynamicCatMap)}
                          </span>
                        ))}

                        {(art.tags || []).map((tg) => (
                          <span key={tg} className="text-[10px] px-2 py-0.5 rounded-full bg-black/5 font-semibold opacity-75">
                            #{tg}
                          </span>
                        ))}
                      </div>

                      <h3 translate={getNoTranslateAttr(art.title)} className={`font-serif font-bold text-base leading-snug break-words ${getNoTranslateClass(art.title)}`}>
                        {art.title}
                      </h3>
                      {art.summary && (
                        <p translate={getNoTranslateAttr(art.summary)} className={`text-xs opacity-70 mt-1 line-clamp-2 break-words ${getNoTranslateClass(art.summary)}`}>
                          {art.summary}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1.5 text-[11px] opacity-60">
                        <span className="shrink-0">{t.sectionsCount}: {art.sections?.length || 0}</span>
                        <span className="break-all">· ID: {art.id}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end sm:justify-start gap-1.5 w-full sm:w-auto pt-2.5 sm:pt-0 border-t border-black/5 sm:border-t-0 self-end sm:self-center shrink-0">
                    <a className={ghost} href={`/article/${encodeURIComponent(art.id)}`} target="_blank" rel="noreferrer" title={t.viewBtn}>
                      <ExternalLink className="w-3.5 h-3.5" />{t.viewBtn}
                    </a>
                    {(art.status === 'draft' || (isSuperAdmin && art.status === 'unpublished')) && (
                      <button type="button" className={ghost} onClick={() => onToggleStatus(art)}>
                        {art.status === 'unpublished' ? t.republishAction : t.publishAction}
                      </button>
                    )}
                    {isSuperAdmin && art.status === 'published' && (
                      <button type="button" className={ghost} onClick={() => onToggleStatus(art)}>
                        {t.unpublishAction}
                      </button>
                    )}
                    <button type="button" style={primaryStyle} className={btn} onClick={() => onEdit(art)}>
                      <Pencil className="w-3.5 h-3.5" />{t.editBtn}
                    </button>
                    <button
                      type="button"
                      className={`${ghost} border-red-200 text-red-700 hover:bg-red-50`}
                      onClick={() => onDelete(art)}
                      title={t.deleteAria}
                    >
                      <Trash2 className="w-3.5 h-3.5" />{t.deleteBtn}
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

/* ------------------------------ Unified Multi-Admin Dashboard Workspace ------------------------------ */
type WorkspaceTab =
  | 'overview'
  | 'my_published'
  | 'my_drafts'
  | 'all_articles'
  | 'accounts'
  | 'categories'
  | 'tags'
  | 'playlists'
  | 'profile'
  | 'customize';

const DashboardWorkspace: React.FC<{
  currentUser: AdminAccount;
  inspectTargetId: string | null; // non-null when viewing /admin/dashboard/:id (own or super-admin inspecting)
  isSuperRoute: boolean;
  lang: Language;
  onToggleLang: () => void;
  onUserUpdated: (u: AdminAccount) => void;
  onLogout: () => void;
}> = ({ currentUser, inspectTargetId, isSuperRoute, lang, onToggleLang, onUserUpdated, onLogout }) => {
  const t = ADMIN_TEXT[lang];
  const isEn = lang === 'en';
  const isSuper = currentUser.role === 'super_admin';
  const isInspectingOther = Boolean(inspectTargetId && inspectTargetId !== currentUser._id && isSuper);
  const scopeOwnerId = inspectTargetId || (isSuperRoute ? undefined : currentUser._id);

  const [tab, setTab] = useState<WorkspaceTab>('overview');
  const [targetAccount, setTargetAccount] = useState<AdminAccount | null>(inspectTargetId === currentUser._id || !inspectTargetId ? currentUser : null);
  const [forbiddenErr, setForbiddenErr] = useState<string | null>(null);

  const [stats, setStats] = useState<Stats | null>(null);
  const [articles, setArticles] = useState<ArticleItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [tags, setTags] = useState<TagItem[]>([]);
  const [playlists, setPlaylists] = useState<PlaylistItem[]>([]);
  const [adminAccounts, setAdminAccounts] = useState<AdminAccount[]>([]);
  const [adminSlots, setAdminSlots] = useState<{ count: number; max: number }>({ count: 0, max: 4 });

  const [ownerFilter, setOwnerFilter] = useState<string>('all');
  const [editingArticle, setEditingArticle] = useState<ArticleItem | 'new' | null>(null);
  const [deleteTargets, setDeleteTargets] = useState<ArticleItem[] | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const flash = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 2600);
  };

  // RBAC UI Check: block non-super-admins from /admin/super or other Admin IDs immediately (backend also enforces 403)
  useEffect(() => {
    if (!isSuper && isSuperRoute) {
      setForbiddenErr(t.accessDeniedDesc);
      setLoading(false);
    } else if (!isSuper && inspectTargetId && inspectTargetId !== currentUser._id) {
      setForbiddenErr(t.accessDeniedDesc);
      setLoading(false);
    } else {
      setForbiddenErr(null);
    }
  }, [currentUser._id, inspectTargetId, isSuper, isSuperRoute, t.accessDeniedDesc]);

  const loadWorkspaceData = useCallback(async () => {
    if (!isSuper && (isSuperRoute || (inspectTargetId && inspectTargetId !== currentUser._id))) {
      return;
    }
    setLoading(true);
    setErr(null);
    try {
      const ownerQuery = inspectTargetId || (isSuper && isSuperRoute ? undefined : currentUser._id);

      const promises: Promise<unknown>[] = [
        api.adminStats(ownerQuery),
        api.adminArticles(ownerQuery ? { ownerId: ownerQuery } : {}),
        api.adminCategories(),
        api.adminTags(ownerQuery || 'mine'),
        api.adminPlaylists(ownerQuery || 'mine'),
      ];

      if (inspectTargetId) {
        promises.push(api.getDashboard(inspectTargetId));
      }
      if (isSuper) {
        promises.push(api.listAdminAccounts());
      }

      const results = await Promise.all(promises);
      let idx = 0;
      setStats(results[idx++] as Stats);
      setArticles(results[idx++] as ArticleItem[]);
      setCategories(results[idx++] as CategoryItem[]);
      setTags(results[idx++] as TagItem[]);
      setPlaylists(results[idx++] as PlaylistItem[]);

      if (inspectTargetId) {
        const dashRes = results[idx++] as { admin: AdminAccount };
        setTargetAccount(dashRes.admin);
      } else {
        setTargetAccount(currentUser);
      }

      if (isSuper) {
        const accRes = results[idx++] as { accounts: AdminAccount[]; adminCount: number; maxAdmins: number };
        setAdminAccounts(accRes.accounts);
        setAdminSlots({ count: accRes.adminCount, max: accRes.maxAdmins });
      }
    } catch (x) {
      if (x instanceof ApiError && x.status === 403) {
        setForbiddenErr(x.message);
      } else if (!(x instanceof ApiError && x.status === 401)) {
        setErr(x instanceof Error ? x.message : 'Failed loading dashboard data');
      }
    } finally {
      setLoading(false);
    }
  }, [currentUser, inspectTargetId, isSuper, isSuperRoute]);

  useEffect(() => {
    void loadWorkspaceData();
  }, [loadWorkspaceData]);

  if (forbiddenErr) {
    return (
      <AccessDeniedPanel
        lang={lang}
        message={forbiddenErr}
        onGoHome={() => {
          setForbiddenErr(null);
          navigate(isSuper ? '/admin/super' : `/admin/dashboard/${encodeURIComponent(currentUser._id)}`);
        }}
      />
    );
  }

  const displayAccount = targetAccount || currentUser;
  const displayAccountId = String(displayAccount._id || displayAccount.id || '');
  const theme = resolveTheme(displayAccount.dashboardConfig);
  const accentColor = theme.accentColor;
  const primaryStyle = { backgroundColor: accentColor, color: '#fff' };

  const myArticles = articles.filter((a) => {
    const aid = typeof a.ownerId === 'string' ? a.ownerId : a.ownerId?._id || '';
    return Boolean(aid) && String(aid) === displayAccountId;
  });
  const myPublished = myArticles.filter((a) => a.status === 'published');
  const myDrafts = myArticles.filter((a) => a.status !== 'published');

  const toggleArticleStatus = async (art: ArticleItem) => {
    if (art.status === 'published' && !isSuper) return;
    if (art.status === 'unpublished' && !isSuper) return;
    const nextStatus = art.status === 'published' ? 'unpublished' : 'published';
    if (
      art.status === 'published' &&
      !window.confirm(isEn ? `Unpublish "${art.title}"? Only Super Admin can republish it.` : `"${art.title}" ಅನ್ನು ಅಪ್ರಕಟಿಸಬೇಕೇ? ಮರುಪ್ರಕಟಿಸಲು Super Admin ಮಾತ್ರ ಸಾಧ್ಯ.`)
    ) return;
    try {
      await api.updateArticle(art.id || (art._id as string), { status: nextStatus });
      flash(`${t.statusLabel}: ${nextStatus === 'published' ? t.publishedBadge : t.unpublishedBadge} ✓`);
      void loadWorkspaceData();
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Failed updating status');
    }
  };

  const requestDeleteSingle = (art: ArticleItem) => {
    setDeleteTargets([art]);
  };

  const requestDeleteBulk = (arts: ArticleItem[]) => {
    if (arts.length > 0) setDeleteTargets(arts);
  };

  const confirmDelete = async () => {
    if (!deleteTargets || deleteTargets.length === 0) return;
    setDeleting(true);
    setErr(null);
    try {
      if (deleteTargets.length === 1) {
        const art = deleteTargets[0];
        await api.deleteArticle(String(art._id || art.id));
        flash(t.articleDeleted);
      } else {
        const ids = deleteTargets.map((art) => String(art._id || art.id));
        const res = await api.bulkDeleteArticles(ids);
        flash(isEn ? `${res.deletedCount} articles deleted ✓` : `${res.deletedCount} ${t.articlesDeletedBulk}`);
      }
      const deletedKeys = new Set(deleteTargets.map(getArticleKey));
      setArticles((prev) => prev.filter((a) => !deletedKeys.has(getArticleKey(a))));
      if (editingArticle && editingArticle !== 'new') {
        if (deletedKeys.has(getArticleKey(editingArticle))) {
          setEditingArticle(null);
        }
      }
      setDeleteTargets(null);
      await loadWorkspaceData();
    } catch (x) {
      const msg = x instanceof Error ? x.message : 'Delete failed';
      setErr(msg);
      flash(msg);
      setDeleteTargets(null);
    } finally {
      setDeleting(false);
    }
  };

  const navItems: { id: WorkspaceTab; label: string; count?: number; icon: React.ReactNode }[] = [
    { id: 'overview', label: t.overviewTab, icon: <LayoutDashboard className="w-4 h-4" /> },
    ...(isSuper && !inspectTargetId
      ? [
          { id: 'accounts' as WorkspaceTab, label: t.adminAccountsTab, count: adminSlots.count, icon: <Users className="w-4 h-4" /> },
          { id: 'all_articles' as WorkspaceTab, label: t.allArticlesTab, count: articles.length, icon: <BookOpen className="w-4 h-4" /> },
          { id: 'categories' as WorkspaceTab, label: t.categoryManagementTab, count: categories.length, icon: <FolderPlus className="w-4 h-4" /> },
        ]
      : []),
    { id: 'my_published', label: t.myPublishedTab, count: myPublished.length, icon: <CheckCircle2 className="w-4 h-4" /> },
    { id: 'my_drafts', label: t.myDraftsTab, count: myDrafts.length, icon: <FileEdit className="w-4 h-4" /> },
    { id: 'tags', label: t.myTagsTab, count: tags.length, icon: <TagIcon className="w-4 h-4" /> },
    { id: 'playlists', label: t.myPlaylistsTab, count: playlists.length, icon: <ListMusic className="w-4 h-4" /> },
    { id: 'profile', label: t.myProfileTab, icon: <User className="w-4 h-4" /> },
    { id: 'customize', label: t.customizationTab, icon: <Palette className="w-4 h-4" /> },
  ];

  // Header dynamic style per Admin's customized config
  const headerClass =
    theme.headerStyle === 'gradient'
      ? 'text-white border-b border-white/15'
      : theme.headerStyle === 'bordered'
      ? 'bg-white/95 border-b-2 text-[#2c221e]'
      : theme.headerStyle === 'minimal'
      ? 'bg-white border-b border-black/10 text-[#2c221e]'
      : 'bg-[#faf7f2]/95 border-b text-[#2c221e]';

  const headerDynamicStyle: React.CSSProperties =
    theme.headerStyle === 'gradient'
      ? { background: `linear-gradient(90deg, ${accentColor}, ${accentColor}dd)` }
      : { borderColor: `${accentColor}55` };

  return (
    <div className="min-h-screen transition-colors" style={{ backgroundColor: theme.surfaceTint, color: '#2c221e' }}>
      {/* Super Admin Inspection Banner */}
      {isInspectingOther && (
        <div className="bg-[#1f1713] text-[#f5ebd7] px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold">
            <ShieldCheck className="w-4 h-4 text-[#e5b35c]" />
            <span>
              {isEn
                ? `Super Admin Inspecting Independent Dashboard: ${displayAccount.name} (${displayAccount.email})`
                : `ಸೂಪರ್ ಅಡ್ಮಿನ್ ವೀಕ್ಷಣೆ: ${displayAccount.name} (${displayAccount.email})`}
            </span>
          </div>
          <button
            onClick={() => navigate('/admin/super')}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#c6923b] text-white font-bold cursor-pointer hover:brightness-110"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {t.backToSuperAdmin}
          </button>
        </div>
      )}

      {/* Top Sticky Header */}
      <header className={`sticky top-0 z-30 backdrop-blur ${headerClass}`} style={headerDynamicStyle}>
        <div className="mx-auto max-w-7xl px-3 sm:px-4 h-14 sm:h-15 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
            <img src={theme.avatarUrl} alt="" className="w-8 h-8 rounded-lg object-cover border border-white/50 shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-serif font-bold text-sm sm:text-base truncate">
                  {isSuper && !inspectTargetId
                    ? t.superAdminTitle
                    : isInspectingOther && !targetAccount
                      ? t.verifying
                      : displayAccount.name}
                </span>
                <span
                  className="hidden xs:inline-block text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0"
                  style={
                    theme.headerStyle === 'gradient'
                      ? { backgroundColor: 'rgba(255,255,255,0.2)', color: '#fff' }
                      : { backgroundColor: accentColor, color: '#fff' }
                  }
                >
                  {displayAccount.role === 'super_admin' ? t.superAdminBadge : theme.badgeText || t.adminBadge}
                </span>
              </div>
              <p className="text-[11px] opacity-75 truncate hidden sm:block">{displayAccount.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 text-xs shrink-0">
            <LanguageToggle lang={lang} onToggle={onToggleLang} isDark={theme.headerStyle === 'gradient'} />
            <a
              href="/"
              onClick={linkClick('/')}
              className={theme.headerStyle === 'gradient' ? `${btn} border border-white/30 text-white hover:bg-white/10` : ghost}
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.websiteBtn}</span>
            </a>
            <button
              onClick={onLogout}
              className={theme.headerStyle === 'gradient' ? `${btn} border border-white/30 text-white hover:bg-white/10` : ghost}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.logoutBtn}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-3 sm:px-4 py-4 sm:py-6 space-y-5 sm:space-y-6">
        {/* Workspace Navigation Pills */}
        <nav className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto sm:overflow-visible pb-3 sm:pb-4 border-b border-black/10 scrollbar-none">
          {navItems.map((item) => {
            const active = !editingArticle && tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => { setTab(item.id); setEditingArticle(null); }}
                style={active ? primaryStyle : undefined}
                className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  active ? 'shadow-sm' : 'bg-white border border-black/10 text-[#4f3f34] hover:bg-black/5'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.count !== undefined && (
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${active ? 'bg-white/25' : 'bg-black/10'}`}>
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}

          <button
            onClick={() => setEditingArticle('new')}
            style={editingArticle === 'new' ? primaryStyle : { borderColor: accentColor, color: accentColor }}
            className="sm:ml-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border-2 bg-white cursor-pointer hover:brightness-95 whitespace-nowrap shrink-0"
          >
            <FilePlus2 className="w-4 h-4" />
            <span>{t.addArticleTab}</span>
          </button>
        </nav>

        {err && <p className="text-sm text-red-700 bg-red-50 border border-red-200 p-3 rounded-xl">{err}</p>}

        {editingArticle ? (
          <ArticleEditor
            key={editingArticle === 'new' ? `new-${scopeOwnerId || currentUser._id}` : (editingArticle._id || editingArticle.id)}
            article={editingArticle === 'new' ? null : editingArticle}
            categories={categories}
            myTags={tags}
            myPlaylists={playlists}
            accentColor={accentColor}
            canReassignOwner={isSuper}
            canManagePublishedStatus={isSuper}
            adminAccounts={adminAccounts}
            defaultOwnerId={scopeOwnerId || (tab === 'all_articles' && ownerFilter !== 'all' ? ownerFilter : currentUser._id)}
            onCategoryCreated={(newCat) =>
              setCategories((prev) =>
                prev.some((c) => c._id === newCat._id || c.name === newCat.name) ? prev : [...prev, newCat]
              )
            }
            onTagCreated={(newTag) =>
              setTags((prev) =>
                prev.some((tg) => tg._id === newTag._id || tg.name === newTag.name) ? prev : [...prev, newTag]
              )
            }
            onPlaylistCreated={(newPl) =>
              setPlaylists((prev) =>
                prev.some((p) => p._id === newPl._id) ? prev : [newPl, ...prev]
              )
            }
            onCancel={() => setEditingArticle(null)}
            onDelete={requestDeleteSingle}
            onSaved={() => {
              setEditingArticle(null);
              flash(t.articleSaved);
              void loadWorkspaceData();
            }}
            lang={lang}
          />
        ) : loading && !stats ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-7 h-7 animate-spin" style={{ color: accentColor }} />
          </div>
        ) : (
          <>
            {/* ==================== TAB: OVERVIEW ==================== */}
            {tab === 'overview' && (
              <div className="space-y-6">
                {/* Unique Admin Identity Welcome Card */}
                <div
                  className={`${card} p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 border-t-4`}
                  style={{ borderTopColor: accentColor }}
                >
                  <div className="flex items-center gap-4">
                    <img
                      src={theme.avatarUrl}
                      alt={displayAccount.name}
                      className="w-16 h-16 rounded-2xl object-cover border-2 shadow-sm shrink-0"
                      style={{ borderColor: accentColor }}
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-serif text-xl sm:text-2xl font-bold">
                          {theme.welcomeTitle || `${displayAccount.name} — ${isEn ? 'Workspace' : 'ಕಾರ್ಯಕ್ಷೇತ್ರ'}`}
                        </h2>
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full text-white" style={primaryStyle}>
                          {displayAccount.role === 'super_admin' ? t.superAdminBadge : theme.badgeText || t.adminBadge}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm opacity-75 mt-1">
                        {theme.welcomeSubtitle ||
                          (isSuper && !inspectTargetId
                            ? (isEn ? 'Unrestricted management across all Admin accounts, articles, and site settings.' : 'ಎಲ್ಲಾ ಅಡ್ಮಿನ್ ಖಾತೆಗಳು, ಲೇಖನಗಳು ಮತ್ತು ವೆಬ್‌ಸೈಟ್ ಸೆಟ್ಟಿಂಗ್‌ಗಳ ಪೂರ್ಣ ನಿಯಂತ್ರಣ.')
                            : (isEn ? 'Independent Admin dashboard with personal articles, tags, playlists, and theme.' : 'ನಿಮ್ಮ ಸ್ವತಂತ್ರ ಲೇಖನಗಳು, ಟ್ಯಾಗ್‌ಗಳು, ಪ್ಲೇಲಿಸ್ಟ್ ಮತ್ತು ವಿನ್ಯಾಸ ನಿರ್ವಹಣೆ.'))}
                      </p>
                    </div>
                  </div>
                  <button onClick={() => setEditingArticle('new')} style={primaryStyle} className={`${btn} px-4 py-2.5 text-xs sm:text-sm`}>
                    <FilePlus2 className="w-4 h-4" />{t.addNewArticleBtn}
                  </button>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  {isSuper && !inspectTargetId && (
                    <div onClick={() => setTab('accounts')} className={`${card} p-4 cursor-pointer hover:border-black/25`}>
                      <div className="text-xs opacity-65">{t.adminAccountsTab}</div>
                      <div className="text-2xl font-bold mt-1" style={{ color: accentColor }}>
                        {stats?.totalAdmins ?? 0} / {stats?.maxAdmins ?? 4}
                      </div>
                      <div className="text-[11px] opacity-60 mt-0.5">{stats?.activeAdmins ?? 0} {t.activeStatus}</div>
                    </div>
                  )}
                  <div onClick={() => setTab(isSuper && !inspectTargetId ? 'all_articles' : 'my_published')} className={`${card} p-4 cursor-pointer hover:border-black/25`}>
                    <div className="text-xs opacity-65">{isSuper && !inspectTargetId ? (isEn ? 'All Published' : 'ಒಟ್ಟು ಪ್ರಕಟಿತ') : t.myPublishedTab}</div>
                    <div className="text-2xl font-bold mt-1 text-emerald-700">
                      {isSuper && !inspectTargetId ? stats?.publishedArticles ?? 0 : myPublished.length}
                    </div>
                  </div>
                  <div onClick={() => setTab('my_drafts')} className={`${card} p-4 cursor-pointer hover:border-black/25`}>
                    <div className="text-xs opacity-65">{t.myDraftsTab}</div>
                    <div className="text-2xl font-bold mt-1 text-amber-700">
                      {myDrafts.length}
                    </div>
                  </div>
                  <div onClick={() => setTab('tags')} className={`${card} p-4 cursor-pointer hover:border-black/25`}>
                    <div className="text-xs opacity-65">{t.myTagsTab}</div>
                    <div className="text-2xl font-bold mt-1" style={{ color: accentColor }}>{tags.length}</div>
                  </div>
                  <div onClick={() => setTab('playlists')} className={`${card} p-4 cursor-pointer hover:border-black/25`}>
                    <div className="text-xs opacity-65">{t.myPlaylistsTab}</div>
                    <div className="text-2xl font-bold mt-1" style={{ color: accentColor }}>{playlists.length}</div>
                  </div>
                </div>

                {/* Quick Admin Account Switcher for Super Admin */}
                {isSuper && !inspectTargetId && adminAccounts.length > 0 && (
                  <div className={`${card} p-4 space-y-3`}>
                    <div className="flex items-center justify-between">
                      <h3 className="font-serif font-bold text-sm">{isEn ? 'Admin Workspaces Quick Access' : 'ಅಡ್ಮಿನ್ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ಗಳು'}</h3>
                      <button onClick={() => setTab('accounts')} className="text-xs font-bold hover:underline cursor-pointer" style={{ color: accentColor }}>
                        {isEn ? 'Manage Accounts →' : 'ಖಾತೆ ನಿರ್ವಹಿಸಿ →'}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {adminAccounts
                        .filter((a) => a.role === 'admin')
                        .map((adm) => {
                          const c = adm.dashboardConfig?.accentColor || '#3730a3';
                          return (
                            <button
                              key={adm._id}
                              onClick={() => navigate(`/admin/dashboard/${encodeURIComponent(adm._id)}`)}
                              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-black/10 bg-[#faf7f2]/50 hover:bg-white text-xs font-semibold cursor-pointer"
                            >
                              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c }} />
                              <span>{adm.name}</span>
                              <span className="opacity-60">({adm.stats?.totalArticles ?? 0})</span>
                              {!adm.active && <span className="text-[10px] text-red-600 font-bold">({t.inactiveStatus})</span>}
                            </button>
                          );
                        })}
                    </div>
                  </div>
                )}

                {/* Published article overview */}
                <div className="space-y-3">
                  <h3 className="font-serif font-bold text-base">
                    {isSuper && !inspectTargetId ? (isEn ? 'All Published Articles' : 'ಎಲ್ಲಾ ಪ್ರಕಟಿತ ಲೇಖನಗಳು') : (isEn ? 'My Published Articles' : 'ನನ್ನ ಪ್ರಕಟಿತ ಲೇಖನಗಳು')}
                  </h3>
                  <ArticleListView
                    articles={isSuper && !inspectTargetId ? articles.filter((article) => article.status === 'published') : myPublished}
                    categories={categories}
                    myTags={tags}
                    accentColor={accentColor}
                    showOwnerBadge={isSuper && !inspectTargetId}
                    isSuperAdmin={isSuper}
                    lang={lang}
                    onEdit={(art) => setEditingArticle(art)}
                    onToggleStatus={toggleArticleStatus}
                    onDelete={requestDeleteSingle}
                    onBulkDelete={requestDeleteBulk}
                    onCreateNew={() => setEditingArticle('new')}
                  />
                </div>
              </div>
            )}

            {/* ==================== TAB: ADMIN ACCOUNTS (SUPER ADMIN) ==================== */}
            {tab === 'accounts' && isSuper && (
              <SuperAdminAccounts
                accounts={adminAccounts}
                adminCount={adminSlots.count}
                maxAdmins={adminSlots.max}
                accentColor={accentColor}
                lang={lang}
                onRefresh={() => void loadWorkspaceData()}
                onInspectDashboard={(id) => navigate(`/admin/dashboard/${encodeURIComponent(id)}`)}
              />
            )}

            {/* ==================== TAB: ALL ARTICLES (SUPER ADMIN) ==================== */}
            {tab === 'all_articles' && isSuper && (
              <ArticleListView
                articles={articles}
                categories={categories}
                myTags={tags}
                accentColor={accentColor}
                showOwnerBadge
                isSuperAdmin={isSuper}
                adminAccounts={adminAccounts}
                ownerFilter={ownerFilter}
                onOwnerFilterChange={setOwnerFilter}
                lang={lang}
                onEdit={(art) => setEditingArticle(art)}
                onToggleStatus={toggleArticleStatus}
                onDelete={requestDeleteSingle}
                onBulkDelete={requestDeleteBulk}
                onCreateNew={() => setEditingArticle('new')}
              />
            )}

            {/* ==================== TAB: MY PUBLISHED ARTICLES ==================== */}
            {tab === 'my_published' && (
              <ArticleListView
                articles={myPublished}
                categories={categories}
                myTags={tags}
                accentColor={accentColor}
                isSuperAdmin={isSuper}
                lang={lang}
                onEdit={(art) => setEditingArticle(art)}
                onToggleStatus={toggleArticleStatus}
                onDelete={requestDeleteSingle}
                onBulkDelete={requestDeleteBulk}
                onCreateNew={() => setEditingArticle('new')}
              />
            )}

            {/* ==================== TAB: MY DRAFT ARTICLES ==================== */}
            {tab === 'my_drafts' && (
              <ArticleListView
                articles={myDrafts}
                categories={categories}
                myTags={tags}
                accentColor={accentColor}
                isSuperAdmin={isSuper}
                lang={lang}
                onEdit={(art) => setEditingArticle(art)}
                onToggleStatus={toggleArticleStatus}
                onDelete={requestDeleteSingle}
                onBulkDelete={requestDeleteBulk}
                onCreateNew={() => setEditingArticle('new')}
              />
            )}

            {/* ==================== TAB: GLOBAL CATEGORIES ==================== */}
            {tab === 'categories' && (
              <CategoryManager
                categories={categories}
                accentColor={accentColor}
                canDelete={isSuper}
                onRefresh={() => void loadWorkspaceData()}
                lang={lang}
              />
            )}

            {/* ==================== TAB: MY TAGS ==================== */}
            {tab === 'tags' && (
              <TagsManager
                tags={tags}
                articles={myArticles}
                accentColor={accentColor}
                targetOwnerId={scopeOwnerId}
                lang={lang}
                onRefresh={() => void loadWorkspaceData()}
              />
            )}

            {/* ==================== TAB: MY PLAYLISTS ==================== */}
            {tab === 'playlists' && (
              <PlaylistsManager
                playlists={playlists}
                myArticles={isSuper && !inspectTargetId ? articles : myArticles}
                accentColor={accentColor}
                targetOwnerId={scopeOwnerId}
                lang={lang}
                onRefresh={() => void loadWorkspaceData()}
              />
            )}

            {/* ==================== TAB: MY PROFILE ==================== */}
            {tab === 'profile' && (
              <ProfileEditor
                account={displayAccount}
                isOwnProfile={displayAccount._id === currentUser._id}
                accentColor={accentColor}
                lang={lang}
                onUpdated={(updated) => {
                  setTargetAccount(updated);
                  if (updated._id === currentUser._id) onUserUpdated(updated);
                }}
              />
            )}

            {/* ==================== TAB: DASHBOARD CUSTOMIZATION ==================== */}
            {tab === 'customize' && (
              <DashboardCustomizer
                account={displayAccount}
                lang={lang}
                onSaved={(updated) => {
                  setTargetAccount(updated);
                  if (updated._id === currentUser._id) onUserUpdated(updated);
                }}
              />
            )}
          </>
        )}
      </main>

      <DeleteConfirmModal
        targets={deleteTargets}
        busy={deleting}
        lang={lang}
        onCancel={() => { if (!deleting) setDeleteTargets(null); }}
        onConfirm={() => void confirmDelete()}
      />

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 max-w-[calc(100vw-2rem)] w-max text-center rounded-full bg-[#251e1a] text-[#f7eee2] text-xs px-4 py-2 shadow-xl z-50">
          {toast}
        </div>
      )}
    </div>
  );
};

/* ------------------------------ Root Entry ------------------------------ */
export const AdminApp: React.FC = () => {
  const [state, setState] = useState<'checking' | 'out' | 'in'>(getToken() ? 'checking' : 'out');
  const [currentUser, setCurrentUser] = useState<AdminAccount | null>(null);
  const [routePath, setRoutePath] = useState(() => {
    try { return decodeURIComponent(window.location.pathname); } catch { return window.location.pathname; }
  });
  const [lang, setLang] = useState<Language>(() => {
    try { return (localStorage.getItem('sn_lang') as Language) || 'kn'; } catch { return 'kn'; }
  });

  const toggleLang = () => {
    setLang((prev) => {
      const next = prev === 'kn' ? 'en' : 'kn';
      try { localStorage.setItem('sn_lang', next); } catch { /* ignore */ }
      return next;
    });
  };

  const checkSession = useCallback(() => {
    if (!getToken()) {
      setCurrentUser(null);
      setState('out');
      return;
    }
    api
      .me()
      .then((r) => {
        setCurrentUser(r.admin);
        setState('in');
      })
      .catch(() => {
        setCurrentUser(null);
        setState('out');
      });
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = lang === 'kn' ? 'ನಿರ್ವಾಹಕ | ಶಾಸ್ತ್ರ ನಿರಂತರ ದರ್ಶನ' : 'Admin | Shastra Nirantara Darshana';
  }, [lang]);

  useEffect(() => {
    const syncPath = () => {
      try { setRoutePath(decodeURIComponent(window.location.pathname)); } catch { setRoutePath(window.location.pathname); }
    };
    const expired = () => { setCurrentUser(null); setState('out'); };
    window.addEventListener('popstate', syncPath);
    window.addEventListener('sn-auth-expired', expired);
    checkSession();
    return () => {
      window.removeEventListener('popstate', syncPath);
      window.removeEventListener('sn-auth-expired', expired);
    };
  }, [checkSession]);

  // Redirect bare /admin to the proper role dashboard cleanly once authenticated
  useEffect(() => {
    if (state === 'in' && currentUser && /^\/admin\/?$/.test(routePath)) {
      if (currentUser.role === 'super_admin') {
        window.history.replaceState(null, '', '/admin/super');
        setRoutePath('/admin/super');
      } else {
        const targetUrl = `/admin/dashboard/${encodeURIComponent(currentUser._id)}`;
        window.history.replaceState(null, '', targetUrl);
        setRoutePath(targetUrl);
      }
    }
  }, [currentUser, routePath, state]);

  if (state === 'checking') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#faf7f2]">
        <Loader2 className="w-7 h-7 animate-spin text-[#c6923b]" />
      </div>
    );
  }
  if (state === 'out' || !currentUser) {
    return <Login onDone={checkSession} lang={lang} onToggleLang={toggleLang} />;
  }

  const dashMatch = routePath.match(/^\/admin\/dashboard\/([^/]+)\/?$/);
  const inspectTargetId = dashMatch ? dashMatch[1] : null;
  const isSuperRoute = /^\/admin\/super\/?$/.test(routePath) || /^\/admin\/?$/.test(routePath);

  const workspaceKey = inspectTargetId || (isSuperRoute ? 'super' : currentUser._id);

  return (
    <DashboardWorkspace
      key={workspaceKey}
      currentUser={currentUser}
      inspectTargetId={inspectTargetId}
      isSuperRoute={isSuperRoute}
      lang={lang}
      onToggleLang={toggleLang}
      onUserUpdated={setCurrentUser}
      onLogout={() => {
        setToken(null);
        setCurrentUser(null);
        setState('out');
        navigate('/admin');
      }}
    />
  );
};
