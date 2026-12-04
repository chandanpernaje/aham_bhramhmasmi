import type { ArticleItem } from '../data/articles';
import type { SectionMediaItem } from '../data/articleDetails';

const HAS_INDIC = /[\u0C80-\u0CFF\u0900-\u097F]/;
const HAS_DEVANAGARI_LETTER = /[\u0900-\u0963\u0966-\u097F]/;
const HAS_KANNADA_LETTER = /[\u0C80-\u0CFF]/;

/** Remove stray markdown asterisks while preserving clean bullet prefixes. */
export function stripAsterisks(raw?: string): string {
  if (!raw) return '';
  let s = String(raw).replace(/^\s*\*+\s*•\s*/, '• ');
  s = s.replace(/\*+/g, '');
  s = s.replace(/[^\S\r\n]{2,}/g, ' ').trim();
  return s === '#' ? '' : s;
}

/** True when text contains Kannada or Devanagari script. */
export function hasIndicScript(text?: string): boolean {
  return HAS_INDIC.test(text || '');
}

/** HTML5 translate attribute protection for Kannada/Sanskrit article content (leaves English original articles translatable). */
export function getNoTranslateAttr(text?: string): 'no' | undefined {
  return hasIndicScript(text) ? 'no' : undefined;
}

export function getNoTranslateClass(text?: string): string {
  return hasIndicScript(text) ? 'notranslate' : '';
}

/** Normalized non-empty category list for an article (supports both legacy single `category` and multi `categories`). */
export function getArticleCategories(article: Pick<ArticleItem, 'category' | 'categories'>): string[] {
  const list: string[] = [];
  if (Array.isArray(article.categories)) {
    for (const c of article.categories) {
      const clean = String(c || '').trim();
      if (clean && !list.includes(clean)) list.push(clean);
    }
  }
  if (list.length === 0 && article.category) {
    const clean = String(article.category).trim();
    if (clean) list.push(clean);
  }
  return list;
}

export type ParagraphBlock =
  | { type: 'verse'; lines: string[]; citation?: string; isDevanagari: boolean; startPara: number; endPara: number }
  | { type: 'bullet'; text: string; startPara: number; endPara: number }
  | { type: 'prose'; text: string; startPara: number; endPara: number };

const isBulletLine = (p: string) => p.startsWith('•') || p.startsWith('- ');
const isCitationLine = (p: string) => /^—\s+.{2,75}$/.test(p.trim());

const isExplicitVerseLine = (p: string) => {
  if (isBulletLine(p)) return false;
  if (HAS_DEVANAGARI_LETTER.test(p)) return true;
  if (p.includes('॥') || /\|\|/.test(p)) return p.length < 360;
  if ((p.endsWith('।') || /\|$/.test(p)) && p.length < 240) return true;
  if (/[।]\s*(?:\([^)]+\))?\s*$/.test(p) && p.length < 240) return true;
  return false;
};

const isShlokaCandidateLine = (p: string) => {
  if (isBulletLine(p) || p.length > 140 || p.length < 4) return false;
  // Prose intros ending in colon / sentence-enders / wrapped in parens / containing em-dash separator are not verse padas
  if (/[:?!]$/.test(p)) return false;
  if (p.endsWith('.') && !p.endsWith('...')) return false;
  if (p.startsWith('(') && p.endsWith(')')) return false;
  if (p.includes(' — ')) return false;
  if (/^(ಅನುವಾದ|ಅಂದರೆ|ಇಲ್ಲಿ|ಗಮನಿಸಿ|ಮೊದಲ|ಎರಡ|ಮೂರ|ನಾಲ್ಕ|ಐದ|ಆದರೆ|ಹಾಗೆ|ಪ್ರಶ್ನೆ|ಉತ್ತರ|—)/.test(p)) return false;
  if ((p.match(/"/g) || []).length >= 2) return false;
  return true;
};

/**
 * Cleans `*` marks and groups consecutive lines of a Sanskrit/Kannada-script shloka
 * (2, 3, or 4 lines + optional citation) into one unified verse block.
 */
export function groupSectionParagraphs(rawParagraphs: string[]): ParagraphBlock[] {
  const paragraphs = (rawParagraphs || []).map(stripAsterisks).filter(Boolean);
  const verseFlags = paragraphs.map((p) => isExplicitVerseLine(p));

  // Backward pass: attach opening/middle shloka padas in Kannada script to their concluding । / ॥ lines
  for (let i = paragraphs.length - 1; i >= 0; i--) {
    if (verseFlags[i]) continue;
    if (!isShlokaCandidateLine(paragraphs[i])) continue;

    // Never merge a Kannada prose caption with a Devanagari verse block immediately after it
    const nextIsDevanagari = i + 1 < paragraphs.length && HAS_DEVANAGARI_LETTER.test(paragraphs[i + 1]);
    const currIsKannada = HAS_KANNADA_LETTER.test(paragraphs[i]);
    if (nextIsDevanagari && currIsKannada) continue;

    if (i + 1 < paragraphs.length && verseFlags[i + 1]) {
      let j = i + 1;
      let hasVerseEnd = false;
      while (j < paragraphs.length && verseFlags[j]) {
        if (paragraphs[j].includes('॥') || paragraphs[j].includes('।') || paragraphs[j].includes('|')) {
          hasVerseEnd = true;
        }
        j++;
      }
      if (hasVerseEnd) {
        verseFlags[i] = true;
      }
    }
  }

  // Forward pass: keep short truncated ellipsis verse halves attached (e.g. "ತದೈವ ...ಪದವೀಂ ...")
  for (let i = 1; i < paragraphs.length; i++) {
    if (!verseFlags[i] && verseFlags[i - 1] && paragraphs[i].endsWith('...') && isShlokaCandidateLine(paragraphs[i])) {
      verseFlags[i] = true;
    }
  }

  const blocks: ParagraphBlock[] = [];
  let i = 0;
  while (i < paragraphs.length) {
    if (verseFlags[i]) {
      const lines = [paragraphs[i]];
      let j = i + 1;
      while (j < paragraphs.length && verseFlags[j]) {
        lines.push(paragraphs[j]);
        j++;
      }
      let citation: string | undefined;
      if (j < paragraphs.length && isCitationLine(paragraphs[j])) {
        citation = paragraphs[j];
        j++;
      }
      blocks.push({
        type: 'verse',
        lines,
        citation,
        isDevanagari: lines.some((l) => HAS_DEVANAGARI_LETTER.test(l)),
        startPara: i + 1,
        endPara: j,
      });
      i = j;
    } else if (isBulletLine(paragraphs[i])) {
      blocks.push({ type: 'bullet', text: paragraphs[i].replace(/^[•\-\s]+/, ''), startPara: i + 1, endPara: i + 1 });
      i++;
    } else {
      blocks.push({ type: 'prose', text: paragraphs[i], startPara: i + 1, endPara: i + 1 });
      i++;
    }
  }

  return blocks;
}

/** Extract YouTube video ID and embed/watch URLs from watch, youtu.be, shorts, live, or embed links. */
export function parseYouTubeEmbedUrl(rawUrl: string): { embedUrl: string; watchUrl: string } | null {
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    let videoId = '';

    if (host === 'youtu.be') {
      videoId = parsed.pathname.split('/').filter(Boolean)[0] || '';
    } else if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      if (parsed.pathname === '/watch') {
        videoId = parsed.searchParams.get('v') || '';
      } else if (
        parsed.pathname.startsWith('/shorts/') ||
        parsed.pathname.startsWith('/embed/') ||
        parsed.pathname.startsWith('/live/')
      ) {
        videoId = parsed.pathname.split('/')[2] || '';
      }
    }

    if (!/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) return null;

    const startRaw = parsed.searchParams.get('t') || parsed.searchParams.get('start') || '';
    const startSec = parseInt(startRaw, 10);
    const startQuery = Number.isFinite(startSec) && startSec > 0 ? `?start=${startSec}&rel=0` : '?rel=0';
    return {
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}${startQuery}`,
      watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
    };
  } catch {
    return null;
  }
}

/** Partition section media into top (before P1), per-block after-slots, and end-of-section fallback. */
export function partitionSectionMedia(
  media: SectionMediaItem[] | undefined,
  blocks: ParagraphBlock[]
): {
  topMedia: SectionMediaItem[];
  afterBlockMedia: SectionMediaItem[][];
  tailMedia: SectionMediaItem[];
} {
  const afterBlockMedia: SectionMediaItem[][] = blocks.map(() => []);
  const topMedia: SectionMediaItem[] = [];
  const tailMedia: SectionMediaItem[] = [];
  if (!media || media.length === 0) return { topMedia, afterBlockMedia, tailMedia };

  const maxPara = blocks.length > 0 ? blocks[blocks.length - 1].endPara : 0;

  for (const item of media) {
    if (!item || !item.url) continue;
    const pos = Number.isFinite(Number(item.afterParagraph)) ? Math.trunc(Number(item.afterParagraph)) : 0;
    if (pos === 0) {
      topMedia.push(item);
      continue;
    }
    if (pos > 0 && pos <= maxPara) {
      const bIdx = blocks.findIndex((b) => pos >= b.startPara && pos <= b.endPara);
      if (bIdx >= 0) {
        afterBlockMedia[bIdx].push(item);
        continue;
      }
    }
    tailMedia.push(item);
  }

  return { topMedia, afterBlockMedia, tailMedia };
}
