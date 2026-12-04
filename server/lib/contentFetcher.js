import * as cheerio from 'cheerio';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import UploadedMedia from '../models/UploadedMedia.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const uploadsDir = process.env.VERCEL
  ? path.join(os.tmpdir(), 'aham-uploads')
  : path.resolve(__dirname, '../../public/uploads');

function ensureUploadsDir() {
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
}

const DESKTOP_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const FB_CRAWLER_UA = 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)';

function cleanText(raw) {
  if (!raw) return '';
  let s = String(raw).replace(/^\s*\*+\s*•\s*/, '• ');
  s = s.replace(/\*+/g, '');
  s = s.replace(/[^\S\r\n]{2,}/g, ' ').trim();
  return s === '#' ? '' : s;
}

function detectCategory(text) {
  const lower = String(text || '').toLowerCase();
  if (lower.includes('soundarya') || lower.includes('ಸೌಂದರ್ಯ') || lower.includes('soundaryalahari') || lower.includes('ಸೌಂದರ್ಯಲಹರೀ')) {
    return 'ಸೌಂದರ್ಯಲಹರೀ';
  }
  if (lower.includes('sama') || lower.includes('ಸಾಮ') || lower.includes('vamadevya') || lower.includes('ಸಾಮೋಪಾಸನೆ')) {
    return 'ಸಾಮೋಪಾಸನೆ';
  }
  if (lower.includes('garuda') || lower.includes('ಗರುಡ') || lower.includes('maniman') || lower.includes('ಮಣಿಮಾನ್')) {
    return 'ಗರುಡಪುರಾಣ';
  }
  return 'ಶಂಕರತತ್ತ್ವ';
}

function isFacebookUrl(rawUrl) {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    return host === 'facebook.com' || host.endsWith('.facebook.com') || host === 'fb.com' || host.endsWith('.fb.com') || host === 'fb.watch';
  } catch {
    return false;
  }
}

function sanitizeImageUrl(candidate) {
  if (!candidate || typeof candidate !== 'string') return '/images/shankaracharya.jpg';
  const trimmed = candidate.trim();
  if (!trimmed.startsWith('http') && !trimmed.startsWith('/')) return '/images/shankaracharya.jpg';
  // Facebook lookaside crawler URLs return HTML pages instead of images in browsers
  if (trimmed.includes('lookaside.fbsbx.com')) return '/images/shankaracharya.jpg';
  return trimmed;
}

/**
 * Parse markdown-like or plain structured text (e.g. Facebook posts or PDF extracted text)
 * into structured article fields and sections.
 */
function parseStructuredTextToArticle(rawText, { fallbackTitle = 'ಹೊಸ ಲೇಖನ', url = '', image = '/images/shankaracharya.jpg', scriptureRef = 'ಶಾಸ್ತ್ರ ವಿಮರ್ಶೆ' } = {}) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    // Filter out pdf-parse v2 footer markers like "-- 1 of 4 --"
    .filter((l) => l && !/^--\s*\d+\s+of\s+\d+\s*--$/i.test(l));

  let title = '';
  let subtitle = '';
  const sections = [];
  let curHeading = '೧. ಪ್ರಸ್ತಾವನೆ';
  let curParagraphs = [];
  let curQuote = null;
  let curKeyNotes = [];
  const keyPoints = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Top-level markdown heading (# Title)
    const h1Match = line.match(/^#\s+(.+)$/);
    if (h1Match && !title) {
      title = cleanText(h1Match[1]);
      continue;
    }

    // Markdown subheading (## or ###)
    const subHeadingMatch = line.match(/^#{2,4}\s+(.+)$/);
    const numberedHeading =
      !subHeadingMatch &&
      line.length < 90 &&
      /^([0-9\u0CE6-\u0CEF]+[\.\-\)]\s+\S|ಪ್ರಸ್ತಾವನೆ|ಪೂರ್ವಪಕ್ಷ|ಸಿದ್ಧಾಂತ|ಉಪಸಂಹಾರ)/.test(line) &&
      !line.endsWith('।') &&
      !line.endsWith('॥');

    if (subHeadingMatch || numberedHeading) {
      const headingText = cleanText(subHeadingMatch ? subHeadingMatch[1] : line);
      if (curParagraphs.length > 0 || curQuote || curKeyNotes.length > 0) {
        sections.push({
          heading: curHeading,
          paragraphs: curParagraphs,
          quote: curQuote,
          keyNotes: curKeyNotes,
        });
        curParagraphs = [];
        curQuote = null;
        curKeyNotes = [];
      }
      if (headingText) curHeading = headingText;
      continue;
    }

    // Subtitle immediately following top title
    if (title && !subtitle && sections.length === 0 && curParagraphs.length === 0 && line.length < 160 && (/^\*\*.+\*\*$/.test(line) || i <= 2)) {
      const cleanedSub = cleanText(line);
      if (cleanedSub && cleanedSub !== title) {
        subtitle = cleanedSub;
        continue;
      }
    }

    // Blockquote lines (> ...)
    if (line.startsWith('>')) {
      const qText = cleanText(line.replace(/^>\s*/, ''));
      if (qText) {
        if (!curQuote) {
          curQuote = {
            sanskrit: qText.includes('॥') || qText.includes('।') ? qText : '',
            kannada: qText.includes('॥') || qText.includes('।') ? '' : qText,
            translation: '',
          };
        } else {
          curQuote.kannada = curQuote.kannada ? `${curQuote.kannada}\n${qText}` : qText;
        }
      }
      continue;
    }

    // Bullet lines (* item or - item or • item)
    if (/^(\*|-|•)\s+/.test(line)) {
      const bullet = cleanText(line.replace(/^(\*|-|•)\s+/, '• '));
      if (bullet) {
        curParagraphs.push(bullet);
        const point = cleanText(bullet.replace(/^•\s*/, ''));
        if (keyPoints.length < 5 && point.length > 10 && point.length < 240) {
          keyPoints.push(point);
        }
      }
      continue;
    }

    const cleanedLine = cleanText(line);
    if (!cleanedLine) continue;

    if (!title && i === 0 && cleanedLine.length < 200) {
      title = cleanedLine;
      continue;
    }

    curParagraphs.push(cleanedLine);
  }

  if (curParagraphs.length > 0 || curQuote || curKeyNotes.length > 0) {
    sections.push({
      heading: curHeading,
      paragraphs: curParagraphs,
      quote: curQuote,
      keyNotes: curKeyNotes,
    });
  }

  if (!title) {
    title = cleanText(fallbackTitle) || 'ಹೊಸ ಲೇಖನ';
  }

  if (sections.length === 0) {
    sections.push({
      heading: '೧. ಲೇಖನ ವಿವರಣೆ',
      paragraphs: [cleanText(rawText).slice(0, 1500) || title],
      quote: null,
      keyNotes: [],
    });
  }

  const allText = `${title} ${subtitle} ${rawText}`;
  const category = detectCategory(allText);
  const firstProse = sections.find((s) => s.paragraphs.length > 0)?.paragraphs[0] || subtitle || title;
  const summary = firstProse.slice(0, 500);

  if (keyPoints.length === 0) {
    for (const s of sections) {
      for (const p of s.paragraphs) {
        if (keyPoints.length < 5 && p.length > 25 && p.length < 260 && !p.includes('॥')) {
          keyPoints.push(cleanText(p.replace(/^[•\-\s]+/, '')));
        }
      }
    }
  }

  return {
    title,
    subtitle,
    category,
    categories: [category],
    categoryLabel: category,
    image: sanitizeImageUrl(image),
    url,
    summary,
    keyPoints: keyPoints.length > 0 ? keyPoints : [summary.slice(0, 140)],
    scriptureRef,
    sections,
  };
}

function parseHtmlIntoSections(htmlContent, fallbackTitle) {
  const $ = cheerio.load(htmlContent || '');
  $('.sharedaddy, #jp-post-flair, .wpcnt, .post-meta, script, style, noscript, .comments-area').remove();

  const sections = [];
  let currentHeading = '೧. ಪ್ರಸ್ತಾವನೆ';
  let currentParagraphs = [];
  let currentQuote = null;
  let currentKeyNotes = [];
  const keyPoints = [];

  $('h2, h3, h4, p, blockquote, ul, ol').each((_, el) => {
    const tag = el.tagName.toLowerCase();
    const text = cleanText($(el).text());
    if (!text) return;

    if (tag === 'h2' || tag === 'h3' || tag === 'h4') {
      if (currentParagraphs.length > 0 || currentQuote || currentKeyNotes.length > 0) {
        sections.push({
          heading: currentHeading,
          paragraphs: currentParagraphs,
          quote: currentQuote,
          keyNotes: currentKeyNotes,
        });
        currentParagraphs = [];
        currentQuote = null;
        currentKeyNotes = [];
      }
      currentHeading = text;
    } else if (tag === 'blockquote') {
      currentQuote = {
        sanskrit: text.includes('॥') || text.includes('।') ? text : '',
        kannada: text,
        translation: '',
      };
    } else if (tag === 'ul' || tag === 'ol') {
      $(el).find('li').each((_, li) => {
        const itemText = cleanText($(li).text());
        if (itemText) {
          currentKeyNotes.push(itemText);
          if (keyPoints.length < 5) keyPoints.push(itemText);
        }
      });
    } else if (tag === 'p') {
      const splitLines = text.split(/\r?\n/).map(cleanText).filter(Boolean);
      currentParagraphs.push(...splitLines);
    }
  });

  if (currentParagraphs.length > 0 || currentQuote || currentKeyNotes.length > 0) {
    sections.push({
      heading: currentHeading,
      paragraphs: currentParagraphs,
      quote: currentQuote,
      keyNotes: currentKeyNotes,
    });
  }

  if (sections.length === 0) {
    const plain = cleanText($('body').text()) || fallbackTitle;
    sections.push({
      heading: '೧. ಲೇಖನ ವಿವರಣೆ',
      paragraphs: [plain],
      keyNotes: [],
    });
  }

  return { sections, keyPoints };
}

/**
 * Fetch post content from a public Facebook post/permalink using Facebook crawler headers.
 */
async function tryFetchFacebookPost(targetUrl) {
  const response = await fetch(targetUrl, {
    headers: {
      'User-Agent': FB_CRAWLER_UA,
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9,kn;q=0.8',
    },
    redirect: 'follow',
  });

  if (!response.ok) {
    throw new Error(`Facebook returned HTTP ${response.status}. Ensure the post link is public.`);
  }

  const html = await response.text();
  const $ = cheerio.load(html);

  const rawOgTitle = cleanText(
    ($('meta[property="og:title"]').attr('content') || $('title').text() || '').replace(/\s*\|\s*Facebook\s*$/i, '')
  );
  // Strip leading group/page prefix like "ಅನಂತೇಶ್ವರ | # ಮಣಿಮಂತಾವತಾರ-ನಿರಸನಂ" -> "ಮಣಿಮಂತಾವತಾರ-ನಿರಸನಂ"
  const ogTitle = rawOgTitle.includes('|') ? cleanText(rawOgTitle.split('|').slice(1).join('|')) : rawOgTitle;

  const ogDesc = ($('meta[property="og:description"]').attr('content') || '').trim();
  const ogImage = $('meta[property="og:image"]').attr('content') || '';

  // Try extracting full embedded JSON post text ("message":{"text":"..."})
  let fullMessage = '';
  const msgRegex = /"message":\{"text":"((?:[^"\\]|\\.)*)"\}/g;
  for (const match of html.matchAll(msgRegex)) {
    try {
      const decoded = JSON.parse(`"${match[1]}"`);
      if (decoded && decoded.length > fullMessage.length) {
        fullMessage = decoded;
      }
    } catch {
      // Skip malformed match
    }
  }

  // Fallback to largest text field containing Indic text or longer than og:description
  if (!fullMessage) {
    const textRegex = /"text":"((?:[^"\\]|\\.)*\\u0c[0-9a-f]{2}(?:[^"\\]|\\.)*)"/gi;
    for (const match of html.matchAll(textRegex)) {
      try {
        const decoded = JSON.parse(`"${match[1]}"`);
        if (decoded && decoded.length > fullMessage.length) {
          fullMessage = decoded;
        }
      } catch {
        // Ignore
      }
    }
  }

  const bestText = fullMessage.length >= ogDesc.length ? fullMessage : ogDesc;
  if (!bestText && !ogTitle) {
    throw new Error('Could not extract public post text from this Facebook URL (it may require login or be private).');
  }

  // Look for a direct fbcdn post photo (skipping crawler lookaside HTML URLs and tiny 24x24 profile avatars)
  const cdnMatches = Array.from(
    html.matchAll(/https:\\?\/\\?\/scontent[^"'\s]+\.(?:jpg|jpeg|png|webp)[^"'\s]*/gi),
    (m) => m[0].replace(/\\u0026/g, '&').replace(/&amp;/g, '&').replace(/\\\//g, '/')
  ).filter((u) => !/[sp](?:24x24|32x32|40x40|50x50|60x60)/i.test(u));

  const resolvedImage = sanitizeImageUrl(cdnMatches[0] || ogImage);

  return parseStructuredTextToArticle(bestText || ogTitle, {
    fallbackTitle: ogTitle || 'ಫೇಸ್‌ಬುಕ್ ಲೇಖನ',
    url: targetUrl,
    image: resolvedImage,
    scriptureRef: 'ಶಾಸ್ತ್ರ ವಿಮರ್ಶೆ',
  });
}

/**
 * Attempt to fetch article via WordPress REST API if applicable.
 */
async function tryFetchWordPressApi(targetUrl) {
  try {
    const parsed = new URL(targetUrl);
    const host = parsed.hostname;
    const segments = parsed.pathname.split('/').filter(Boolean);
    const slug = segments.length > 0 ? segments[segments.length - 1] : null;

    if (host.endsWith('wordpress.com')) {
      let apiUrl;
      if (slug && !['category', 'tag', 'author', 'page'].includes(segments[0])) {
        apiUrl = `https://public-api.wordpress.com/rest/v1.1/sites/${host}/posts/slug:${encodeURIComponent(slug)}`;
      } else {
        apiUrl = `https://public-api.wordpress.com/rest/v1.1/sites/${host}/posts?number=1`;
      }

      const res = await fetch(apiUrl, { headers: { Accept: 'application/json' } });
      if (res.ok) {
        const json = await res.json();
        const post = json.posts ? json.posts[0] : json;
        if (post && post.title) {
          const title$ = cheerio.load(`<div>${post.title}</div>`);
          const title = cleanText(title$('div').text());

          const excerpt$ = cheerio.load(`<div>${post.excerpt || ''}</div>`);
          const excerpt = cleanText(excerpt$('div').text().replace(/\[&hellip;\]/g, '...'));

          const { sections, keyPoints } = parseHtmlIntoSections(post.content, title);

          const img$ = cheerio.load(post.content || '');
          const image = sanitizeImageUrl(post.featured_image || img$('img').first().attr('src'));

          const allText = `${title} ${excerpt} ${post.content || ''}`;
          const category = detectCategory(allText);

          if (keyPoints.length === 0) {
            sections.forEach((s) => {
              s.paragraphs.forEach((p) => {
                if (keyPoints.length < 5 && p.length > 25 && p.length < 280) {
                  keyPoints.push(cleanText(p.replace(/^[•\-\s]+/, '')));
                }
              });
            });
          }

          const summary = excerpt || (sections[0]?.paragraphs?.[0] || title).slice(0, 400);

          return {
            title,
            subtitle: '',
            category,
            categories: [category],
            categoryLabel: category,
            image,
            url: post.URL || targetUrl,
            summary: summary.slice(0, 600),
            keyPoints: keyPoints.length > 0 ? keyPoints : [summary.slice(0, 140)],
            scriptureRef: 'ಶಾಸ್ತ್ರ ವಿಮರ್ಶೆ',
            sections,
          };
        }
      }
    } else if (slug) {
      const apiUrl = `${parsed.origin}/wp-json/wp/v2/posts?slug=${encodeURIComponent(slug)}&_embed`;
      const res = await fetch(apiUrl, { headers: { Accept: 'application/json' } });
      if (res.ok) {
        const posts = await res.json();
        if (Array.isArray(posts) && posts[0]) {
          const post = posts[0];
          const title = cleanText(cheerio.load(`<div>${post.title?.rendered || ''}</div>`)('div').text());
          const content = post.content?.rendered || '';
          const excerpt = cleanText(cheerio.load(`<div>${post.excerpt?.rendered || ''}</div>`)('div').text());

          const { sections, keyPoints } = parseHtmlIntoSections(content, title);
          const allText = `${title} ${excerpt} ${content}`;
          const category = detectCategory(allText);

          const featuredMedia = post._embedded?.['wp:featuredmedia']?.[0]?.source_url;
          const image = sanitizeImageUrl(featuredMedia || cheerio.load(content)('img').first().attr('src'));
          const summary = excerpt || (sections[0]?.paragraphs?.[0] || title).slice(0, 400);

          return {
            title,
            subtitle: '',
            category,
            categories: [category],
            categoryLabel: category,
            image,
            url: post.link || targetUrl,
            summary: summary.slice(0, 600),
            keyPoints: keyPoints.length > 0 ? keyPoints : [summary.slice(0, 140)],
            scriptureRef: 'ಶಾಸ್ತ್ರ ವಿಮರ್ಶೆ',
            sections,
          };
        }
      }
    }
  } catch {
    // Fall back to direct HTML scrape
  }
  return null;
}

/**
 * Fetch and extract structured article content from a web URL (Facebook, WordPress, or generic).
 */
export async function fetchArticleFromUrl(url) {
  if (!url || typeof url !== 'string') {
    throw new Error('URL is required');
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(url.trim());
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      throw new Error('URL must begin with http:// or https://');
    }
  } catch {
    throw new Error('Invalid web URL format');
  }

  const normalizedUrl = parsedUrl.toString();

  if (isFacebookUrl(normalizedUrl)) {
    return await tryFetchFacebookPost(normalizedUrl);
  }

  const wpResult = await tryFetchWordPressApi(normalizedUrl);
  if (wpResult) {
    return wpResult;
  }

  const response = await fetch(normalizedUrl, {
    headers: {
      'User-Agent': DESKTOP_UA,
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9,kn;q=0.8',
    },
    redirect: 'follow',
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch URL: HTTP ${response.status} ${response.statusText}`);
  }

  const html = await response.text();
  const $ = cheerio.load(html);

  $('.sharedaddy, #jp-post-flair, .wpcnt, .post-meta, script, style, noscript, .comments-area').remove();

  let title =
    $('meta[property="og:title"]').attr('content') ||
    $('h1.entry-title, h2.entry-title, .post h2, .post h1, article h1, article h2, .post-title').first().text().trim() ||
    $('title').text().trim() ||
    'ಹೊಸ ಲೇಖನ';
  title = cleanText(title.replace(/\s*[–\-|]\s*(?:adbhutam|Facebook|WordPress|blog).*$/i, ''));

  const image = sanitizeImageUrl(
    $('meta[property="og:image"]').attr('content') ||
      $('.entry-content img, .entry img, article img').first().attr('src')
  );

  const catText = $('.entry-categories, .cat-links, .post-category, meta[property="article:section"]').text();
  const allText = `${title} ${catText} ${$('body').text()}`;
  const category = detectCategory(allText);

  const contentEl = $('.entry-content, .entry, .post-content, article .content, article, main').first();
  const htmlToParse = contentEl.length > 0 ? contentEl.html() : $('body').html();
  const { sections, keyPoints } = parseHtmlIntoSections(htmlToParse, title);

  const metaDesc = cleanText(
    $('meta[property="og:description"]').attr('content') ||
      $('meta[name="description"]').attr('content') ||
      ''
  );

  const summary = metaDesc || (sections[0]?.paragraphs?.[0] || title).slice(0, 400);

  if (keyPoints.length === 0) {
    sections.forEach((s) => {
      s.paragraphs.forEach((p) => {
        if (keyPoints.length < 5 && p.length > 25 && p.length < 280) {
          keyPoints.push(cleanText(p.replace(/^[•\-\s]+/, '')));
        }
      });
    });
  }

  return {
    title,
    subtitle: '',
    category,
    categories: [category],
    categoryLabel: category,
    image,
    url: normalizedUrl,
    summary: summary.slice(0, 600),
    keyPoints: keyPoints.length > 0 ? keyPoints : [summary.slice(0, 140)],
    scriptureRef: 'ಶಾಸ್ತ್ರ ವಿಮರ್ಶೆ',
    sections,
  };
}

async function loadPdfParse() {
  if (typeof globalThis.DOMMatrix === 'undefined') {
    globalThis.DOMMatrix = class DOMMatrix {
      constructor() {
        this.a = 1; this.b = 0; this.c = 0; this.d = 1; this.e = 0; this.f = 0;
      }
    };
  }
  if (typeof globalThis.ImageData === 'undefined') {
    globalThis.ImageData = class ImageData {};
  }
  if (typeof globalThis.Path2D === 'undefined') {
    globalThis.Path2D = class Path2D {};
  }
  if (!globalThis.pdfjsWorker) {
    globalThis.pdfjsWorker = await import('pdfjs-dist/legacy/build/pdf.worker.mjs');
  }
  const { PDFParse } = await import('pdf-parse');
  return PDFParse;
}

/**
 * Extract structured article content from an uploaded PDF.
 */
export async function parseArticleFromPdf(buffer) {
  if (!buffer || !Buffer.isBuffer(buffer)) {
    throw new Error('Valid PDF buffer is required');
  }

  const PDFParse = await loadPdfParse();
  const parser = new PDFParse({ data: buffer });
  let fullText = '';
  try {
    const textResult = await parser.getText();
    fullText = (textResult.text || '').trim();
  } finally {
    await parser.destroy().catch(() => {});
  }

  if (!fullText) {
    throw new Error('Could not extract text from PDF (it might be a scanned image-only PDF)');
  }

  return parseStructuredTextToArticle(fullText, {
    fallbackTitle: 'PDF ಲೇಖನ',
    url: '',
    image: '/images/shankaracharya.jpg',
    scriptureRef: 'ಶಾಸ್ತ್ರ ಪ್ರಮಾಣ',
  });
}

const ALLOWED_MEDIA_MIME_EXT = {
  // Images
  'image/jpeg': { ext: 'jpg', kind: 'image' },
  'image/jpg': { ext: 'jpg', kind: 'image' },
  'image/png': { ext: 'png', kind: 'image' },
  'image/webp': { ext: 'webp', kind: 'image' },
  'image/gif': { ext: 'gif', kind: 'image' },
  'image/svg+xml': { ext: 'svg', kind: 'image' },
  // Audio
  'audio/mpeg': { ext: 'mp3', kind: 'audio' },
  'audio/mp3': { ext: 'mp3', kind: 'audio' },
  'audio/wav': { ext: 'wav', kind: 'audio' },
  'audio/x-wav': { ext: 'wav', kind: 'audio' },
  'audio/wave': { ext: 'wav', kind: 'audio' },
  'audio/ogg': { ext: 'ogg', kind: 'audio' },
  'audio/mp4': { ext: 'm4a', kind: 'audio' },
  'audio/x-m4a': { ext: 'm4a', kind: 'audio' },
  'audio/aac': { ext: 'aac', kind: 'audio' },
  'audio/flac': { ext: 'flac', kind: 'audio' },
  'audio/opus': { ext: 'opus', kind: 'audio' },
  'audio/webm': { ext: 'webm', kind: 'audio' },
  // Video
  'video/mp4': { ext: 'mp4', kind: 'video' },
  'video/webm': { ext: 'webm', kind: 'video' },
  'video/quicktime': { ext: 'mov', kind: 'video' },
  'video/x-m4v': { ext: 'm4v', kind: 'video' },
  'video/ogg': { ext: 'ogv', kind: 'video' },
};

const EXT_FALLBACK_KIND = {
  jpg: 'image', jpeg: 'image', png: 'image', webp: 'image', gif: 'image', svg: 'image',
  mp3: 'audio', wav: 'audio', ogg: 'audio', m4a: 'audio', aac: 'audio', flac: 'audio', opus: 'audio',
  mp4: 'video', webm: 'video', mov: 'video', m4v: 'video', ogv: 'video',
};

/**
 * Save a binary media Buffer (image, audio, or video) into public/uploads/.
 */
export async function saveUploadedMediaBuffer(buffer, { filename = 'media.bin', mimeType = '' } = {}) {
  if (!buffer || !Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new Error('Uploaded file buffer is empty');
  }

  const cleanMime = String(mimeType || '').split(';')[0].trim().toLowerCase();
  const rawExt = path.extname(String(filename || '')).replace(/^\./, '').toLowerCase();
  const resolved = ALLOWED_MEDIA_MIME_EXT[cleanMime]
    || (EXT_FALLBACK_KIND[rawExt] ? { ext: rawExt === 'jpeg' ? 'jpg' : rawExt, kind: EXT_FALLBACK_KIND[rawExt] } : null);

  if (!resolved) {
    throw new Error('Unsupported file format. Allowed: JPG, PNG, WebP, GIF, MP3, WAV, OGG, M4A, AAC, MP4, WebM, MOV');
  }

  const baseName = path.basename(String(filename || 'media'), path.extname(String(filename || '')));
  const safeBase = baseName.replace(/[^a-zA-Z0-9\-_]/g, '_') || resolved.kind;
  const safeName = `${Date.now()}-${safeBase}.${resolved.ext}`;
  const finalMime = cleanMime || (resolved.ext === 'svg' ? 'image/svg+xml' : `${resolved.kind}/${resolved.ext === 'jpg' ? 'jpeg' : resolved.ext}`);
  const filePath = path.join(uploadsDir, safeName);

  ensureUploadsDir();
  fs.writeFileSync(filePath, buffer);

  if (mongoose.connection.readyState === 1 && buffer.length <= 15 * 1024 * 1024) {
    await UploadedMedia.findOneAndUpdate(
      { filename: safeName },
      {
        filename: safeName,
        mimeType: finalMime,
        mediaType: resolved.kind,
        size: buffer.length,
        data: buffer,
      },
      { upsert: true }
    );
  }

  return {
    url: `/uploads/${safeName}`,
    mediaType: resolved.kind,
    mimeType: finalMime,
    size: buffer.length,
  };
}

/**
 * Save a base64 data-URL media file (image, audio, or video) to public/uploads/.
 */
export async function saveUploadedMedia(base64Data, originalName = 'media.bin') {
  if (!base64Data || !String(base64Data).includes('base64,')) {
    throw new Error('Invalid base64 media data');
  }
  const parts = String(base64Data).split('base64,');
  const mimeMatch = parts[0].match(/:(.*?);/);
  const mimeType = (mimeMatch ? mimeMatch[1] : '').toLowerCase();
  const buffer = Buffer.from(parts[1], 'base64');
  return saveUploadedMediaBuffer(buffer, { filename: originalName, mimeType });
}

/**
 * Save an uploaded gallery image (base64 string) to public/uploads/
 */
export async function saveUploadedImage(base64Data, originalName = 'image.jpg') {
  const saved = await saveUploadedMedia(base64Data, originalName);
  return saved.url;
}
