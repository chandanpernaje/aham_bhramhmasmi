import dotenv from 'dotenv';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Admin from './models/Admin.js';
import Article from './models/Article.js';
import Category from './models/Category.js';
import Tag from './models/Tag.js';
import Playlist from './models/Playlist.js';
import UploadedMedia from './models/UploadedMedia.js';
import { requireAuth, requireSuperAdmin } from './middleware/auth.js';
import { fetchArticleFromUrl, parseArticleFromPdf, saveUploadedImage, saveUploadedMedia, saveUploadedMediaBuffer, uploadsDir } from './lib/contentFetcher.js';
import { resolveSpeechLanguage, synthesizeSpeech } from './lib/ttsEngine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();
const PORT = process.env.PORT || 4000;
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:3000')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
for (const vercelHost of [
  process.env.VERCEL_URL,
  process.env.VERCEL_BRANCH_URL,
  process.env.VERCEL_PROJECT_PRODUCTION_URL,
]) {
  if (vercelHost) {
    allowedOrigins.push(`https://${vercelHost.replace(/^https?:\/\//i, '')}`);
  }
}

app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (
        allowedOrigins.includes(origin) ||
        (process.env.VERCEL && /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin))
      ) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: false,
  })
);
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const escapeRegex = (v) => String(v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

app.use(express.json({ limit: '50mb' }));
app.use('/uploads', express.static(uploadsDir));
app.get('/uploads/:filename', wrap(async (req, res, next) => {
  const safeFilename = path.basename(String(req.params.filename || ''));
  if (!safeFilename || safeFilename !== req.params.filename) return next();
  const mediaDoc = await UploadedMedia.findOne({ filename: safeFilename });
  if (!mediaDoc || !mediaDoc.data) return next();
  res.setHeader('Content-Type', mediaDoc.mimeType || 'application/octet-stream');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  return res.send(mediaDoc.data);
}));
app.use('/api/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false }));

const MAX_ADMINS = 4;
const ttsCache = new Map();
const slugify = (value) =>
  value.toString().normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu, '-').replace(/^-|-$/g, '') ||
  randomBytes(4).toString('hex');

const DEFAULT_CATEGORIES = [
  { name: 'ಸೌಂದರ್ಯಲಹರೀ', labelEn: 'Saundaryalahari', order: 1 },
  { name: 'ಸಾಮೋಪಾಸನೆ', labelEn: 'Samopasana', order: 2 },
  { name: 'ಗರುಡಪುರಾಣ', labelEn: 'Garuda Purana', order: 3 },
  { name: 'ಶಂಕರತತ್ತ್ವ', labelEn: 'Shankara Philosophy', order: 4 },
];

// Curated distinct dashboard theme presets assigned automatically when Super Admin creates up to 4 Admins
const ADMIN_THEME_PRESETS = [
  {
    accentColor: '#3730a3',
    surfaceTint: '#f4f6fc',
    headerStyle: 'gradient',
    badgeText: 'Admin Desk I',
    avatarUrl: '/images/devi.jpg',
  },
  {
    accentColor: '#047857',
    surfaceTint: '#f2f9f6',
    headerStyle: 'bordered',
    badgeText: 'Admin Desk II',
    avatarUrl: '/images/krishna.jpg',
  },
  {
    accentColor: '#9f1239',
    surfaceTint: '#fdf3f6',
    headerStyle: 'gradient',
    badgeText: 'Admin Desk III',
    avatarUrl: '/images/shiva.jpg',
  },
  {
    accentColor: '#0f766e',
    surfaceTint: '#f2f8f8',
    headerStyle: 'classic',
    badgeText: 'Admin Desk IV',
    avatarUrl: '/images/ganesha.jpg',
  },
];

const HEADER_STYLES = new Set(['classic', 'gradient', 'bordered', 'minimal']);

function stripAsterisks(raw) {
  if (!raw) return '';
  let s = String(raw).replace(/^\s*\*+\s*•\s*/, '• ');
  s = s.replace(/\*+/g, '');
  s = s.replace(/[^\S\r\n]{2,}/g, ' ').trim();
  return s === '#' ? '' : s;
}

function sanitizeHexColor(val, fallback) {
  const s = String(val || '').trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(s) ? s : fallback;
}

function sanitizeDashboardConfig(input = {}, base = {}) {
  const merged = { ...base, ...(input && typeof input === 'object' ? input : {}) };
  return {
    accentColor: sanitizeHexColor(merged.accentColor, '#c6923b'),
    surfaceTint: sanitizeHexColor(merged.surfaceTint, '#faf7f2'),
    headerStyle: HEADER_STYLES.has(merged.headerStyle) ? merged.headerStyle : 'classic',
    welcomeTitle: String(merged.welcomeTitle || '').trim().slice(0, 120),
    welcomeSubtitle: String(merged.welcomeSubtitle || '').trim().slice(0, 240),
    avatarUrl: String(merged.avatarUrl || '/images/shankaracharya.jpg').trim().slice(0, 500) || '/images/shankaracharya.jpg',
    badgeText: String(merged.badgeText || '').trim().slice(0, 60),
  };
}

function sanitizeAdmin(doc) {
  if (!doc) return null;
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  delete obj.passwordHash;
  delete obj.__v;
  obj.id = String(obj._id);
  obj.dashboardConfig = sanitizeDashboardConfig(obj.dashboardConfig);
  return obj;
}

const VALID_SECTION_MEDIA_TYPES = new Set(['image', 'youtube', 'video', 'audio', 'link']);

function sanitizeMediaUrl(raw) {
  const s = String(raw || '').trim();
  if (!s || s.length > 2000) return '';
  if (s.startsWith('/uploads/') || s.startsWith('/images/')) return s;
  try {
    const parsed = new URL(s);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return s;
  } catch {
    return '';
  }
  return '';
}

function sanitizeSectionMediaItem(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const type = VALID_SECTION_MEDIA_TYPES.has(raw.type) ? raw.type : null;
  const url = sanitizeMediaUrl(raw.url);
  if (!type || !url) return null;
  const afterRaw = Number(raw.afterParagraph);
  const afterParagraph = Number.isFinite(afterRaw) ? Math.max(-1, Math.trunc(afterRaw)) : 0;
  return {
    id: String(raw.id || '').trim().slice(0, 64) || randomBytes(6).toString('hex'),
    type,
    url,
    title: stripAsterisks(raw.title || '').slice(0, 200),
    caption: stripAsterisks(raw.caption || '').slice(0, 500),
    afterParagraph,
  };
}

function normalizeArticlePayload(data) {
  const out = { ...data };
  // Never trust raw owner fields passed from client payloads directly here
  delete out._id;
  delete out.__v;
  delete out.createdAt;
  delete out.updatedAt;
  delete out.publishedBy;
  delete out.publishedAt;

  let cats = [];
  if (Array.isArray(out.categories)) {
    cats = out.categories.map((c) => String(c || '').trim()).filter(Boolean);
  }
  if (cats.length === 0 && out.category) {
    cats = [String(out.category).trim()].filter(Boolean);
  }
  if (cats.length === 0) {
    cats = ['ಶಂಕರತತ್ತ್ವ'];
  }
  cats = [...new Set(cats)];
  out.categories = cats;
  out.category = cats[0];
  out.categoryLabel = cats.join(', ');

  if (Array.isArray(out.tags)) {
    out.tags = [...new Set(out.tags.map((t) => stripAsterisks(String(t || ''))).filter(Boolean))];
  } else if (typeof out.tags === 'string') {
    out.tags = [...new Set(out.tags.split(',').map((t) => stripAsterisks(t)).filter(Boolean))];
  }

  // Explicitly remove reading time everywhere
  out.readTime = '';

  if (typeof out.title === 'string') out.title = stripAsterisks(out.title);
  if (typeof out.subtitle === 'string') out.subtitle = stripAsterisks(out.subtitle);
  if (typeof out.summary === 'string') out.summary = stripAsterisks(out.summary);
  if (typeof out.scriptureRef === 'string') out.scriptureRef = stripAsterisks(out.scriptureRef);

  if (typeof out.keyPoints === 'string') {
    out.keyPoints = out.keyPoints.split('\n').map(stripAsterisks).filter(Boolean);
  } else if (Array.isArray(out.keyPoints)) {
    out.keyPoints = out.keyPoints.map(stripAsterisks).filter(Boolean);
  }

  if (Array.isArray(out.sections)) {
    out.sections = out.sections.map((sec) => ({
      ...sec,
      heading: stripAsterisks(sec.heading || ''),
      paragraphs: Array.isArray(sec.paragraphs)
        ? sec.paragraphs.map(stripAsterisks).filter(Boolean)
        : [],
      media: Array.isArray(sec.media)
        ? sec.media.map(sanitizeSectionMediaItem).filter(Boolean)
        : [],
      keyNotes: Array.isArray(sec.keyNotes)
        ? sec.keyNotes.map(stripAsterisks).filter(Boolean)
        : [],
      quote: sec.quote
        ? {
            sanskrit: stripAsterisks(sec.quote.sanskrit || ''),
            kannada: stripAsterisks(sec.quote.kannada || ''),
            translation: stripAsterisks(sec.quote.translation || ''),
          }
        : null,
    }));
  }

  return out;
}

async function ensureCategoriesExist(categoryNames) {
  for (const name of categoryNames) {
    const clean = String(name || '').trim();
    if (!clean) continue;
    const exists = await Category.exists({ name: clean });
    if (!exists) {
      const count = await Category.countDocuments();
      await Category.create({ name: clean, labelEn: clean, order: count + 1 }).catch(() => {});
    }
  }
}

async function ensureTagsExistForOwner(tagNames, ownerId) {
  if (!ownerId || !Array.isArray(tagNames)) return;
  for (const name of tagNames) {
    const clean = stripAsterisks(name);
    if (!clean) continue;
    await Tag.updateOne(
      { ownerId, name: clean },
      { $setOnInsert: { ownerId, name: clean, color: '#c6923b' } },
      { upsert: true }
    ).catch(() => {});
  }
}

const isSuperAdmin = (req) => req.admin?.role === 'super_admin';

app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'aham-brahmasmi-api' }));

// Multi-language Text-to-Speech endpoint (Sarvam AI if key is configured, otherwise free Edge Neural TTS across KN / SA / EN).
app.post('/api/tts', rateLimit({ windowMs: 60 * 1000, limit: 300 }), async (req, res) => {
  try {
    const { text, language = 'auto', speaker = 'anushka' } = req.body || {};
    const clean = String(text || '').trim();
    if (!clean || clean.length > 1500) {
      return res.status(400).json({ message: 'Text is required and must be under 1,500 characters per request.' });
    }
    const resolvedLang = resolveSpeechLanguage(clean, language);
    const cacheKey = `${resolvedLang}|${speaker}|${clean}`;
    if (ttsCache.has(cacheKey)) {
      return res.json({ ...ttsCache.get(cacheKey), cached: true });
    }

    const result = await synthesizeSpeech(clean, language, speaker);
    if (result.audios?.length) {
      if (ttsCache.size >= 500) ttsCache.delete(ttsCache.keys().next().value);
      ttsCache.set(cacheKey, result);
    }
    res.json(result);
  } catch (err) {
    res.status(503).json({ message: err?.message || 'Speech service temporarily unavailable; using browser voice fallback.' });
  }
});

/* -------------------- Auth -------------------- */
app.post('/api/auth/login', async (req, res) => {
  try {
    const email = String(req.body.email || '').toLowerCase().trim();
    const password = String(req.body.password || '');
    const admin = await Admin.findOne({ email });
    if (!admin || !(await bcrypt.compare(password, admin.passwordHash))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    if (!admin.active) {
      return res.status(403).json({ message: 'Account deactivated. Contact Super Admin.' });
    }
    const token = jwt.sign(
      { sub: admin.id, email: admin.email, name: admin.name, role: admin.role },
      process.env.JWT_SECRET,
      { expiresIn: '12h' }
    );
    res.json({ token, admin: sanitizeAdmin(admin) });
  } catch {
    res.status(500).json({ message: 'Login failed' });
  }
});

/* -------------------- Public Categories -------------------- */
app.get('/api/categories', wrap(async (_req, res) => {
  const categories = await Category.find().sort({ order: 1, createdAt: 1 });
  res.json(categories);
}));

/* -------------------- Central Public Website Articles (Combined across all Admins, zero public admin exposure) -------------------- */
app.get('/api/articles', wrap(async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  const category = typeof req.query.category === 'string' ? req.query.category : '';
  const conditions = [{ status: 'published' }];
  if (category && category !== 'all') {
    conditions.push({ $or: [{ category }, { categories: category }] });
  }
  if (q) {
    const rx = { $regex: escapeRegex(q), $options: 'i' };
    conditions.push({
      $or: [
        { title: rx },
        { summary: rx },
        { category: rx },
        { categories: rx },
        { categoryLabel: rx },
        { scriptureRef: rx },
        { keyPoints: rx },
      ],
    });
  }
  const filter = conditions.length === 1 ? conditions[0] : { $and: conditions };
  const articles = await Article.find(filter)
    .select('-ownerId -tags')
    .populate('publishedBy', 'name -_id')
    .sort({ order: 1, createdAt: 1 });
  res.json(articles);
}));

app.get('/api/articles/:id', wrap(async (req, res) => {
  const isObjectId = mongoose.isValidObjectId(req.params.id);
  const article = await Article.findOne({
    $or: [
      { id: req.params.id },
      ...(isObjectId ? [{ _id: req.params.id }] : []),
    ],
    status: 'published',
  })
    .select('-ownerId -tags')
    .populate('publishedBy', 'name -_id');
  if (!article) return res.status(404).json({ message: 'Article not found' });
  res.json(article);
}));

/* -------------------- Public Playlists (Combined across active Admins, published articles only) -------------------- */
app.get('/api/playlists', wrap(async (_req, res) => {
  const activeAdmins = await Admin.find({ active: true }).select('_id');
  const activeIds = activeAdmins.map((a) => a._id);
  const playlists = await Playlist.find({ ownerId: { $in: activeIds } })
    .populate({
      path: 'articleIds',
      match: { status: 'published' },
      select: '-ownerId -tags',
      populate: { path: 'publishedBy', select: 'name -_id' },
    })
    .sort({ updatedAt: -1 });

  const visible = playlists.map((pl) => {
    const articles = (pl.articleIds || []).filter(Boolean);
    return {
      _id: pl._id,
      title: pl.title,
      description: pl.description || '',
      accentColor: pl.accentColor || '',
      articles,
      updatedAt: pl.updatedAt,
    };
  });

  res.json(visible);
}));

/* ==================== Protected Admin / Super Admin Routes ==================== */
app.use('/api/admin', requireAuth);

app.get('/api/admin/me', (req, res) => {
  res.json({ admin: sanitizeAdmin(req.admin) });
});

/* -------------------- Own Profile & Password -------------------- */
app.put('/api/admin/profile', wrap(async (req, res) => {
  const target = await Admin.findById(req.admin._id);
  if (!target) return res.status(404).json({ message: 'Admin not found' });

  const { name, bio, currentPassword, newPassword, dashboardConfig } = req.body || {};

  if (typeof name === 'string' && name.trim()) {
    target.name = name.trim().slice(0, 120);
  }
  if (typeof bio === 'string') {
    target.bio = bio.trim().slice(0, 500);
  }
  if (dashboardConfig && typeof dashboardConfig === 'object') {
    target.dashboardConfig = sanitizeDashboardConfig(dashboardConfig, target.dashboardConfig);
  }

  if (newPassword !== undefined && String(newPassword).trim() !== '') {
    const pw = String(newPassword);
    if (pw.length < 4) {
      return res.status(400).json({ message: 'New password must be at least 4 characters' });
    }
    if (!currentPassword || !(await bcrypt.compare(String(currentPassword), target.passwordHash))) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }
    target.passwordHash = await bcrypt.hash(pw, 12);
  }

  await target.save();
  res.json({ admin: sanitizeAdmin(target) });
}));

/* -------------------- Independent Admin Dashboards (Strict Isolation) -------------------- */
app.get('/api/admin/dashboards/:id', wrap(async (req, res) => {
  const targetId = req.params.id;
  if (!mongoose.isValidObjectId(targetId)) {
    return res.status(400).json({ message: 'Invalid dashboard account ID' });
  }
  if (!isSuperAdmin(req) && String(req.admin._id) !== String(targetId)) {
    return res.status(403).json({ message: 'Access denied: cannot access another Admin dashboard' });
  }
  const account = await Admin.findById(targetId).select('-passwordHash');
  if (!account) return res.status(404).json({ message: 'Dashboard account not found' });

  const [totalArticles, publishedArticles, draftArticles, totalTags, totalPlaylists] = await Promise.all([
    Article.countDocuments({ ownerId: account._id }),
    Article.countDocuments({ ownerId: account._id, status: 'published' }),
    Article.countDocuments({ ownerId: account._id, status: 'draft' }),
    Tag.countDocuments({ ownerId: account._id }),
    Playlist.countDocuments({ ownerId: account._id }),
  ]);

  res.json({
    admin: sanitizeAdmin(account),
    stats: { totalArticles, publishedArticles, draftArticles, totalTags, totalPlaylists },
  });
}));

app.put('/api/admin/dashboards/:id', wrap(async (req, res) => {
  const targetId = req.params.id;
  if (!mongoose.isValidObjectId(targetId)) {
    return res.status(400).json({ message: 'Invalid dashboard account ID' });
  }
  if (!isSuperAdmin(req) && String(req.admin._id) !== String(targetId)) {
    return res.status(403).json({ message: 'Access denied: cannot customize another Admin dashboard' });
  }
  const account = await Admin.findById(targetId);
  if (!account) return res.status(404).json({ message: 'Dashboard account not found' });

  account.dashboardConfig = sanitizeDashboardConfig(
    req.body?.dashboardConfig || req.body,
    account.dashboardConfig
  );
  await account.save();
  res.json({ admin: sanitizeAdmin(account) });
}));

/* -------------------- Super Admin Only: Admin Account Management (1 Super Admin + up to 4 Admins) -------------------- */
app.get('/api/admin/accounts', requireSuperAdmin, wrap(async (_req, res) => {
  const accounts = await Admin.find().select('-passwordHash').sort({ role: -1, createdAt: 1 });
  const [articleCounts, tagCounts, playlistCounts] = await Promise.all([
    Article.aggregate([
      {
        $group: {
          _id: '$ownerId',
          total: { $sum: 1 },
          published: { $sum: { $cond: [{ $eq: ['$status', 'published'] }, 1, 0] } },
          draft: { $sum: { $cond: [{ $eq: ['$status', 'draft'] }, 1, 0] } },
        },
      },
    ]),
    Tag.aggregate([{ $group: { _id: '$ownerId', count: { $sum: 1 } } }]),
    Playlist.aggregate([{ $group: { _id: '$ownerId', count: { $sum: 1 } } }]),
  ]);

  const artMap = new Map(articleCounts.map((r) => [String(r._id), r]));
  const tagMap = new Map(tagCounts.map((r) => [String(r._id), r.count]));
  const plMap = new Map(playlistCounts.map((r) => [String(r._id), r.count]));

  const enriched = accounts.map((acc) => {
    const clean = sanitizeAdmin(acc);
    const ac = artMap.get(clean.id) || { total: 0, published: 0, draft: 0 };
    return {
      ...clean,
      stats: {
        totalArticles: ac.total,
        publishedArticles: ac.published,
        draftArticles: ac.draft,
        tagsCount: tagMap.get(clean.id) || 0,
        playlistsCount: plMap.get(clean.id) || 0,
      },
    };
  });

  const adminCount = enriched.filter((a) => a.role === 'admin').length;
  res.json({ accounts: enriched, adminCount, maxAdmins: MAX_ADMINS });
}));

app.post('/api/admin/accounts', requireSuperAdmin, wrap(async (req, res) => {
  const { name, email, password, bio, role, dashboardConfig } = req.body || {};

  if (role === 'super_admin') {
    return res.status(403).json({ message: 'Only 1 Super Admin account is allowed' });
  }

  const currentAdminCount = await Admin.countDocuments({ role: 'admin' });
  if (currentAdminCount >= MAX_ADMINS) {
    return res.status(400).json({ message: `Maximum of ${MAX_ADMINS} Admin accounts allowed` });
  }

  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').toLowerCase().trim();
  const cleanPassword = String(password || '');

  if (!cleanName || !cleanEmail || !cleanPassword) {
    return res.status(400).json({ message: 'Name, email, and password are required' });
  }
  if (cleanPassword.length < 4) {
    return res.status(400).json({ message: 'Password must be at least 4 characters' });
  }

  if (await Admin.exists({ email: cleanEmail })) {
    return res.status(409).json({ message: 'An Admin account with this email already exists' });
  }

  const preset = ADMIN_THEME_PRESETS[currentAdminCount % ADMIN_THEME_PRESETS.length];
  const mergedTheme = sanitizeDashboardConfig(dashboardConfig, {
    ...preset,
    welcomeTitle: `${cleanName} — Workspace`,
    welcomeSubtitle: 'Manage and publish Shastra research articles',
  });

  const created = await Admin.create({
    name: cleanName,
    email: cleanEmail,
    passwordHash: await bcrypt.hash(cleanPassword, 12),
    role: 'admin',
    active: true,
    bio: String(bio || '').trim(),
    dashboardConfig: mergedTheme,
  });

  res.status(201).json({ admin: sanitizeAdmin(created) });
}));

app.put('/api/admin/accounts/:id', requireSuperAdmin, wrap(async (req, res) => {
  const targetId = req.params.id;
  if (!mongoose.isValidObjectId(targetId)) {
    return res.status(400).json({ message: 'Invalid account ID' });
  }
  const target = await Admin.findById(targetId);
  if (!target) return res.status(404).json({ message: 'Admin account not found' });

  const { name, email, bio, active, dashboardConfig } = req.body || {};

  if (typeof name === 'string' && name.trim()) {
    target.name = name.trim().slice(0, 120);
  }
  if (typeof email === 'string' && email.trim()) {
    const cleanEmail = email.toLowerCase().trim();
    if (cleanEmail !== target.email && (await Admin.exists({ email: cleanEmail, _id: { $ne: target._id } }))) {
      return res.status(409).json({ message: 'Email already used by another account' });
    }
    target.email = cleanEmail;
  }
  if (typeof bio === 'string') {
    target.bio = bio.trim().slice(0, 500);
  }
  if (typeof active === 'boolean') {
    if (target.role === 'super_admin' && !active) {
      return res.status(400).json({ message: 'Cannot deactivate Super Admin account' });
    }
    target.active = active;
  }
  if (dashboardConfig && typeof dashboardConfig === 'object') {
    target.dashboardConfig = sanitizeDashboardConfig(dashboardConfig, target.dashboardConfig);
  }

  await target.save();
  res.json({ admin: sanitizeAdmin(target) });
}));

app.patch('/api/admin/accounts/:id/status', requireSuperAdmin, wrap(async (req, res) => {
  const targetId = req.params.id;
  if (!mongoose.isValidObjectId(targetId)) return res.status(400).json({ message: 'Invalid account ID' });
  const target = await Admin.findById(targetId);
  if (!target) return res.status(404).json({ message: 'Admin account not found' });

  if (target.role === 'super_admin') {
    return res.status(400).json({ message: 'Cannot deactivate Super Admin account' });
  }
  const nextActive = typeof req.body?.active === 'boolean' ? req.body.active : !target.active;
  target.active = nextActive;
  await target.save();
  res.json({ admin: sanitizeAdmin(target) });
}));

app.post('/api/admin/accounts/:id/reset-password', requireSuperAdmin, wrap(async (req, res) => {
  const targetId = req.params.id;
  if (!mongoose.isValidObjectId(targetId)) return res.status(400).json({ message: 'Invalid account ID' });
  const target = await Admin.findById(targetId);
  if (!target) return res.status(404).json({ message: 'Admin account not found' });

  const newPassword = String(req.body?.password || '');
  if (newPassword.length < 4) {
    return res.status(400).json({ message: 'Password must be at least 4 characters' });
  }
  target.passwordHash = await bcrypt.hash(newPassword, 12);
  await target.save();
  res.json({ message: 'Password reset successfully' });
}));

app.delete('/api/admin/accounts/:id', requireSuperAdmin, wrap(async (req, res) => {
  const targetId = req.params.id;
  if (!mongoose.isValidObjectId(targetId)) return res.status(400).json({ message: 'Invalid account ID' });
  const target = await Admin.findById(targetId);
  if (!target) return res.status(404).json({ message: 'Admin account not found' });

  if (target.role === 'super_admin' || String(target._id) === String(req.admin._id)) {
    return res.status(400).json({ message: 'Cannot delete the Super Admin account' });
  }

  // Reassign existing articles safely to Super Admin so central site articles stay intact
  await Article.updateMany({ ownerId: target._id }, { $set: { ownerId: req.admin._id } });
  await Promise.all([
    Tag.deleteMany({ ownerId: target._id }),
    Playlist.deleteMany({ ownerId: target._id }),
    Admin.findByIdAndDelete(target._id),
  ]);

  res.json({ message: 'Admin account deleted and articles reassigned to Super Admin' });
}));

/* -------------------- Categories Management -------------------- */
app.get('/api/admin/categories', wrap(async (_req, res) => {
  const categories = await Category.find().sort({ order: 1, createdAt: 1 });
  res.json(categories);
}));

app.post('/api/admin/categories', wrap(async (req, res) => {
  const name = stripAsterisks(req.body.name || '');
  const labelEn = stripAsterisks(req.body.labelEn || '') || name;
  if (!name) return res.status(400).json({ message: 'Category name is required' });
  const existing = await Category.findOne({ name });
  if (existing) return res.status(200).json(existing);
  const count = await Category.countDocuments();
  const created = await Category.create({ name, labelEn, order: count + 1 });
  res.status(201).json(created);
}));

app.delete('/api/admin/categories/:id', requireSuperAdmin, wrap(async (req, res) => {
  const rawId = req.params.id;
  const deleted = mongoose.isValidObjectId(rawId)
    ? await Category.findByIdAndDelete(rawId)
    : await Category.findOneAndDelete({ name: rawId });
  if (!deleted) return res.status(404).json({ message: 'Category not found' });
  res.json({ message: 'Category deleted' });
}));

/* -------------------- Articles Management (Strict Ownership RBAC) -------------------- */
app.get('/api/admin/articles', wrap(async (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status : '';
  const tag = typeof req.query.tag === 'string' ? req.query.tag : '';
  const category = typeof req.query.category === 'string' ? req.query.category : '';
  const qOwnerId = typeof req.query.ownerId === 'string' ? req.query.ownerId : '';

  const filter = {};
  if (status) filter.status = status;
  if (tag) filter.tags = tag;
  if (category && category !== 'all') {
    filter.$or = [{ category }, { categories: category }];
  }

  if (isSuperAdmin(req)) {
    if (qOwnerId === 'mine') {
      filter.ownerId = req.admin._id;
    } else if (qOwnerId && mongoose.isValidObjectId(qOwnerId)) {
      filter.ownerId = new mongoose.Types.ObjectId(qOwnerId);
    }
  } else {
    // Regular Admin can NEVER inspect or list another Admin's articles
    filter.ownerId = req.admin._id;
  }

  const articles = await Article.find(filter)
    .populate('ownerId', 'name email role dashboardConfig.accentColor dashboardConfig.badgeText dashboardConfig.avatarUrl')
    .populate('publishedBy', 'name -_id')
    .sort({ order: 1, createdAt: 1 });

  res.json(articles);
}));

app.get('/api/admin/articles/:id', wrap(async (req, res) => {
  const isObjectId = mongoose.isValidObjectId(req.params.id);
  const article = await Article.findOne({
    $or: [
      { id: req.params.id },
      ...(isObjectId ? [{ _id: req.params.id }] : []),
    ],
  })
    .populate('ownerId', 'name email role dashboardConfig.accentColor dashboardConfig.badgeText')
    .populate('publishedBy', 'name -_id');
  if (!article) return res.status(404).json({ message: 'Article not found' });

  const ownerDocId = article.ownerId?._id || article.ownerId;
  if (!isSuperAdmin(req) && String(ownerDocId) !== String(req.admin._id)) {
    return res.status(403).json({ message: 'Access denied: you do not own this article' });
  }
  res.json(article);
}));

app.post('/api/admin/articles', async (req, res) => {
  try {
    const rawBody = { ...(req.body || {}) };
    let targetOwner = req.admin._id;

    // Super Admin can optionally create an article under a specific Admin account's dashboard
    if (isSuperAdmin(req) && typeof rawBody.ownerId === 'string' && mongoose.isValidObjectId(rawBody.ownerId)) {
      const ownerExists = await Admin.exists({ _id: rawBody.ownerId });
      if (!ownerExists) return res.status(400).json({ message: 'Invalid owner Admin account' });
      targetOwner = rawBody.ownerId;
    }
    const hasExplicitSlug = Boolean(rawBody.id && String(rawBody.id).trim());
    delete rawBody.ownerId;

    const data = normalizeArticlePayload(rawBody);
    data.ownerId = targetOwner;
    data.status = data.status || 'published';
    if (data.status === 'unpublished' && !isSuperAdmin(req)) {
      return res.status(403).json({ message: 'Only Super Admin can set an article as unpublished' });
    }
    if (data.status === 'published') {
      data.publishedBy = req.admin._id;
      data.publishedAt = new Date();
    }

    if (!data.id?.trim()) {
      data.id = slugify(data.title || randomBytes(4).toString('hex'));
    } else {
      data.id = slugify(data.id);
    }
    if (!hasExplicitSlug && (await Article.exists({ id: data.id }))) {
      data.id = `${data.id}-${randomBytes(2).toString('hex')}`;
    }
    if (!data.title) return res.status(400).json({ message: 'Title is required' });

    await ensureCategoriesExist(data.categories);
    if (data.tags?.length) {
      await ensureTagsExistForOwner(data.tags, data.ownerId);
    }

    const article = await Article.create(data);
    await article.populate('ownerId', 'name email role dashboardConfig.accentColor dashboardConfig.badgeText');
    await article.populate('publishedBy', 'name -_id');
    res.status(201).json(article);
  } catch (error) {
    res.status(400).json({ message: error.code === 11000 ? 'Article ID already exists' : (error.message || 'Could not create article') });
  }
});

app.put('/api/admin/articles/:id', async (req, res) => {
  try {
    const isObjectId = mongoose.isValidObjectId(req.params.id);
    const existing = await Article.findOne({
      $or: [{ id: req.params.id }, ...(isObjectId ? [{ _id: req.params.id }] : [])],
    });
    if (!existing) return res.status(404).json({ message: 'Article not found' });

    if (!isSuperAdmin(req) && String(existing.ownerId) !== String(req.admin._id)) {
      return res.status(403).json({ message: 'Access denied: you cannot edit another Admin article' });
    }

    const {
      _id, __v, createdAt, updatedAt, ownerId: requestedOwnerId,
      publishedBy: _requestedPublisher, publishedAt: _requestedPublishedAt,
      ...rest
    } = req.body || {};

    if (!isSuperAdmin(req)) {
      const requestedStatus = rest.status;
      const changesLockedStatus = existing.status !== 'draft' &&
        requestedStatus !== undefined && requestedStatus !== existing.status;
      const attemptsToUnpublish = requestedStatus === 'unpublished' && existing.status !== 'unpublished';
      if (changesLockedStatus || attemptsToUnpublish) {
        return res.status(403).json({ message: 'Only Super Admin can unpublish or republish this article' });
      }
    }

    const isPublishing = rest.status === 'published' && existing.status !== 'published';
    if (
      isSuperAdmin(req) &&
      existing.status !== 'draft' &&
      rest.status === 'draft'
    ) {
      return res.status(400).json({ message: 'Use the unpublished status to withdraw a published article' });
    }

    if (typeof rest.id === 'string' && !rest.id.trim()) {
      rest.id = existing.id;
    } else if (typeof rest.id === 'string' && rest.id.trim() !== existing.id) {
      rest.id = slugify(rest.id);
    }

    const shouldNormalizeFull =
      rest.categories !== undefined ||
      rest.category !== undefined ||
      rest.title !== undefined ||
      rest.sections !== undefined ||
      rest.tags !== undefined;

    const data = shouldNormalizeFull
      ? normalizeArticlePayload({
          category: existing.category,
          categories: existing.categories,
          tags: existing.tags,
          ...rest,
        })
      : rest;

    if (isPublishing) {
      data.publishedBy = req.admin._id;
      data.publishedAt = new Date();
    }

    // Only Super Admin can transfer article ownership
    if (isSuperAdmin(req) && requestedOwnerId && mongoose.isValidObjectId(requestedOwnerId)) {
      if (await Admin.exists({ _id: requestedOwnerId })) {
        data.ownerId = requestedOwnerId;
      }
    }

    if (data.categories) {
      await ensureCategoriesExist(data.categories);
    }
    if (data.tags?.length) {
      await ensureTagsExistForOwner(data.tags, data.ownerId || existing.ownerId);
    }

    const article = await Article.findByIdAndUpdate(existing._id, data, { new: true, runValidators: true })
      .populate('ownerId', 'name email role dashboardConfig.accentColor dashboardConfig.badgeText')
      .populate('publishedBy', 'name -_id');
    res.json(article);
  } catch (error) {
    res.status(400).json({ message: error.code === 11000 ? 'Article ID already exists' : (error.message || 'Could not update article') });
  }
});

async function deleteArticlesByIds(rawIds, adminUser) {
  const cleanIds = [...new Set((Array.isArray(rawIds) ? rawIds : []).map((x) => String(x || '').trim()).filter(Boolean))];
  if (cleanIds.length === 0) {
    const err = new Error('Select at least one article to delete');
    err.status = 400;
    throw err;
  }

  const objectIds = cleanIds.filter((id) => mongoose.isValidObjectId(id));
  const found = await Article.find({
    $or: [
      { id: { $in: cleanIds } },
      ...(objectIds.length ? [{ _id: { $in: objectIds } }] : []),
    ],
  }).select('_id id ownerId');

  if (found.length === 0) {
    const err = new Error(cleanIds.length === 1 ? 'Article not found' : 'No matching articles found');
    err.status = 404;
    throw err;
  }

  if (adminUser?.role !== 'super_admin') {
    const unauthorized = found.some((art) => String(art.ownerId) !== String(adminUser?._id));
    if (unauthorized) {
      const err = new Error('Access denied: you cannot delete another Admin article');
      err.status = 403;
      throw err;
    }
  }

  const mongoIds = found.map((a) => a._id);
  await Playlist.updateMany(
    { articleIds: { $in: mongoIds } },
    { $pull: { articleIds: { $in: mongoIds } } }
  );
  const result = await Article.deleteMany({ _id: { $in: mongoIds } });
  return {
    deletedCount: result.deletedCount || found.length,
    deletedIds: found.map((a) => a.id),
  };
}

app.post('/api/admin/articles/bulk-delete', wrap(async (req, res) => {
  const { deletedCount, deletedIds } = await deleteArticlesByIds(req.body?.ids, req.admin);
  res.json({
    message: `${deletedCount} article${deletedCount === 1 ? '' : 's'} deleted`,
    deletedCount,
    deletedIds,
  });
}));

app.delete('/api/admin/articles/:id', wrap(async (req, res) => {
  const { deletedCount, deletedIds } = await deleteArticlesByIds([req.params.id], req.admin);
  res.json({ message: 'Article deleted', deletedCount, deletedIds });
}));

/* -------------------- Personal Tags (Owned per Admin) -------------------- */
app.get('/api/admin/tags', wrap(async (req, res) => {
  const qOwnerId = typeof req.query.ownerId === 'string' ? req.query.ownerId : '';
  const filter = {};
  if (isSuperAdmin(req)) {
    if (qOwnerId === 'mine') filter.ownerId = req.admin._id;
    else if (qOwnerId && mongoose.isValidObjectId(qOwnerId)) filter.ownerId = qOwnerId;
  } else {
    filter.ownerId = req.admin._id;
  }
  const tags = await Tag.find(filter).sort({ name: 1 });
  res.json(tags);
}));

app.post('/api/admin/tags', wrap(async (req, res) => {
  const name = stripAsterisks(req.body?.name || '');
  const color = sanitizeHexColor(req.body?.color, '#c6923b');
  if (!name) return res.status(400).json({ message: 'Tag name is required' });

  let ownerId = req.admin._id;
  if (isSuperAdmin(req) && req.body?.ownerId && mongoose.isValidObjectId(req.body.ownerId)) {
    if (await Admin.exists({ _id: req.body.ownerId })) ownerId = req.body.ownerId;
  }

  const existing = await Tag.findOne({ ownerId, name });
  if (existing) {
    if (req.body?.color) {
      existing.color = color;
      await existing.save();
    }
    return res.status(200).json(existing);
  }
  const created = await Tag.create({ name, color, ownerId });
  res.status(201).json(created);
}));

app.put('/api/admin/tags/:id', wrap(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid tag ID' });
  const tag = await Tag.findById(req.params.id);
  if (!tag) return res.status(404).json({ message: 'Tag not found' });

  if (!isSuperAdmin(req) && String(tag.ownerId) !== String(req.admin._id)) {
    return res.status(403).json({ message: 'Access denied: cannot modify another Admin tag' });
  }

  const oldName = tag.name;
  const nextName = req.body?.name ? stripAsterisks(req.body.name) : tag.name;
  const nextColor = req.body?.color ? sanitizeHexColor(req.body.color, tag.color) : tag.color;

  if (!nextName) return res.status(400).json({ message: 'Tag name cannot be empty' });

  if (nextName !== oldName) {
    if (await Tag.exists({ ownerId: tag.ownerId, name: nextName, _id: { $ne: tag._id } })) {
      return res.status(409).json({ message: 'You already have a tag with this name' });
    }
    await Article.updateMany(
      { ownerId: tag.ownerId, tags: oldName },
      { $set: { 'tags.$': nextName } }
    );
  }

  tag.name = nextName;
  tag.color = nextColor;
  await tag.save();
  res.json(tag);
}));

app.delete('/api/admin/tags/:id', wrap(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid tag ID' });
  const tag = await Tag.findById(req.params.id);
  if (!tag) return res.status(404).json({ message: 'Tag not found' });

  if (!isSuperAdmin(req) && String(tag.ownerId) !== String(req.admin._id)) {
    return res.status(403).json({ message: 'Access denied: cannot delete another Admin tag' });
  }

  await Article.updateMany({ ownerId: tag.ownerId }, { $pull: { tags: tag.name } });
  await Tag.findByIdAndDelete(tag._id);
  res.json({ message: 'Tag deleted' });
}));

/* -------------------- Personal Playlists / Collections (Owned per Admin) -------------------- */
app.get('/api/admin/playlists', wrap(async (req, res) => {
  const qOwnerId = typeof req.query.ownerId === 'string' ? req.query.ownerId : '';
  const filter = {};
  if (isSuperAdmin(req)) {
    if (qOwnerId === 'mine') filter.ownerId = req.admin._id;
    else if (qOwnerId && mongoose.isValidObjectId(qOwnerId)) filter.ownerId = qOwnerId;
  } else {
    filter.ownerId = req.admin._id;
  }

  const playlists = await Playlist.find(filter)
    .populate('ownerId', 'name email role dashboardConfig.accentColor')
    .populate('articleIds', 'id title subtitle category categories status image ownerId')
    .sort({ updatedAt: -1 });
  res.json(playlists);
}));

async function filterOwnedArticleIds(rawIds, ownerId, allowAnyForSuper) {
  const validIds = [...new Set((Array.isArray(rawIds) ? rawIds : []).filter((id) => mongoose.isValidObjectId(id)).map(String))];
  if (!validIds.length) return [];
  const query = allowAnyForSuper
    ? { _id: { $in: validIds } }
    : { _id: { $in: validIds }, $or: [{ ownerId }, { status: 'published' }] };
  const allowed = await Article.find(query).select('_id');
  if (!allowAnyForSuper && allowed.length !== validIds.length) {
    const err = new Error('Access denied: playlists may only include your own articles or published articles');
    err.status = 403;
    throw err;
  }
  const allowedSet = new Set(allowed.map((a) => String(a._id)));
  return validIds.filter((id) => allowedSet.has(id));
}

app.post('/api/admin/playlists', wrap(async (req, res) => {
  const title = stripAsterisks(req.body?.title || '');
  if (!title) return res.status(400).json({ message: 'Playlist title is required' });

  let ownerId = req.admin._id;
  if (isSuperAdmin(req) && req.body?.ownerId && mongoose.isValidObjectId(req.body.ownerId)) {
    if (await Admin.exists({ _id: req.body.ownerId })) ownerId = req.body.ownerId;
  }

  const articleIds = await filterOwnedArticleIds(req.body?.articleIds, ownerId, isSuperAdmin(req));
  const created = await Playlist.create({
    title,
    description: stripAsterisks(req.body?.description || ''),
    ownerId,
    articleIds,
    accentColor: req.body?.accentColor ? sanitizeHexColor(req.body.accentColor, '') : '',
  });
  await created.populate('articleIds', 'id title subtitle category categories status image ownerId');
  res.status(201).json(created);
}));

app.put('/api/admin/playlists/:id', wrap(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid playlist ID' });
  const playlist = await Playlist.findById(req.params.id);
  if (!playlist) return res.status(404).json({ message: 'Playlist not found' });

  if (!isSuperAdmin(req) && String(playlist.ownerId) !== String(req.admin._id)) {
    return res.status(403).json({ message: 'Access denied: cannot modify another Admin playlist' });
  }

  if (typeof req.body?.title === 'string' && req.body.title.trim()) {
    playlist.title = stripAsterisks(req.body.title);
  }
  if (typeof req.body?.description === 'string') {
    playlist.description = stripAsterisks(req.body.description);
  }
  if (req.body?.accentColor !== undefined) {
    playlist.accentColor = req.body.accentColor ? sanitizeHexColor(req.body.accentColor, '') : '';
  }
  if (Array.isArray(req.body?.articleIds)) {
    playlist.articleIds = await filterOwnedArticleIds(req.body.articleIds, playlist.ownerId, isSuperAdmin(req));
  }

  await playlist.save();
  await playlist.populate('articleIds', 'id title subtitle category categories status image ownerId');
  res.json(playlist);
}));

app.delete('/api/admin/playlists/:id', wrap(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid playlist ID' });
  const playlist = await Playlist.findById(req.params.id);
  if (!playlist) return res.status(404).json({ message: 'Playlist not found' });

  if (!isSuperAdmin(req) && String(playlist.ownerId) !== String(req.admin._id)) {
    return res.status(403).json({ message: 'Access denied: cannot delete another Admin playlist' });
  }

  await Playlist.findByIdAndDelete(playlist._id);
  res.json({ message: 'Playlist deleted' });
}));

/* -------------------- Smart Fetch & Media Uploads -------------------- */
app.post('/api/admin/fetch-url', async (req, res) => {
  try {
    const { url } = req.body || {};
    if (!url) return res.status(400).json({ message: 'URL is required' });
    const data = await fetchArticleFromUrl(url);
    res.json(data);
  } catch (error) {
    res.status(422).json({ message: error.message || 'Could not fetch content from URL' });
  }
});

app.post(
  '/api/admin/parse-pdf',
  express.raw({ type: ['application/pdf', 'application/octet-stream'], limit: '10mb' }),
  async (req, res) => {
    try {
      let buffer;
      if (Buffer.isBuffer(req.body) && req.body.length > 0) {
        buffer = req.body;
      } else {
        const { pdfData } = req.body || {};
        if (!pdfData) return res.status(400).json({ message: 'PDF file or pdfData is required' });
        const rawBase64 = pdfData.includes('base64,') ? pdfData.split('base64,')[1] : pdfData;
        buffer = Buffer.from(rawBase64, 'base64');
      }
      const data = await parseArticleFromPdf(buffer);
      res.json(data);
    } catch (error) {
      res.status(422).json({ message: error.message || 'Could not extract text from PDF' });
    }
  }
);

app.post('/api/admin/upload-image', async (req, res) => {
  try {
    const { image, filename } = req.body || {};
    if (!image) return res.status(400).json({ message: 'Image base64 data is required' });
    const imageUrl = await saveUploadedImage(image, filename);
    res.json({ url: imageUrl });
  } catch (error) {
    res.status(400).json({ message: error.message || 'Could not save uploaded image' });
  }
});

app.post(
  '/api/admin/upload-media',
  express.raw({ type: ['image/*', 'audio/*', 'video/*', 'application/octet-stream'], limit: '100mb' }),
  async (req, res) => {
    try {
      if (Buffer.isBuffer(req.body) && req.body.length > 0) {
        const rawHeaderName = req.headers['x-filename'];
        let filename = 'media.bin';
        if (typeof rawHeaderName === 'string' && rawHeaderName.trim()) {
          try {
            filename = decodeURIComponent(rawHeaderName);
          } catch {
            filename = rawHeaderName;
          }
        }
        const saved = await saveUploadedMediaBuffer(req.body, {
          filename,
          mimeType: String(req.headers['content-type'] || ''),
        });
        return res.json(saved);
      }

      const { data, filename } = req.body || {};
      if (!data) return res.status(400).json({ message: 'Media file or base64 data is required' });
      const saved = await saveUploadedMedia(data, filename);
      return res.json(saved);
    } catch (error) {
      return res.status(400).json({ message: error.message || 'Could not save uploaded media' });
    }
  }
);

/* -------------------- Dashboard Stats -------------------- */
app.get('/api/admin/stats', wrap(async (req, res) => {
  const qOwnerId = typeof req.query.ownerId === 'string' ? req.query.ownerId : '';
  const scopedOwner =
    isSuperAdmin(req) && qOwnerId && mongoose.isValidObjectId(qOwnerId)
      ? new mongoose.Types.ObjectId(qOwnerId)
      : req.admin._id;

  const [myTotal, myPublished, myDrafts, myTags, myPlaylists, totalCategories] = await Promise.all([
    Article.countDocuments({ ownerId: scopedOwner }),
    Article.countDocuments({ ownerId: scopedOwner, status: 'published' }),
    Article.countDocuments({ ownerId: scopedOwner, status: 'draft' }),
    Tag.countDocuments({ ownerId: scopedOwner }),
    Playlist.countDocuments({ ownerId: scopedOwner }),
    Category.countDocuments(),
  ]);

  if (!isSuperAdmin(req)) {
    return res.json({
      role: 'admin',
      totalArticles: myTotal,
      publishedArticles: myPublished,
      draftArticles: myDrafts,
      totalTags: myTags,
      totalPlaylists: myPlaylists,
      totalCategories,
    });
  }

  const [allArticles, allPublished, allDrafts, totalAdmins, activeAdmins, allTags, allPlaylists] = await Promise.all([
    Article.countDocuments(),
    Article.countDocuments({ status: 'published' }),
    Article.countDocuments({ status: 'draft' }),
    Admin.countDocuments({ role: 'admin' }),
    Admin.countDocuments({ role: 'admin', active: true }),
    Tag.countDocuments(),
    Playlist.countDocuments(),
  ]);

  res.json({
    role: 'super_admin',
    totalArticles: allArticles,
    publishedArticles: allPublished,
    draftArticles: allDrafts,
    totalCategories,
    totalAdmins,
    activeAdmins,
    maxAdmins: MAX_ADMINS,
    totalTags: allTags,
    totalPlaylists: allPlaylists,
    scopedStats: {
      totalArticles: myTotal,
      publishedArticles: myPublished,
      draftArticles: myDrafts,
      totalTags: myTags,
      totalPlaylists: myPlaylists,
    },
  });
}));

// Missing API endpoint fallback (JSON 404)
app.all('/api/*', (_req, res) => {
  res.status(404).json({ message: 'API route not found' });
});

const distDir = path.resolve(__dirname, '../dist');
if (!process.env.VERCEL && fs.existsSync(path.join(distDir, 'index.html'))) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.json({ status: 'ok', service: 'aham-brahmasmi-api', health: '/api/health' });
  });
}

// Central error handler
app.use((err, _req, res, _next) => {
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON' });
  console.error(err);
  res.status(err?.status || 500).json({ message: err?.message || 'Server error' });
});

async function ensureSuperAdminAndMigrate() {
  // 1. Ensure a single Super Admin exists cleanly
  let superAdmin = await Admin.findOne({ role: 'super_admin' });
  if (!superAdmin) {
    const preferredEmail = (process.env.SUPER_ADMIN_EMAIL || process.env.ADMIN1_EMAIL || '').toLowerCase().trim();
    if (preferredEmail) {
      superAdmin = await Admin.findOne({ email: preferredEmail });
    }
    if (!superAdmin) {
      superAdmin = await Admin.findOne().sort({ createdAt: 1 });
    }

    if (superAdmin) {
      superAdmin.role = 'super_admin';
      superAdmin.active = true;
      superAdmin.dashboardConfig = sanitizeDashboardConfig(superAdmin.dashboardConfig, {
        accentColor: '#c6923b',
        surfaceTint: '#faf7f2',
        headerStyle: 'classic',
        badgeText: 'Super Admin',
        welcomeTitle: `${superAdmin.name} — Super Admin`,
        welcomeSubtitle: 'Full system control across all Admins, Articles, and Website settings',
      });
      await superAdmin.save();
      console.log(`Migrated primary account to Super Admin: ${superAdmin.email}`);
    } else {
      const password = process.env.SUPER_ADMIN_PASSWORD || process.env.ADMIN1_PASSWORD;
      if (!preferredEmail || !password) {
        throw new Error('Initial Super Admin credentials must be configured via server environment variables');
      }
      const email = preferredEmail;
      const name = process.env.SUPER_ADMIN_NAME || process.env.ADMIN1_NAME || 'Super Admin';
      superAdmin = await Admin.create({
        name,
        email,
        passwordHash: await bcrypt.hash(password, 12),
        role: 'super_admin',
        active: true,
        dashboardConfig: {
          accentColor: '#c6923b',
          surfaceTint: '#faf7f2',
          headerStyle: 'classic',
          badgeText: 'Super Admin',
          welcomeTitle: `${name} — Super Admin`,
          welcomeSubtitle: 'Full system control across all Admins, Articles, and Website settings',
          avatarUrl: '/images/shankaracharya.jpg',
        },
      });
      console.log(`Created initial Super Admin account: ${email}`);
    }
  }

  // Ensure any existing admin accounts without custom dashboardConfig get distinct default themes
  const regularAdmins = await Admin.find({ role: 'admin' }).sort({ createdAt: 1 });
  for (let i = 0; i < regularAdmins.length; i++) {
    const adm = regularAdmins[i];
    if (!adm.dashboardConfig || !adm.dashboardConfig.badgeText) {
      const preset = ADMIN_THEME_PRESETS[i % ADMIN_THEME_PRESETS.length];
      adm.dashboardConfig = sanitizeDashboardConfig(adm.dashboardConfig, {
        ...preset,
        welcomeTitle: adm.dashboardConfig?.welcomeTitle || `${adm.name} — Workspace`,
        welcomeSubtitle: adm.dashboardConfig?.welcomeSubtitle || 'Independent publishing workspace',
      });
      await adm.save();
    }
  }

  return superAdmin;
}

async function seedAndMigrate(superAdmin) {
  for (const cat of DEFAULT_CATEGORIES) {
    await Category.updateOne({ name: cat.name }, { $setOnInsert: cat }, { upsert: true });
  }

  const articleCount = await Article.countDocuments();
  if (articleCount === 0) {
    try {
      const initialPath = path.resolve(__dirname, 'data', 'initialArticles.json');
      if (fs.existsSync(initialPath)) {
        const raw = fs.readFileSync(initialPath, 'utf8');
        const initialArticles = JSON.parse(raw).map((a) => ({
          ...normalizeArticlePayload(a),
          ownerId: superAdmin._id,
          publishedBy: superAdmin._id,
          publishedAt: new Date(),
        }));
        await Article.insertMany(initialArticles);
        console.log(`Seeded ${initialArticles.length} initial critical review articles owned by Super Admin.`);
      }
    } catch (e) {
      console.error('Error seeding initial articles:', e.message);
    }
  } else {
    // Assign ownerId to any legacy unowned articles + normalize legacy fields
    const existing = await Article.find();
    let migrated = 0;
    for (const doc of existing) {
      const rawObj = doc.toObject();
      const missingOwner = !rawObj.ownerId;
      const missingPublicationMetadata = rawObj.status === 'published' && (!rawObj.publishedBy || !rawObj.publishedAt);
      const rawJson = JSON.stringify({
        title: rawObj.title,
        subtitle: rawObj.subtitle,
        summary: rawObj.summary,
        sections: rawObj.sections,
        keyPoints: rawObj.keyPoints,
        categories: rawObj.categories,
        readTime: rawObj.readTime,
      });
      const cleaned = normalizeArticlePayload(rawObj);
      const cleanJson = JSON.stringify({
        title: cleaned.title,
        subtitle: cleaned.subtitle,
        summary: cleaned.summary,
        sections: cleaned.sections,
        keyPoints: cleaned.keyPoints,
        categories: cleaned.categories,
        readTime: cleaned.readTime,
      });
      if (rawJson !== cleanJson || missingOwner || missingPublicationMetadata) {
        await Article.updateOne(
          { _id: doc._id },
          {
            $set: {
              title: cleaned.title,
              subtitle: cleaned.subtitle,
              summary: cleaned.summary,
              scriptureRef: cleaned.scriptureRef,
              keyPoints: cleaned.keyPoints,
              sections: cleaned.sections,
              category: cleaned.category,
              categories: cleaned.categories,
              categoryLabel: cleaned.categoryLabel,
              readTime: '',
              ...(missingOwner ? { ownerId: superAdmin._id } : {}),
              ...(rawObj.status === 'published' && !rawObj.publishedBy
                ? { publishedBy: rawObj.ownerId || superAdmin._id }
                : {}),
              ...(rawObj.status === 'published' && !rawObj.publishedAt
                ? { publishedAt: rawObj.createdAt || rawObj.updatedAt || new Date() }
                : {}),
            },
          }
        );
        await ensureCategoriesExist(cleaned.categories);
        migrated++;
      }
    }
    console.log(`MongoDB has ${articleCount} critical review articles${migrated ? ` (migrated ${migrated})` : ''}.`);
  }
}

let readyPromise = null;

export async function ensureReady() {
  if (mongoose.connection.readyState === 1 && readyPromise) {
    return readyPromise;
  }
  if (!readyPromise) {
    readyPromise = (async () => {
      if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is missing in environment');
      if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
        throw new Error('Set JWT_SECRET to a random string of at least 32 characters');
      }
      if (mongoose.connection.readyState !== 1) {
        await mongoose.connect(process.env.MONGODB_URI);
      }
      const superAdmin = await ensureSuperAdminAndMigrate();
      await seedAndMigrate(superAdmin);
    })().catch((err) => {
      readyPromise = null;
      throw err;
    });
  }
  return readyPromise;
}

async function start() {
  await ensureReady();
  app.listen(PORT, () => console.log(`Aham Brahmasmi API listening on port ${PORT}`));
}

const isDirectRun =
  !process.env.VERCEL &&
  typeof process.argv[1] === 'string' &&
  (process.platform === 'win32'
    ? path.resolve(process.argv[1]).toLowerCase() === __filename.toLowerCase()
    : path.resolve(process.argv[1]) === __filename);

if (isDirectRun) {
  start().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}

export default app;
