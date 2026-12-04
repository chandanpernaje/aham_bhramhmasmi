import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Check, ListMusic, Loader2, Pencil, Plus, Tag as TagIcon, Trash2 } from 'lucide-react';
import { api, ArticleItem, PlaylistItem, TagItem } from '../../lib/api';
import { Language } from '../../lib/i18n';
import { getNoTranslateAttr, getNoTranslateClass, stripAsterisks } from '../../lib/textUtils';

const card = 'rounded-2xl border border-black/10 bg-white shadow-sm';
const field = 'w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm outline-none focus:ring-2';
const btn = 'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer transition-all disabled:opacity-50';
const ghost = `${btn} border border-black/15 text-[#4a3b31] hover:bg-black/5`;

/* ==================== Personal Tags Manager ("My Tags") ==================== */
export const TagsManager: React.FC<{
  tags: TagItem[];
  articles: ArticleItem[];
  accentColor: string;
  targetOwnerId?: string;
  lang: Language;
  onRefresh: () => void;
}> = ({ tags, articles, accentColor, targetOwnerId, lang, onRefresh }) => {
  const isEn = lang === 'en';
  const [name, setName] = useState('');
  const [color, setColor] = useState(accentColor);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState(accentColor);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const primaryStyle = { backgroundColor: accentColor, color: '#fff' };

  const countArticlesWithTag = (tagName: string) =>
    articles.filter((a) => (a.tags || []).includes(tagName)).length;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = stripAsterisks(name.trim());
    if (!clean) return;
    setBusy(true);
    setErr(null);
    try {
      await api.createTag({ name: clean, color, ...(targetOwnerId ? { ownerId: targetOwnerId } : {}) });
      setName('');
      onRefresh();
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Failed to create tag');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveEdit = async (tag: TagItem) => {
    const clean = stripAsterisks(editName.trim());
    if (!clean) return;
    setBusy(true);
    setErr(null);
    try {
      await api.updateTag(tag._id, { name: clean, color: editColor });
      setEditingId(null);
      onRefresh();
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Failed to update tag');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (tag: TagItem) => {
    if (!window.confirm(isEn ? `Delete tag "#${tag.name}"?` : `"#${tag.name}" ಟ್ಯಾಗ್ ಅಳಿಸಬೇಕೇ?`)) return;
    try {
      await api.deleteTag(tag._id);
      onRefresh();
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Failed to delete tag');
    }
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleCreate} className={`${card} p-5 space-y-4`}>
        <div className="flex items-center gap-2">
          <TagIcon className="w-5 h-5" style={{ color: accentColor }} />
          <h3 className="font-serif font-bold text-base">
            {isEn ? 'Create Personal Tag' : 'ಹೊಸ ವೈಯಕ್ತಿಕ ಟ್ಯಾಗ್ ಸೇರಿಸಿ'}
          </h3>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex-1 min-w-[200px] block text-xs font-semibold">
            {isEn ? 'Tag Name *' : 'ಟ್ಯಾಗ್ ಹೆಸರು *'}
            <input
              required
              className={`${field} mt-1`}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={isEn ? 'e.g. Advaita, Upanishad, Critique' : 'ಉದಾ: ಅದ್ವೈತ, ಶ್ಲೋಕ ವಿಮರ್ಶೆ'}
            />
          </label>
          <label className="block text-xs font-semibold">
            {isEn ? 'Badge Color' : 'ಬಣ್ಣ'}
            <input
              type="color"
              className="mt-1 h-9 w-14 rounded-lg border border-black/15 cursor-pointer p-0.5 bg-white block"
              value={color}
              onChange={(e) => setColor(e.target.value)}
            />
          </label>
          <button disabled={busy || !name.trim()} style={primaryStyle} className={`${btn} py-2.5`}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            {isEn ? 'Add Tag' : 'ಟ್ಯಾಗ್ ಸೇರಿಸಿ'}
          </button>
        </div>
        {err && <p className="text-xs text-red-600">{err}</p>}
      </form>

      <div className={`${card} overflow-hidden`}>
        <div className="p-4 border-b border-black/10 bg-[#fcf9f4] flex items-center justify-between">
          <h4 className="font-serif font-bold text-sm">
            {isEn ? 'My Tags' : 'ನನ್ನ ಟ್ಯಾಗ್‌ಗಳು'} ({tags.length})
          </h4>
        </div>
        {tags.length === 0 ? (
          <p className="p-8 text-center text-sm opacity-65">
            {isEn ? 'No personal tags yet. Create tags above to organize your articles.' : 'ಇನ್ನೂ ಯಾವುದೇ ಟ್ಯಾಗ್ ಇಲ್ಲ. ಲೇಖನಗಳನ್ನು ವಿಂಗಡಿಸಲು ಮೇಲೆ ಟ್ಯಾಗ್ ಸೇರಿಸಿ.'}
          </p>
        ) : (
          <div className="divide-y divide-black/10">
            {tags.map((tg) => (
              <div key={tg._id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                {editingId === tg._id ? (
                  <div className="flex flex-wrap items-center gap-2 flex-1">
                    <input className={`${field} max-w-xs`} value={editName} onChange={(e) => setEditName(e.target.value)} />
                    <input type="color" className="h-9 w-12 rounded border p-0.5 cursor-pointer" value={editColor} onChange={(e) => setEditColor(e.target.value)} />
                    <button type="button" onClick={() => handleSaveEdit(tg)} disabled={busy} style={primaryStyle} className={btn}>
                      <Check className="w-3.5 h-3.5" />{isEn ? 'Save' : 'ಉಳಿಸಿ'}
                    </button>
                    <button type="button" onClick={() => setEditingId(null)} className={ghost}>{isEn ? 'Cancel' : 'ರದ್ದು'}</button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-3">
                      <span
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-white"
                        style={{ backgroundColor: tg.color || accentColor }}
                      >
                        #{tg.name}
                      </span>
                      <span className="text-xs opacity-65">
                        {countArticlesWithTag(tg.name)} {isEn ? 'articles' : 'ಲೇಖನಗಳು'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(tg._id);
                          setEditName(tg.name);
                          setEditColor(tg.color || accentColor);
                        }}
                        className={ghost}
                      >
                        <Pencil className="w-3.5 h-3.5" />{isEn ? 'Edit' : 'ತಿದ್ದಿ'}
                      </button>
                      <button type="button" onClick={() => handleDelete(tg)} className={`${ghost} text-red-700 hover:bg-red-50`}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* ==================== Personal Playlists / Collections ("My Playlists") ==================== */
export const PlaylistsManager: React.FC<{
  playlists: PlaylistItem[];
  myArticles: ArticleItem[];
  accentColor: string;
  targetOwnerId?: string;
  lang: Language;
  onRefresh: () => void;
}> = ({ playlists, myArticles, accentColor, targetOwnerId, lang, onRefresh }) => {
  const isEn = lang === 'en';
  const primaryStyle = { backgroundColor: accentColor, color: '#fff' };

  const [editing, setEditing] = useState<PlaylistItem | 'new' | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedArticleIds, setSelectedArticleIds] = useState<string[]>([]);
  const [plColor, setPlColor] = useState(accentColor);
  const [articleSearch, setArticleSearch] = useState('');
  const [publicArticles, setPublicArticles] = useState<ArticleItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    api.listArticles()
      .then((items) => {
        if (Array.isArray(items)) setPublicArticles(items);
      })
      .catch(() => {});
  }, []);

  const selectableArticles = useMemo(() => {
    const map = new Map<string, ArticleItem>();
    for (const a of myArticles) {
      if (a._id) map.set(String(a._id), a);
    }
    for (const a of publicArticles) {
      if (a._id && !map.has(String(a._id))) map.set(String(a._id), a);
    }
    return Array.from(map.values());
  }, [myArticles, publicArticles]);

  const openNew = () => {
    setEditing('new');
    setTitle('');
    setDescription('');
    setSelectedArticleIds([]);
    setPlColor(accentColor);
    setArticleSearch('');
    setErr(null);
  };

  const openEdit = (pl: PlaylistItem) => {
    setEditing(pl);
    setTitle(pl.title);
    setDescription(pl.description || '');
    setSelectedArticleIds((pl.articleIds || []).filter(Boolean).map((a) => String(a._id)));
    setPlColor(pl.accentColor || accentColor);
    setArticleSearch('');
    setErr(null);
  };

  const toggleArticle = (mongoId: string) => {
    setSelectedArticleIds((prev) => (prev.includes(mongoId) ? prev.filter((id) => id !== mongoId) : [...prev, mongoId]));
  };

  const moveArticle = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= selectedArticleIds.length) return;
    const next = [...selectedArticleIds];
    [next[idx], next[target]] = [next[target], next[idx]];
    setSelectedArticleIds(next);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    setErr(null);
    try {
      if (editing === 'new') {
        await api.createPlaylist({
          title: stripAsterisks(title),
          description: stripAsterisks(description),
          articleIds: selectedArticleIds,
          accentColor: plColor,
          ...(targetOwnerId ? { ownerId: targetOwnerId } : {}),
        });
      } else if (editing) {
        await api.updatePlaylist(editing._id, {
          title: stripAsterisks(title),
          description: stripAsterisks(description),
          articleIds: selectedArticleIds,
          accentColor: plColor,
        });
      }
      setEditing(null);
      onRefresh();
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Failed to save playlist');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (pl: PlaylistItem) => {
    if (!window.confirm(isEn ? `Delete playlist "${pl.title}"?` : `"${pl.title}" ಪ್ಲೇಲಿಸ್ಟ್ ಅಳಿಸಬೇಕೇ?`)) return;
    try {
      await api.deletePlaylist(pl._id);
      onRefresh();
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Failed to delete playlist');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-serif font-bold text-lg">{isEn ? 'My Playlists & Collections' : 'ನನ್ನ ಪ್ಲೇಲಿಸ್ಟ್‌ಗಳು / ಲೇಖನ ಸಂಗ್ರಹ'}</h3>
          <p className="text-xs opacity-70">
            {isEn ? 'Curate ordered collections from your own articles.' : 'ನಿಮ್ಮ ಸ್ವಂತ ಲೇಖನಗಳನ್ನು ಕ್ರಮಬದ್ಧ ಸಂಗ್ರಹಗಳಾಗಿ ಜೋಡಿಸಿ.'}
          </p>
        </div>
        {!editing && (
          <button type="button" onClick={openNew} style={primaryStyle} className={btn}>
            <Plus className="w-4 h-4" />
            {isEn ? 'Create Playlist' : 'ಹೊಸ ಪ್ಲೇಲಿಸ್ಟ್'}
          </button>
        )}
      </div>

      {err && <p className="text-xs text-red-600 bg-red-50 border border-red-200 p-3 rounded-xl">{err}</p>}

      {editing ? (
        <form onSubmit={handleSave} className={`${card} p-5 space-y-4`}>
          <div className="flex items-center justify-between border-b border-black/10 pb-3">
            <h4 className="font-serif font-bold text-base">
              {editing === 'new' ? (isEn ? 'New Playlist' : 'ಹೊಸ ಪ್ಲೇಲಿಸ್ಟ್') : (isEn ? 'Edit Playlist' : 'ಪ್ಲೇಲಿಸ್ಟ್ ತಿದ್ದಿ')}
            </h4>
            <button type="button" onClick={() => setEditing(null)} className={ghost}>{isEn ? 'Cancel' : 'ರದ್ದು'}</button>
          </div>

          <div className="grid sm:grid-cols-[1fr_auto] gap-3">
            <label className="block text-xs font-semibold">
              {isEn ? 'Playlist Title *' : 'ಸಂಗ್ರಹದ ಶೀರ್ಷಿಕೆ *'}
              <input required className={`${field} mt-1`} value={title} onChange={(e) => setTitle(e.target.value)} />
            </label>
            <label className="block text-xs font-semibold">
              {isEn ? 'Accent Color' : 'ಬಣ್ಣ'}
              <input type="color" className="mt-1 h-9 w-16 rounded border p-0.5 cursor-pointer block" value={plColor} onChange={(e) => setPlColor(e.target.value)} />
            </label>
          </div>

          <label className="block text-xs font-semibold">
            {isEn ? 'Description' : 'ವಿವರಣೆ'}
            <textarea className={`${field} mt-1`} rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </label>

          {/* Article Picker + Sequence Order */}
          <div className="grid md:grid-cols-2 gap-4 pt-2">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold block">{isEn ? 'Select Articles' : 'ಲೇಖನಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ'}</span>
                <span className="text-[11px] opacity-60">{selectableArticles.length}</span>
              </div>
              {selectableArticles.length > 0 && (
                <input
                  type="text"
                  className={`${field} text-xs py-1.5`}
                  value={articleSearch}
                  onChange={(e) => setArticleSearch(e.target.value)}
                  placeholder={isEn ? 'Search articles to add...' : 'ಸೇರಿಸಲು ಲೇಖನ ಹುಡುಕಿ...'}
                />
              )}
              <div className="max-h-60 overflow-y-auto border border-black/10 rounded-xl divide-y divide-black/10">
                {selectableArticles.length === 0 ? (
                  <p className="p-4 text-xs opacity-60">{isEn ? 'No articles available yet.' : 'ಯಾವುದೇ ಲೇಖನಗಳು ಲಭ್ಯವಿಲ್ಲ.'}</p>
                ) : (
                  selectableArticles
                    .filter((art) => !articleSearch.trim() || art.title.toLowerCase().includes(articleSearch.trim().toLowerCase()))
                    .map((art) => {
                      const mId = String(art._id || '');
                      if (!mId) return null;
                      const checked = selectedArticleIds.includes(mId);
                      const isDraft = art.status === 'draft' || art.status === 'unpublished';
                      return (
                        <label key={mId} className="flex items-center justify-between gap-2 p-2.5 hover:bg-black/5 cursor-pointer text-xs">
                          <span className="flex items-center gap-2.5 min-w-0 flex-1">
                            <input type="checkbox" checked={checked} onChange={() => toggleArticle(mId)} className="shrink-0" />
                            <span translate={getNoTranslateAttr(art.title)} className={`font-medium line-clamp-1 ${getNoTranslateClass(art.title)}`}>
                              {art.title}
                            </span>
                          </span>
                          <span
                            className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full shrink-0 ${
                              !isDraft
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {!isDraft ? (isEn ? 'Published' : 'ಪ್ರಕಟಿತ') : (isEn ? 'Draft' : 'ಕರಡು')}
                          </span>
                        </label>
                      );
                    })
                )}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold block">
                {isEn ? 'Ordered Items in Playlist' : 'ಸಂಗ್ರಹದ ಕ್ರಮ'} ({selectedArticleIds.length})
              </span>
              <div className="max-h-60 overflow-y-auto border border-black/10 rounded-xl divide-y divide-black/10 bg-[#faf7f2]/50">
                {selectedArticleIds.length === 0 ? (
                  <p className="p-4 text-xs opacity-60">{isEn ? 'No articles selected yet.' : 'ಇನ್ನೂ ಯಾವುದೇ ಲೇಖನ ಆಯ್ಕೆಯಾಗಿಲ್ಲ.'}</p>
                ) : (
                  selectedArticleIds.map((id, idx) => {
                    const art = selectableArticles.find((a) => String(a._id) === id);
                    return (
                      <div key={id} className="flex items-center justify-between gap-2 p-2.5 text-xs min-w-0">
                        <span className="font-bold opacity-60 w-5 shrink-0">{idx + 1}.</span>
                        <span className="flex-1 min-w-0 truncate font-medium">{art?.title || id}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button type="button" disabled={idx === 0} onClick={() => moveArticle(idx, -1)} className={ghost}>
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button type="button" disabled={idx === selectedArticleIds.length - 1} onClick={() => moveArticle(idx, 1)} className={ghost}>
                            <ArrowDown className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-black/10">
            <button type="button" onClick={() => setEditing(null)} className={ghost}>{isEn ? 'Cancel' : 'ರದ್ದು'}</button>
            <button type="submit" disabled={busy || !title.trim()} style={primaryStyle} className={btn}>
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              {isEn ? 'Save Playlist' : 'ಪ್ಲೇಲಿಸ್ಟ್ ಉಳಿಸಿ'}
            </button>
          </div>
        </form>
      ) : playlists.length === 0 ? (
        <div className={`${card} p-10 text-center space-y-2`}>
          <ListMusic className="w-10 h-10 mx-auto opacity-30" style={{ color: accentColor }} />
          <p className="text-sm opacity-70">{isEn ? 'No playlists created yet.' : 'ಇನ್ನೂ ಯಾವುದೇ ಪ್ಲೇಲಿಸ್ಟ್ ರಚಿಸಿಲ್ಲ.'}</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {playlists.map((pl) => {
            const validItems = (pl.articleIds || []).filter(Boolean);
            return (
            <div key={pl._id} className={`${card} p-4 flex flex-col justify-between gap-3 border-t-4`} style={{ borderTopColor: pl.accentColor || accentColor }}>
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-serif font-bold text-base">{pl.title}</h4>
                    {pl.description && <p className="text-xs opacity-70 mt-0.5">{pl.description}</p>}
                  </div>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-black/5 shrink-0">
                    {validItems.length} {isEn ? 'articles' : 'ಲೇಖನಗಳು'}
                  </span>
                </div>

                {validItems.length > 0 && (
                  <ol className="text-xs space-y-1 pt-2 border-t border-black/5">
                    {validItems.slice(0, 4).map((a, idx) => (
                      <li key={a._id} className="truncate opacity-80">
                        <span className="font-bold opacity-60 mr-1.5">{idx + 1}.</span>
                        <span translate={getNoTranslateAttr(a.title)} className={getNoTranslateClass(a.title)}>{a.title}</span>
                      </li>
                    ))}
                    {validItems.length > 4 && (
                      <li className="text-[11px] opacity-60">+{validItems.length - 4} {isEn ? 'more' : 'ಇನ್ನಷ್ಟು'}</li>
                    )}
                  </ol>
                )}
              </div>

              <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-black/10">
                <button type="button" onClick={() => openEdit(pl)} className={ghost}>
                  <Pencil className="w-3.5 h-3.5" />{isEn ? 'Edit' : 'ತಿದ್ದಿ'}
                </button>
                <button type="button" onClick={() => handleDelete(pl)} className={`${ghost} text-red-700 hover:bg-red-50`}>
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
