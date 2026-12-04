import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Headphones,
  ImagePlus,
  Link2,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Upload,
  Video,
  Youtube,
} from 'lucide-react';
import { api, SectionMediaItem, SectionMediaType } from '../../lib/api';
import { Language } from '../../lib/i18n';
import { parseYouTubeEmbedUrl, stripAsterisks } from '../../lib/textUtils';
import { InlineMediaBlock } from '../InlineMediaBlock';

const MEDIA_TYPES: Array<{
  type: SectionMediaType;
  labelKn: string;
  labelEn: string;
  placeholderEn: string;
  placeholderKn: string;
  accept?: string;
  icon: React.ReactNode;
}> = [
  {
    type: 'image',
    labelKn: 'ಚಿತ್ರ',
    labelEn: 'Image',
    placeholderEn: 'https://... image URL or click Upload Image',
    placeholderKn: 'ಚಿತ್ರದ URL ಹಾಕಿ ಅಥವಾ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ',
    accept: 'image/*',
    icon: <ImagePlus className="w-3.5 h-3.5" />,
  },
  {
    type: 'youtube',
    labelKn: 'YouTube',
    labelEn: 'YouTube',
    placeholderEn: 'https://www.youtube.com/watch?v=... or youtu.be/...',
    placeholderKn: 'YouTube ವೀಡಿಯೊ ಲಿಂಕ್ ಪೇಸ್ಟ್ ಮಾಡಿ...',
    icon: <Youtube className="w-3.5 h-3.5" />,
  },
  {
    type: 'video',
    labelKn: 'ವೀಡಿಯೊ',
    labelEn: 'Video',
    placeholderEn: 'https://... .mp4 URL or click Upload Video',
    placeholderKn: 'ವೀಡಿಯೊ URL ಅಥವಾ ಫೈಲ್ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ',
    accept: 'video/*',
    icon: <Video className="w-3.5 h-3.5" />,
  },
  {
    type: 'audio',
    labelKn: 'ಆಡಿಯೋ',
    labelEn: 'Audio',
    placeholderEn: 'https://... .mp3/.m4a URL or click Upload Audio',
    placeholderKn: 'ಆಡಿಯೋ URL ಅಥವಾ ಫೈಲ್ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ',
    accept: 'audio/*',
    icon: <Headphones className="w-3.5 h-3.5" />,
  },
  {
    type: 'link',
    labelKn: 'ಲಿಂಕ್',
    labelEn: 'Link',
    placeholderEn: 'https://... webpage or reference link',
    placeholderKn: 'ಬಾಹ್ಯ ವೆಬ್ ಲಿಂಕ್ (URL) ಹಾಕಿ...',
    icon: <Link2 className="w-3.5 h-3.5" />,
  },
];

const genId = () => `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

function getPositionLabel(pos: number, paragraphs: string[], isEn: boolean): string {
  if (pos === 0) return isEn ? 'Before Paragraph 1 (Top)' : 'ಪ್ಯಾರಾಗ್ರಾಫ್ 1 ಕ್ಕಿಂತ ಮೊದಲು';
  if (pos > 0 && pos <= paragraphs.length) {
    return isEn ? `After Paragraph ${pos}` : `ಪ್ಯಾರಾಗ್ರಾಫ್ ${pos} ರ ನಂತರ`;
  }
  return isEn ? 'End of Section' : 'ವಿಭಾಗದ ಕೊನೆಯಲ್ಲಿ';
}

interface SectionMediaEditorProps {
  paragraphs: string[];
  media: SectionMediaItem[];
  accentColor: string;
  lang: Language;
  onChange: (nextMedia: SectionMediaItem[]) => void;
}

export const SectionMediaEditor: React.FC<SectionMediaEditorProps> = ({
  paragraphs,
  media,
  accentColor,
  lang,
  onChange,
}) => {
  const isEn = lang === 'en';
  const [formOpen, setFormOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [draftType, setDraftType] = useState<SectionMediaType>('image');
  const [draftUrl, setDraftUrl] = useState('');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftCaption, setDraftCaption] = useState('');
  const [draftPos, setDraftPos] = useState<number>(paragraphs.length > 0 ? 1 : 0);
  const [uploading, setUploading] = useState(false);
  const [localErr, setLocalErr] = useState<string | null>(null);

  const primaryStyle = { backgroundColor: accentColor, color: '#ffffff' };
  const fieldCls = 'w-full rounded-lg border border-black/15 bg-white px-2.5 py-1.5 text-xs outline-none focus:ring-2';
  const ghostBtn = 'inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold border border-black/15 text-[#4a3b31] hover:bg-black/5 cursor-pointer disabled:opacity-40';

  const openNew = () => {
    setEditingIndex(null);
    setDraftType('image');
    setDraftUrl('');
    setDraftTitle('');
    setDraftCaption('');
    setDraftPos(paragraphs.length > 0 ? Math.min(1, paragraphs.length) : 0);
    setLocalErr(null);
    setFormOpen(true);
  };

  const openEdit = (idx: number) => {
    const item = media[idx];
    if (!item) return;
    setEditingIndex(idx);
    setDraftType(item.type);
    setDraftUrl(item.url);
    setDraftTitle(item.title || '');
    setDraftCaption(item.caption || '');
    setDraftPos(Number.isFinite(Number(item.afterParagraph)) ? item.afterParagraph : 0);
    setLocalErr(null);
    setFormOpen(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setLocalErr(null);
    try {
      const res = await api.uploadMedia(file);
      if (res.url) {
        setDraftUrl(res.url);
        if (!draftTitle.trim()) {
          setDraftTitle(file.name.replace(/\.[^/.]+$/, ''));
        }
      }
    } catch (err) {
      setLocalErr(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const saveDraftItem = () => {
    const cleanUrl = draftUrl.trim();
    if (!cleanUrl) {
      setLocalErr(isEn ? 'Please enter a valid URL or upload a file.' : 'ದಯವಿಟ್ಟು URL ಹಾಕಿ ಅಥವಾ ಫೈಲ್ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.');
      return;
    }
    if (!cleanUrl.startsWith('/uploads/') && !cleanUrl.startsWith('/images/') && !/^https?:\/\//i.test(cleanUrl)) {
      setLocalErr(isEn ? 'URL must start with https://, http://, or be an uploaded file.' : 'URL http:// ಅಥವಾ https:// ನಿಂದ ಪ್ರಾರಂಭವಾಗಬೇಕು.');
      return;
    }
    if (draftType === 'youtube' && !parseYouTubeEmbedUrl(cleanUrl)) {
      setLocalErr(isEn ? 'Invalid YouTube link. Paste a watch, youtu.be, shorts, or embed URL.' : 'ಮಾನ್ಯವಾದ YouTube ಲಿಂಕ್ ನೀಡಿ.');
      return;
    }

    const entry: SectionMediaItem = {
      id: editingIndex !== null && media[editingIndex]?.id ? media[editingIndex].id : genId(),
      type: draftType,
      url: cleanUrl,
      title: stripAsterisks(draftTitle),
      caption: stripAsterisks(draftCaption),
      afterParagraph: draftPos,
    };

    if (editingIndex !== null) {
      onChange(media.map((m, i) => (i === editingIndex ? entry : m)));
    } else {
      onChange([...media, entry]);
    }
    setFormOpen(false);
    setEditingIndex(null);
    setLocalErr(null);
  };

  const updateItemPos = (idx: number, nextPos: number) => {
    onChange(media.map((m, i) => (i === idx ? { ...m, afterParagraph: nextPos } : m)));
  };

  const moveItem = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= media.length) return;
    const copy = [...media];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    onChange(copy);
  };

  const removeItem = (idx: number) => {
    onChange(media.filter((_, i) => i !== idx));
    if (editingIndex === idx) {
      setFormOpen(false);
      setEditingIndex(null);
    }
  };

  const activeMeta = MEDIA_TYPES.find((t) => t.type === draftType) || MEDIA_TYPES[0];

  const renderPositionOptions = () => (
    <>
      <option value={0}>
        {isEn ? 'Before Paragraph 1 (Top of section)' : 'ಪ್ಯಾರಾಗ್ರಾಫ್ 1 ಕ್ಕಿಂತ ಮೊದಲು (ಮೇಲ್ಭಾಗದಲ್ಲಿ)'}
      </option>
      {paragraphs.map((p, idx) => {
        const snippet = stripAsterisks(p).slice(0, 42);
        return (
          <option key={idx + 1} value={idx + 1}>
            {isEn ? `After Paragraph ${idx + 1}` : `ಪ್ಯಾರಾಗ್ರಾಫ್ ${idx + 1} ರ ನಂತರ`}
            {snippet ? ` — "${snippet}${p.length > 42 ? '…' : ''}"` : ''}
          </option>
        );
      })}
      <option value={-1}>
        {isEn ? 'End of Section (After all paragraphs)' : 'ವಿಭಾಗದ ಕೊನೆಯಲ್ಲಿ (ಎಲ್ಲಾ ಪ್ಯಾರಾಗ್ರಾಫ್ ನಂತರ)'}
      </option>
    </>
  );

  return (
    <div className="p-3 rounded-lg border border-black/10 bg-white space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold" style={{ color: accentColor }}>
            {isEn
              ? 'In-Paragraph Multimedia (Image, YouTube, Video, Audio, Link) (Optional)'
              : 'ಪ್ಯಾರಾಗ್ರಾಫ್ ಮಧ್ಯೆ ಮಲ್ಟಿಮೀಡಿಯಾ (ಚಿತ್ರ, YouTube, ವೀಡಿಯೊ, ಆಡಿಯೋ, ಲಿಂಕ್)'}
          </span>
          {media.length > 0 && (
            <span
              className="text-[11px] font-bold px-2 py-0.5 rounded-full text-white"
              style={{ backgroundColor: accentColor }}
            >
              {media.length}
            </span>
          )}
        </div>
        {!formOpen && (
          <button type="button" onClick={openNew} className={ghostBtn}>
            <Plus className="w-3 h-3" />
            {isEn ? 'Add Media' : 'ಮೀಡಿಯಾ ಸೇರಿಸಿ'}
          </button>
        )}
      </div>

      {/* Existing Media Items in this Section */}
      {media.length > 0 && (
        <div className="space-y-2">
          {media.map((item, idx) => {
            const meta = MEDIA_TYPES.find((t) => t.type === item.type);
            return (
              <div
                key={item.id || idx}
                className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg border border-black/10 bg-[#faf7f2]"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span
                    className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-md text-white shrink-0"
                    style={{ backgroundColor: accentColor }}
                  >
                    {meta?.icon}
                    {meta ? (isEn ? meta.labelEn : meta.labelKn) : item.type}
                  </span>

                  {item.type === 'image' && (
                    <img
                      src={item.url}
                      alt=""
                      className="w-8 h-8 rounded object-cover border border-black/10 shrink-0"
                    />
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold truncate">
                      {item.title || item.caption || item.url}
                    </div>
                    <div className="text-[11px] opacity-65 truncate">
                      {getPositionLabel(item.afterParagraph, paragraphs, isEn)} · {item.url}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto shrink-0">
                  <select
                    aria-label={isEn ? 'Placement' : 'ಸ್ಥಾನ'}
                    className="rounded-md border border-black/15 bg-white px-2 py-1 text-[11px] flex-1 sm:flex-initial max-w-full sm:max-w-[190px]"
                    value={item.afterParagraph}
                    onChange={(e) => updateItemPos(idx, Number(e.target.value))}
                  >
                    {renderPositionOptions()}
                  </select>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveItem(idx, -1)}
                    className={ghostBtn}
                    title={isEn ? 'Move Up' : 'ಮೇಲೆ'}
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === media.length - 1}
                    onClick={() => moveItem(idx, 1)}
                    className={ghostBtn}
                    title={isEn ? 'Move Down' : 'ಕೆಳಗೆ'}
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(idx)}
                    className={ghostBtn}
                    title={isEn ? 'Edit Media' : 'ತಿದ್ದಿ'}
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    className={`${ghostBtn} text-red-700`}
                    title={isEn ? 'Remove Media' : 'ತೆಗೆದುಹಾಕಿ'}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Inline Panel */}
      {formOpen && (
        <div className="p-3 rounded-xl border border-black/15 bg-[#fdfbf7] space-y-3">
          {/* Type Pills */}
          <div className="flex flex-wrap gap-1.5">
            {MEDIA_TYPES.map((mt) => {
              const active = draftType === mt.type;
              return (
                <button
                  key={mt.type}
                  type="button"
                  onClick={() => {
                    setDraftType(mt.type);
                    setLocalErr(null);
                  }}
                  style={active ? primaryStyle : undefined}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-all ${
                    active ? 'border-transparent shadow-xs' : 'bg-white border-black/15 hover:bg-black/5'
                  }`}
                >
                  {mt.icon}
                  {isEn ? mt.labelEn : mt.labelKn}
                </button>
              );
            })}
          </div>

          {/* Exact Position Selector */}
          <label className="block text-[11px] font-semibold">
            {isEn ? 'Place Media Here:' : 'ಎಲ್ಲಿ ಸೇರಿಸಬೇಕು? (ಸ್ಥಾನ ಆಯ್ಕೆಮಾಡಿ):'}
            <select
              className={`${fieldCls} mt-1`}
              value={draftPos}
              onChange={(e) => setDraftPos(Number(e.target.value))}
            >
              {renderPositionOptions()}
            </select>
          </label>

          {/* Source URL + File Upload */}
          <div className="space-y-1.5">
            <span className="block text-[11px] font-semibold">
              {activeMeta.accept
                ? isEn ? 'Media URL or File Upload *' : 'ಮೀಡಿಯಾ URL ಅಥವಾ ಫೈಲ್ ಅಪ್‌ಲೋಡ್ *'
                : isEn ? 'URL *' : 'ಲಿಂಕ್ / URL *'}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <input
                className={`${fieldCls} flex-1 min-w-[200px]`}
                value={draftUrl}
                onChange={(e) => setDraftUrl(e.target.value)}
                placeholder={isEn ? activeMeta.placeholderEn : activeMeta.placeholderKn}
              />
              {activeMeta.accept && (
                <label style={primaryStyle} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer">
                  {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  {uploading
                    ? (isEn ? 'Uploading…' : 'ಅಪ್‌ಲೋಡ್ ಆಗುತ್ತಿದೆ…')
                    : (isEn ? `Upload ${activeMeta.labelEn}` : `${activeMeta.labelKn} ಅಪ್‌ಲೋಡ್`)}
                  <input
                    type="file"
                    accept={activeMeta.accept}
                    disabled={uploading}
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                </label>
              )}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-2.5">
            <label className="block text-[11px] font-semibold">
              {isEn ? 'Title / Link Label (Optional)' : 'ಶೀರ್ಷಿಕೆ / ಲಿಂಕ್ ಹೆಸರು (ಐಚ್ಛಿಕ)'}
              <input
                className={`${fieldCls} mt-1`}
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder={isEn ? 'e.g. Kalady Discourse Video / Photo' : 'ಉದಾ: ವಿದ್ವಾಂಸರ ಪ್ರವಚನ / ಚಿತ್ರ'}
              />
            </label>
            <label className="block text-[11px] font-semibold">
              {isEn ? 'Caption / Description (Optional)' : 'ವಿವರಣೆ / ಕ್ಯಾಪ್ಷನ್ (ಐಚ್ಛಿಕ)'}
              <input
                className={`${fieldCls} mt-1`}
                value={draftCaption}
                onChange={(e) => setDraftCaption(e.target.value)}
                placeholder={isEn ? 'Short note shown below media...' : 'ಮೀಡಿಯಾ ಕೆಳಗೆ ಕಾಣಿಸುವ ಕಿರು ವಿವರಣೆ...'}
              />
            </label>
          </div>

          {/* Live compact preview */}
          {draftUrl.trim() && (
            <div className="border-t border-black/10 pt-2">
              <span className="text-[10px] font-bold uppercase tracking-wider opacity-60">
                {isEn ? 'Preview' : 'ಪೂರ್ವವೀಕ್ಷಣೆ'}
              </span>
              <InlineMediaBlock
                item={{
                  type: draftType,
                  url: draftUrl.trim(),
                  title: draftTitle,
                  caption: draftCaption,
                  afterParagraph: draftPos,
                }}
                isDark={false}
                lang={lang}
              />
            </div>
          )}

          {localErr && <p className="text-xs text-red-600 font-medium">{localErr}</p>}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                setEditingIndex(null);
                setLocalErr(null);
              }}
              className={ghostBtn}
            >
              {isEn ? 'Cancel' : 'ರದ್ದು'}
            </button>
            <button
              type="button"
              disabled={uploading}
              onClick={saveDraftItem}
              style={primaryStyle}
              className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {editingIndex !== null
                ? (isEn ? 'Update Media' : 'ಮೀಡಿಯಾ ನವೀಕರಿಸಿ')
                : (isEn ? 'Insert Media Here' : 'ಇಲ್ಲಿ ಸೇರಿಸಿ')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
