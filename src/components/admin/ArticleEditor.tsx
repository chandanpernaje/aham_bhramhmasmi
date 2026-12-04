import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Download,
  FileText,
  Globe,
  ImagePlus,
  ListMusic,
  Loader2,
  Plus,
  Tag as TagIcon,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  AdminAccount,
  api,
  ArticleInput,
  ArticleItem,
  ArticleSectionDetail,
  CategoryItem,
  PlaylistItem,
  TagItem,
} from '../../lib/api';
import { ADMIN_TEXT, getCategoryLabel, Language } from '../../lib/i18n';
import { getNoTranslateAttr, getNoTranslateClass, stripAsterisks } from '../../lib/textUtils';
import { AVATAR_OPTIONS } from './themePresets';
import { SectionMediaEditor } from './SectionMediaEditor';

const card = 'rounded-2xl border border-black/10 bg-white shadow-sm';
const field = 'w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm outline-none focus:ring-2';
const btn = 'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer transition-all disabled:opacity-50';
const ghost = `${btn} border border-black/15 text-[#4a3b31] hover:bg-black/5`;

const emptyArticle = (lang: Language): ArticleInput => ({
  id: '',
  title: '',
  subtitle: '',
  category: 'ಸೌಂದರ್ಯಲಹರೀ',
  categories: ['ಸೌಂದರ್ಯಲಹರೀ'],
  categoryLabel: 'ಸೌಂದರ್ಯಲಹರೀ',
  tags: [],
  image: '/images/shankaracharya.jpg',
  url: '',
  summary: '',
  keyPoints: [],
  scriptureRef: '',
  readTime: '',
  order: 0,
  status: 'published',
  sections: [
    {
      heading: ADMIN_TEXT[lang].defaultIntroHeading,
      paragraphs: [ADMIN_TEXT[lang].defaultIntroPara],
      quote: null,
      keyNotes: [],
      media: [],
    },
  ],
});

interface ArticleEditorProps {
  article: ArticleItem | null;
  categories: CategoryItem[];
  myTags: TagItem[];
  myPlaylists?: PlaylistItem[];
  accentColor: string;
  canReassignOwner?: boolean;
  canManagePublishedStatus?: boolean;
  adminAccounts?: AdminAccount[];
  defaultOwnerId?: string;
  onSaved: () => void;
  onCancel: () => void;
  onDelete?: (art: ArticleItem) => void;
  onCategoryCreated: (newCat: CategoryItem) => void;
  onTagCreated: (newTag: TagItem) => void;
  onPlaylistCreated?: (newPl: PlaylistItem) => void;
  lang: Language;
}

export const ArticleEditor: React.FC<ArticleEditorProps> = ({
  article,
  categories,
  myTags,
  myPlaylists = [],
  accentColor,
  canReassignOwner = false,
  canManagePublishedStatus = false,
  adminAccounts = [],
  defaultOwnerId,
  onSaved,
  onCancel,
  onDelete,
  onCategoryCreated,
  onTagCreated,
  onPlaylistCreated,
  lang,
}) => {
  const t = ADMIN_TEXT[lang];
  const primaryStyle = { backgroundColor: accentColor, color: '#ffffff' };

  const initialOwnerId = article
    ? typeof article.ownerId === 'string'
      ? article.ownerId
      : article.ownerId?._id || defaultOwnerId || ''
    : defaultOwnerId || '';

  const [f, setF] = useState<ArticleInput>(() => {
    if (!article) return { ...emptyArticle(lang), ownerId: defaultOwnerId };
    const initialCats =
      article.categories && article.categories.length > 0
        ? article.categories
        : article.category
        ? [article.category]
        : ['ಸಾಮಾನ್ಯ'];
    return {
      ...article,
      ownerId: initialOwnerId,
      categories: initialCats,
      category: initialCats[0] || 'ಸಾಮಾನ್ಯ',
      tags: article.tags || [],
    };
  });

  const [selectedCats, setSelectedCats] = useState<string[]>(() => {
    if (!article) return ['ಸೌಂದರ್ಯಲಹರೀ'];
    if (article.categories && article.categories.length > 0) return [...article.categories];
    return article.category ? [article.category] : ['ಸಾಮಾನ್ಯ'];
  });

  const [selectedTags, setSelectedTags] = useState<string[]>(() => [...(article?.tags || [])]);
  const [ownerId, setOwnerId] = useState<string>(initialOwnerId);
  const [keyPointsText, setKeyPointsText] = useState(() => (article?.keyPoints || []).join('\n'));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // Inline category form
  const [showNewCatInput, setShowNewCatInput] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatEn, setNewCatEn] = useState('');
  const [creatingCat, setCreatingCat] = useState(false);

  // Inline tag form
  const [newTagInput, setNewTagInput] = useState('');
  const [creatingTag, setCreatingTag] = useState(false);

  // Playlists assignment & inline creation
  const [createdPlaylists, setCreatedPlaylists] = useState<PlaylistItem[]>([]);
  const [selectedPlaylistIds, setSelectedPlaylistIds] = useState<string[]>(() => {
    if (!article?._id) return [];
    const artMongoId = String(article._id);
    return myPlaylists
      .filter((pl) => (pl.articleIds || []).some((a) => a && String(a._id) === artMongoId))
      .map((pl) => pl._id);
  });
  const [newPlaylistInput, setNewPlaylistInput] = useState('');
  const [creatingPlaylist, setCreatingPlaylist] = useState(false);

  // Smart Fetch & Upload States
  const [fetchUrlInput, setFetchUrlInput] = useState('');
  const [fetchingUrl, setFetchingUrl] = useState(false);
  const [parsingPdf, setParsingPdf] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [fetchSuccessMsg, setFetchSuccessMsg] = useState<string | null>(null);

  const up = <K extends keyof ArticleInput>(k: K, v: ArticleInput[K]) => setF((p) => ({ ...p, [k]: v }));

  const sections = f.sections || [];
  const setSections = (s: ArticleSectionDetail[]) => up('sections', s);

  const addSection = () => {
    setSections([
      ...sections,
      {
        heading: `${sections.length + 1}. ${t.defaultNewHeading}`,
        paragraphs: [t.defaultNewPara],
        quote: null,
        keyNotes: [],
        media: [],
      },
    ]);
  };

  const updateSection = (index: number, patch: Partial<ArticleSectionDetail>) => {
    setSections(sections.map((sec, i) => (i === index ? { ...sec, ...patch } : sec)));
  };

  const removeSection = (index: number) => {
    if (sections.length <= 1 && !window.confirm(t.confirmDeleteSection)) return;
    setSections(sections.filter((_, i) => i !== index));
  };

  const moveSection = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    [next[index], next[target]] = [next[target], next[index]];
    setSections(next);
  };

  const toggleCategorySelection = (catName: string) => {
    setSelectedCats((prev) => {
      let next = prev.includes(catName) ? prev.filter((c) => c !== catName) : [...prev, catName];
      if (next.length === 0) next = [catName];
      up('categories', next);
      up('category', next[0] || 'ಸಾಮಾನ್ಯ');
      up('categoryLabel', next[0] || 'ಸಾಮಾನ್ಯ');
      return next;
    });
  };

  const toggleTagSelection = (tagName: string) => {
    setSelectedTags((prev) => (prev.includes(tagName) ? prev.filter((x) => x !== tagName) : [...prev, tagName]));
  };

  const handleCreateCategoryInline = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = stripAsterisks(newCatName.trim());
    if (!cleanName) return;
    setCreatingCat(true);
    try {
      const created = await api.createCategory({ name: cleanName, labelEn: newCatEn.trim() || undefined });
      onCategoryCreated(created);
      setSelectedCats((prev) => Array.from(new Set([...prev, created.name])));
      setNewCatName('');
      setNewCatEn('');
      setShowNewCatInput(false);
      setFetchSuccessMsg(t.categoryCreated);
      setTimeout(() => setFetchSuccessMsg(null), 3000);
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Failed to create category');
    } finally {
      setCreatingCat(false);
    }
  };

  const handleCreateTagInline = async () => {
    const clean = stripAsterisks(newTagInput.trim());
    if (!clean) return;
    setCreatingTag(true);
    try {
      const created = await api.createTag({
        name: clean,
        color: accentColor,
        ...(canReassignOwner && ownerId ? { ownerId } : {}),
      });
      onTagCreated(created);
      setSelectedTags((prev) => Array.from(new Set([...prev, created.name])));
      setNewTagInput('');
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Failed to create tag');
    } finally {
      setCreatingTag(false);
    }
  };

  const allKnownPlaylists = [
    ...myPlaylists,
    ...createdPlaylists.filter((cp) => !myPlaylists.some((mp) => mp._id === cp._id)),
  ];
  const availablePlaylists = allKnownPlaylists.filter((pl) => {
    if (!canReassignOwner || !ownerId) return true;
    const plOwner = typeof pl.ownerId === 'string' ? pl.ownerId : pl.ownerId?._id || '';
    return !plOwner || plOwner === ownerId;
  });

  const togglePlaylistSelection = (playlistId: string) => {
    setSelectedPlaylistIds((prev) =>
      prev.includes(playlistId) ? prev.filter((id) => id !== playlistId) : [...prev, playlistId]
    );
  };

  const handleCreatePlaylistInline = async () => {
    const clean = stripAsterisks(newPlaylistInput.trim());
    if (!clean) return;
    setCreatingPlaylist(true);
    setErr(null);
    try {
      const created = await api.createPlaylist({
        title: clean,
        accentColor,
        ...(canReassignOwner && ownerId ? { ownerId } : {}),
      });
      setCreatedPlaylists((prev) => [created, ...prev]);
      onPlaylistCreated?.(created);
      setSelectedPlaylistIds((prev) => Array.from(new Set([...prev, created._id])));
      setNewPlaylistInput('');
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Failed to create playlist');
    } finally {
      setCreatingPlaylist(false);
    }
  };

  const handleFetchUrl = async () => {
    if (!fetchUrlInput.trim()) return;
    setFetchingUrl(true);
    setErr(null);
    setFetchSuccessMsg(null);
    try {
      const data = await api.fetchUrlContent(fetchUrlInput.trim());
      up('url', data.url || fetchUrlInput.trim());
      if (data.title) up('title', stripAsterisks(data.title));
      if (data.subtitle) up('subtitle', stripAsterisks(data.subtitle));
      if (data.summary) up('summary', stripAsterisks(data.summary));
      if (data.category) {
        up('category', data.category);
        up('categoryLabel', data.category);
        setSelectedCats([data.category]);
        up('categories', [data.category]);
      }
      if (data.image) up('image', data.image);
      if (data.scriptureRef) up('scriptureRef', stripAsterisks(data.scriptureRef));
      if (data.sections && data.sections.length > 0) setSections(data.sections);
      if (data.keyPoints && data.keyPoints.length > 0) setKeyPointsText(data.keyPoints.join('\n'));
      setFetchSuccessMsg(t.fetchUrlSuccess);
      setTimeout(() => setFetchSuccessMsg(null), 4000);
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Failed to fetch content from URL');
    } finally {
      setFetchingUrl(false);
    }
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.currentTarget;
    const file = inputEl.files?.[0];
    if (!file) return;
    setParsingPdf(true);
    setErr(null);
    setFetchSuccessMsg(null);

    try {
      const data = await api.parsePdf(file);
      if (data.title) up('title', stripAsterisks(data.title));
      if (data.subtitle) up('subtitle', stripAsterisks(data.subtitle));
      if (data.summary) up('summary', stripAsterisks(data.summary));
      if (data.sections && data.sections.length > 0) setSections(data.sections);
      if (data.keyPoints && data.keyPoints.length > 0) setKeyPointsText(data.keyPoints.join('\n'));
      setFetchSuccessMsg(t.parsePdfSuccess);
      setTimeout(() => setFetchSuccessMsg(null), 4000);
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Failed to parse PDF');
    } finally {
      setParsingPdf(false);
      inputEl.value = '';
    }
  };

  const handleGalleryImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.currentTarget;
    const file = inputEl.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setErr(null);

    try {
      const res = await api.uploadMedia(file);
      if (res.url) {
        up('image', res.url);
        setFetchSuccessMsg(t.uploadImgSuccess);
        setTimeout(() => setFetchSuccessMsg(null), 3000);
      }
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Failed to upload image');
    } finally {
      setUploadingImage(false);
      inputEl.value = '';
    }
  };

  const save = async (status?: 'published' | 'draft') => {
    const cleanTitle = stripAsterisks(f.title || '');
    if (!cleanTitle.trim()) {
      setErr(t.titleRequiredErr);
      return;
    }
    if (selectedCats.length === 0) {
      setErr(t.selectOneCatErr);
      return;
    }

    setBusy(true);
    setErr(null);

    const points = keyPointsText
      .split('\n')
      .map((s) => stripAsterisks(s.trim()))
      .filter(Boolean);

    const cleanSections: ArticleSectionDetail[] = (f.sections || []).map((sec) => ({
      heading: stripAsterisks(sec.heading || ''),
      paragraphs: (sec.paragraphs || []).map((p) => stripAsterisks(p)),
      media: (sec.media || []).map((m) => ({
        ...m,
        url: (m.url || '').trim(),
        title: stripAsterisks(m.title || ''),
        caption: stripAsterisks(m.caption || ''),
      })).filter((m) => Boolean(m.url)),
      quote: sec.quote
        ? {
            sanskrit: stripAsterisks(sec.quote.sanskrit || ''),
            kannada: stripAsterisks(sec.quote.kannada || ''),
            translation: stripAsterisks(sec.quote.translation || ''),
          }
        : null,
      keyNotes: (sec.keyNotes || []).map((k) => stripAsterisks(k)),
    }));

    const payload: ArticleInput = {
      id: f.id,
      title: cleanTitle,
      subtitle: stripAsterisks(f.subtitle || ''),
      summary: stripAsterisks(f.summary || ''),
      scriptureRef: stripAsterisks(f.scriptureRef || ''),
      image: f.image,
      url: f.url,
      order: f.order,
      category: selectedCats[0] || 'ಸಾಮಾನ್ಯ',
      categories: selectedCats,
      categoryLabel: selectedCats[0] || 'ಸಾಮಾನ್ಯ',
      tags: selectedTags,
      readTime: '',
      sections: cleanSections,
      status: status || f.status || 'published',
      keyPoints: points,
      ...(canReassignOwner && ownerId ? { ownerId } : {}),
    };

    try {
      const saved = article && (article.id || article._id)
        ? await api.updateArticle(article.id || (article._id as string), payload)
        : await api.createArticle(payload);

      const savedMongoId = saved?._id ? String(saved._id) : '';
      if (savedMongoId && availablePlaylists.length > 0) {
        const syncCalls = availablePlaylists.map((pl) => {
          const existingIds = (pl.articleIds || []).filter(Boolean).map((a) => String(a._id));
          const wasIn = existingIds.includes(savedMongoId);
          const shouldBeIn = selectedPlaylistIds.includes(pl._id);
          if (wasIn === shouldBeIn) return null;
          const nextIds = shouldBeIn
            ? Array.from(new Set([...existingIds, savedMongoId]))
            : existingIds.filter((id) => id !== savedMongoId);
          return api.updatePlaylist(pl._id, { articleIds: nextIds });
        }).filter(Boolean) as Promise<unknown>[];
        if (syncCalls.length > 0) {
          await Promise.all(syncCalls);
        }
      }
      const pendingPlaylistTitle = stripAsterisks(newPlaylistInput.trim());
      if (savedMongoId && pendingPlaylistTitle) {
        const createdPl = await api.createPlaylist({
          title: pendingPlaylistTitle,
          accentColor,
          articleIds: [savedMongoId],
          ...(canReassignOwner && ownerId ? { ownerId } : {}),
        });
        onPlaylistCreated?.(createdPl);
        setNewPlaylistInput('');
      }
      onSaved();
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Save failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`${card} p-4 sm:p-6 space-y-6`}>
      <div className="flex items-center justify-between gap-2 border-b border-black/10 pb-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider" style={{ color: accentColor }}>
            {t.editorEyebrow}
          </span>
          <h2 className="font-serif text-xl font-bold">{article ? t.editArticleHeading : t.newArticleHeading}</h2>
        </div>
        <button onClick={onCancel} className={ghost}>{t.cancelBtn}</button>
      </div>

      {fetchSuccessMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{fetchSuccessMsg}</span>
        </div>
      )}

      {/* Smart Fetch Actions */}
      <div className="grid md:grid-cols-2 gap-3">
        <div className="rounded-xl border border-black/10 p-3.5 bg-[#fbf8f2] space-y-2">
          <span className="text-xs font-bold flex items-center gap-1.5" style={{ color: accentColor }}>
            <Globe className="w-3.5 h-3.5" />
            {t.fetchUrlTitle}
          </span>
          <div className="flex gap-2">
            <input
              className={`${field} flex-1 text-xs`}
              value={fetchUrlInput}
              onChange={(e) => setFetchUrlInput(e.target.value)}
              placeholder={t.fetchUrlPlaceholder}
            />
            <button
              type="button"
              disabled={fetchingUrl || !fetchUrlInput.trim()}
              onClick={handleFetchUrl}
              style={primaryStyle}
              className={`${btn} shrink-0 text-xs`}
            >
              {fetchingUrl ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              {t.fetchBtn}
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-black/10 p-3.5 bg-[#fbf8f2] space-y-2">
          <span className="text-xs font-bold flex items-center gap-1.5" style={{ color: accentColor }}>
            <FileText className="w-3.5 h-3.5" />
            {t.uploadPdfTitle}
          </span>
          <div className="flex items-center gap-2 pt-0.5">
            <label className={`${ghost} cursor-pointer text-xs flex items-center gap-1.5`}>
              <Upload className="w-3.5 h-3.5" />
              {parsingPdf ? t.parsingPdfBtn : t.selectPdfBtn}
              <input type="file" accept="application/pdf" className="hidden" disabled={parsingPdf} onChange={handlePdfUpload} />
            </label>
            <span className="text-[11px] opacity-60">{t.pdfHelperText}</span>
          </div>
        </div>
      </div>

      {/* Super Admin Owner Assignment */}
      {canReassignOwner && adminAccounts.length > 0 && (
        <div className="rounded-xl border border-black/10 p-3.5 bg-[#fbf8f2]">
          <label className="block text-xs font-bold mb-1.5" style={{ color: accentColor }}>
            {t.ownerLabel}
          </label>
          <select
            className={`${field} max-w-sm`}
            value={ownerId}
            onChange={(e) => setOwnerId(e.target.value)}
          >
            {adminAccounts.map((acc) => (
              <option key={acc._id} value={acc._id}>
                {acc.name} ({acc.role === 'super_admin' ? t.superAdminBadge : t.adminBadge}) — {acc.email}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Main Details */}
      <div className="space-y-4">
        <label className="block text-xs font-semibold">
          {t.titleLabel}
          <input
            translate={getNoTranslateAttr(f.title || '')}
            className={`${field} mt-1 text-base font-serif font-bold ${getNoTranslateClass(f.title || '')}`}
            value={f.title || ''}
            onChange={(e) => up('title', e.target.value)}
            placeholder={t.titlePlaceholder}
          />
        </label>

        <label className="block text-xs font-semibold">
          {t.subtitleLabel}
          <input
            translate={getNoTranslateAttr(f.subtitle || '')}
            className={`${field} mt-1 ${getNoTranslateClass(f.subtitle || '')}`}
            value={f.subtitle || ''}
            onChange={(e) => up('subtitle', e.target.value)}
            placeholder={t.subtitlePlaceholder}
          />
        </label>

        {/* Global Categories (Multi-Select) */}
        <div className="rounded-xl border border-black/10 p-3.5 bg-[#fdfbf7] space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-bold flex items-center gap-1.5" style={{ color: accentColor }}>
              <TagIcon className="w-3.5 h-3.5" />
              {t.categoriesLabel}
            </label>
            <button
              type="button"
              onClick={() => setShowNewCatInput((v) => !v)}
              style={{ color: accentColor }}
              className="text-xs font-bold hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              {showNewCatInput ? t.cancelBtn : t.addCategoryBtn}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((c) => {
              const isSelected = selectedCats.includes(c.name);
              const primaryLabel = lang === 'en' ? c.labelEn || getCategoryLabel(c.name, 'en') : c.name;
              return (
                <button
                  key={c._id || c.name}
                  type="button"
                  onClick={() => toggleCategorySelection(c.name)}
                  style={isSelected ? { backgroundColor: accentColor, borderColor: accentColor, color: '#fff' } : undefined}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    isSelected ? 'shadow-xs' : 'bg-white border-black/15 text-[#5e4b3c] hover:bg-black/5'
                  }`}
                >
                  <span>{primaryLabel}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </button>
              );
            })}
          </div>

          {showNewCatInput && (
            <form onSubmit={handleCreateCategoryInline} className="p-3 bg-white rounded-xl border border-black/10 space-y-2 mt-2">
              <div className="grid sm:grid-cols-2 gap-2">
                <input required className={field} value={newCatName} onChange={(e) => setNewCatName(e.target.value)} placeholder={t.newCategoryPlaceholder} />
                <input className={field} value={newCatEn} onChange={(e) => setNewCatEn(e.target.value)} placeholder={t.newCategoryEnPlaceholder} />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowNewCatInput(false)} className={ghost}>{t.cancelBtn}</button>
                <button type="submit" disabled={creatingCat || !newCatName.trim()} style={primaryStyle} className={btn}>
                  {creatingCat ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                  {t.addCategoryBtn}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* My Personal Tags */}
        <div className="rounded-xl border border-black/10 p-3.5 bg-[#fdfbf7] space-y-2.5">
          <span className="block text-xs font-bold flex items-center gap-1.5" style={{ color: accentColor }}>
            <TagIcon className="w-3.5 h-3.5" />
            {t.tagsLabel}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {Array.from(new Set([...myTags.map((tg) => tg.name), ...selectedTags])).map((tagName) => {
              const active = selectedTags.includes(tagName);
              const tagObj = myTags.find((tg) => tg.name === tagName);
              const col = tagObj?.color || accentColor;
              return (
                <button
                  key={tagName}
                  type="button"
                  onClick={() => toggleTagSelection(tagName)}
                  style={active ? { backgroundColor: col, borderColor: col, color: '#fff' } : { borderColor: `${col}55`, color: col }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border cursor-pointer transition-all bg-white"
                >
                  <span>#{tagName}</span>
                  {active && <Check className="w-3 h-3" />}
                </button>
              );
            })}
          </div>
          <div className="flex gap-2 max-w-sm">
            <input
              className={`${field} text-xs py-1.5`}
              value={newTagInput}
              onChange={(e) => setNewTagInput(e.target.value)}
              placeholder={t.newTagPlaceholder}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleCreateTagInline();
                }
              }}
            />
            <button
              type="button"
              onClick={handleCreateTagInline}
              disabled={creatingTag || !newTagInput.trim()}
              style={primaryStyle}
              className={`${btn} shrink-0`}
            >
              <Plus className="w-3.5 h-3.5" />
              {t.addTagBtn}
            </button>
          </div>
        </div>

        {/* Playlists Assignment */}
        <div className="rounded-xl border border-black/10 p-3.5 bg-[#fdfbf7] space-y-2.5">
          <span className="block text-xs font-bold flex items-center gap-1.5" style={{ color: accentColor }}>
            <ListMusic className="w-3.5 h-3.5" />
            {t.playlistsLabel}
          </span>
          {availablePlaylists.length === 0 ? (
            <p className="text-xs opacity-65">{t.noPlaylistsHint}</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {availablePlaylists.map((pl) => {
                const active = selectedPlaylistIds.includes(pl._id);
                const col = pl.accentColor || accentColor;
                return (
                  <button
                    key={pl._id}
                    type="button"
                    onClick={() => togglePlaylistSelection(pl._id)}
                    style={active ? { backgroundColor: col, borderColor: col, color: '#fff' } : { borderColor: `${col}55`, color: col }}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer transition-all bg-white"
                  >
                    <ListMusic className="w-3 h-3" />
                    <span>{pl.title}</span>
                    {active && <Check className="w-3 h-3" />}
                  </button>
                );
              })}
            </div>
          )}
          <div className="flex gap-2 max-w-sm">
            <input
              className={`${field} text-xs py-1.5`}
              value={newPlaylistInput}
              onChange={(e) => setNewPlaylistInput(e.target.value)}
              placeholder={t.newPlaylistPlaceholder}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleCreatePlaylistInline();
                }
              }}
            />
            <button
              type="button"
              onClick={handleCreatePlaylistInline}
              disabled={creatingPlaylist || !newPlaylistInput.trim()}
              style={primaryStyle}
              className={`${btn} shrink-0`}
            >
              {creatingPlaylist ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
              {t.addPlaylistBtn}
            </button>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <label className="block text-xs font-semibold">
            {t.slugLabel}
            <input className={`${field} mt-1`} value={f.id || ''} onChange={(e) => up('id', e.target.value)} placeholder={t.slugPlaceholder} />
          </label>
          <label className="block text-xs font-semibold">
            {t.scriptureRefLabel}
            <input
              translate={getNoTranslateAttr(f.scriptureRef || '')}
              className={`${field} mt-1 ${getNoTranslateClass(f.scriptureRef || '')}`}
              value={f.scriptureRef || ''}
              onChange={(e) => up('scriptureRef', e.target.value)}
              placeholder={t.scriptureRefPlaceholder}
            />
          </label>
        </div>

        {/* Image + Gallery Upload */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold">{t.imageLabel}</label>
          <div className="flex flex-wrap items-center gap-2">
            <input className={`${field} flex-1 min-w-[200px]`} value={f.image || ''} onChange={(e) => up('image', e.target.value)} placeholder="/images/shankaracharya.jpg" />
            <label style={primaryStyle} className={`${btn} cursor-pointer text-xs`}>
              <ImagePlus className="w-3.5 h-3.5" />
              {uploadingImage ? t.imageUploadingBtn : t.imageUploadBtn}
              <input type="file" accept="image/*" className="hidden" disabled={uploadingImage} onChange={handleGalleryImageUpload} />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {f.image && <img src={f.image} alt="Preview" className="w-14 h-14 rounded-xl object-cover border border-black/15 shadow-xs" />}
            <div className="flex flex-wrap gap-1.5">
              {AVATAR_OPTIONS.map((img) => (
                <button
                  key={img.path}
                  type="button"
                  onClick={() => up('image', img.path)}
                  style={f.image === img.path ? primaryStyle : undefined}
                  className={`text-[11px] px-2.5 py-1.5 rounded-lg border cursor-pointer ${
                    f.image === img.path ? 'border-transparent' : 'bg-white border-black/15 hover:bg-black/5'
                  }`}
                >
                  {lang === 'en' ? img.labelEn : img.labelKn}
                </button>
              ))}
            </div>
          </div>
        </div>

        <label className="block text-xs font-semibold">
          {t.summaryLabel}
          <textarea
            translate={getNoTranslateAttr(f.summary || '')}
            className={`${field} mt-1 ${getNoTranslateClass(f.summary || '')}`}
            rows={3}
            value={f.summary || ''}
            onChange={(e) => up('summary', e.target.value)}
            placeholder={t.summaryPlaceholder}
          />
        </label>

        <label className="block text-xs font-semibold">
          {t.keyPointsLabel}
          <textarea
            translate={getNoTranslateAttr(keyPointsText)}
            className={`${field} mt-1 ${getNoTranslateClass(keyPointsText)}`}
            rows={3}
            value={keyPointsText}
            onChange={(e) => setKeyPointsText(e.target.value)}
            placeholder={t.keyPointsPlaceholder}
          />
        </label>
      </div>

      {/* Sections Management */}
      <div className="space-y-4 pt-4 border-t border-black/10">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-serif font-bold text-base">{t.sectionsTitle} ({sections.length})</h3>
            <p className="text-xs opacity-70">{t.sectionsDesc}</p>
          </div>
          <button type="button" onClick={addSection} style={primaryStyle} className={btn}>
            <Plus className="w-3.5 h-3.5" />{t.addSectionBtn}
          </button>
        </div>

        <div className="space-y-4">
          {sections.map((sec, sIdx) => {
            const paragraphsText = (sec.paragraphs || []).join('\n\n');
            const keyNotesText = (sec.keyNotes || []).join('\n');
            const hasQuote = Boolean(sec.quote?.sanskrit || sec.quote?.kannada || sec.quote?.translation);

            return (
              <div key={sIdx} className="rounded-xl border border-black/10 p-4 bg-[#faf7f2]/60 space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-black/10 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full text-white flex items-center justify-center text-xs font-bold" style={{ backgroundColor: accentColor }}>
                      {sIdx + 1}
                    </span>
                    <span translate={getNoTranslateAttr(sec.heading || '')} className={`font-serif font-bold text-sm ${getNoTranslateClass(sec.heading || '')}`}>
                      {sec.heading || `${t.sectionPrefix} ${sIdx + 1}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button type="button" disabled={sIdx === 0} className={ghost} onClick={() => moveSection(sIdx, -1)} title={t.moveUp}>
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" disabled={sIdx === sections.length - 1} className={ghost} onClick={() => moveSection(sIdx, 1)} title={t.moveDown}>
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" className={`${ghost} text-red-700`} onClick={() => removeSection(sIdx)} title={t.deleteSection}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <label className="block text-xs font-semibold">
                  {t.sectionHeadingLabel}
                  <input
                    translate={getNoTranslateAttr(sec.heading || '')}
                    className={`${field} mt-1 font-serif ${getNoTranslateClass(sec.heading || '')}`}
                    value={sec.heading || ''}
                    onChange={(e) => updateSection(sIdx, { heading: e.target.value })}
                    placeholder={t.sectionHeadingPlaceholder}
                  />
                </label>

                <label className="block text-xs font-semibold">
                  {t.paragraphsLabel}
                  <textarea
                    translate={getNoTranslateAttr(paragraphsText)}
                    className={`${field} mt-1 font-sans text-sm leading-relaxed ${getNoTranslateClass(paragraphsText)}`}
                    rows={6}
                    value={paragraphsText}
                    onChange={(e) => {
                      const pars = e.target.value.split('\n\n').map((p) => p.trim()).filter(Boolean);
                      updateSection(sIdx, { paragraphs: pars });
                    }}
                    placeholder={t.paragraphsPlaceholder}
                  />
                </label>

                <SectionMediaEditor
                  paragraphs={sec.paragraphs || []}
                  media={sec.media || []}
                  accentColor={accentColor}
                  lang={lang}
                  onChange={(nextMedia) => updateSection(sIdx, { media: nextMedia })}
                />

                <div className="p-3 rounded-lg border border-black/10 bg-white space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold" style={{ color: accentColor }}>{t.quoteTitle}</span>
                    {!hasQuote && (
                      <button
                        type="button"
                        className={ghost}
                        onClick={() => updateSection(sIdx, { quote: { sanskrit: '', kannada: '', translation: '' } })}
                      >
                        <Plus className="w-3 h-3" />{t.addQuoteBtn}
                      </button>
                    )}
                  </div>

                  {(hasQuote || sec.quote) && (
                    <div className="space-y-2 pt-1">
                      <input
                        lang="sa"
                        translate="no"
                        className={`${field} sanskrit notranslate font-medium`}
                        placeholder={t.sanskritPlaceholder}
                        value={sec.quote?.sanskrit || ''}
                        onChange={(e) => updateSection(sIdx, { quote: { ...sec.quote, sanskrit: e.target.value } })}
                      />
                      <input
                        translate={getNoTranslateAttr(sec.quote?.kannada || '')}
                        className={`${field} ${getNoTranslateClass(sec.quote?.kannada || '')}`}
                        placeholder={t.kannadaPlaceholder}
                        value={sec.quote?.kannada || ''}
                        onChange={(e) => updateSection(sIdx, { quote: { ...sec.quote, kannada: e.target.value } })}
                      />
                      <input
                        className={field}
                        placeholder={t.translationPlaceholder}
                        value={sec.quote?.translation || ''}
                        onChange={(e) => updateSection(sIdx, { quote: { ...sec.quote, translation: e.target.value } })}
                      />
                    </div>
                  )}
                </div>

                <label className="block text-xs font-semibold">
                  {t.sectionNotesLabel}
                  <textarea
                    translate={getNoTranslateAttr(keyNotesText)}
                    className={`${field} mt-1 text-xs ${getNoTranslateClass(keyNotesText)}`}
                    rows={2}
                    value={keyNotesText}
                    onChange={(e) => {
                      const notes = e.target.value.split('\n').map((s) => s.trim()).filter(Boolean);
                      updateSection(sIdx, { keyNotes: notes });
                    }}
                    placeholder={t.sectionNotesPlaceholder}
                  />
                </label>
              </div>
            );
          })}
        </div>

        <button type="button" onClick={addSection} className={`${ghost} w-full justify-center py-2`}>
          <Plus className="w-3.5 h-3.5" />{t.addAnotherSectionBtn}
        </button>
      </div>

      {err && <p className="text-sm text-red-600" role="alert">{err}</p>}

      <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-black/10">
        {(!article || article.status === 'draft') ? (
          <label className="text-xs font-semibold inline-flex items-center gap-2">
            {t.statusLabel}
            <select className={`${field} w-auto`} value={f.status || 'published'} onChange={(e) => up('status', e.target.value as 'published' | 'draft' | 'unpublished')}>
              <option value="published">{t.statusPublishedOption}</option>
              <option value="draft">{t.statusDraftOption}</option>
            </select>
          </label>
        ) : (
          <span className="text-xs font-semibold">
            {t.statusLabel}: {article.status === 'unpublished' ? t.unpublishedBadge : t.publishedBadge}
          </span>
        )}
        <button disabled={busy} onClick={() => save()} style={primaryStyle} className={btn}>
          {busy ? t.savingBtn : t.saveBtn}
        </button>
        {(f.status === 'draft' || (f.status === 'unpublished' && canManagePublishedStatus)) && (
          <button disabled={busy} onClick={() => save('published')} className={`${btn} bg-emerald-700 text-white hover:bg-emerald-800`}>
            {f.status === 'unpublished' ? t.republishAction : t.saveAndPublishBtn}
          </button>
        )}
        {article && onDelete && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onDelete(article)}
            className={`${ghost} ml-auto border-red-200 text-red-700 hover:bg-red-50`}
          >
            <Trash2 className="w-3.5 h-3.5" />
            {t.deleteBtn}
          </button>
        )}
      </div>
    </div>
  );
};
