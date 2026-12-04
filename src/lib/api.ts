import type { ArticleItem, ArticleCategory, ArticleOwnerRef } from '../data/articles';
import type { ArticleSectionDetail, SectionMediaItem, SectionMediaType } from '../data/articleDetails';

export type BlogLanguage = 'kn' | 'sa' | 'en';
export type VoiceMode = 'auto' | BlogLanguage;
export type AdminRole = 'super_admin' | 'admin';
export type DashboardHeaderStyle = 'classic' | 'gradient' | 'bordered' | 'minimal';

export type { ArticleItem, ArticleCategory, ArticleSectionDetail, ArticleOwnerRef, SectionMediaItem, SectionMediaType };

export interface DashboardConfig {
  accentColor: string;
  surfaceTint: string;
  headerStyle: DashboardHeaderStyle;
  welcomeTitle: string;
  welcomeSubtitle: string;
  avatarUrl: string;
  badgeText: string;
}

export interface AdminAccountStats {
  totalArticles: number;
  publishedArticles: number;
  draftArticles: number;
  tagsCount: number;
  playlistsCount: number;
}

export interface AdminAccount {
  _id: string;
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  active: boolean;
  bio?: string;
  dashboardConfig: DashboardConfig;
  stats?: AdminAccountStats;
  createdAt?: string;
  updatedAt?: string;
}

export type ArticleInput = Partial<Omit<ArticleItem, '_id' | 'createdAt' | 'updatedAt' | 'ownerId'>> & {
  ownerId?: string;
};

export interface CategoryItem {
  _id: string;
  name: string;
  labelEn?: string;
  order?: number;
}

export interface TagItem {
  _id: string;
  name: string;
  color: string;
  ownerId: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PlaylistArticleRef {
  _id: string;
  id: string;
  title: string;
  subtitle?: string;
  category: string;
  categories?: string[];
  status?: 'published' | 'draft' | 'unpublished';
  image: string;
  ownerId?: string;
}

export interface PlaylistItem {
  _id: string;
  title: string;
  description: string;
  ownerId: string | { _id: string; name: string; email: string; role: AdminRole; dashboardConfig?: Partial<DashboardConfig> };
  articleIds: PlaylistArticleRef[];
  accentColor?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PublicPlaylistItem {
  _id: string;
  title: string;
  description: string;
  accentColor?: string;
  articles: ArticleItem[];
  updatedAt?: string;
}

export interface Stats {
  role: AdminRole;
  totalArticles: number;
  publishedArticles: number;
  draftArticles: number;
  totalCategories: number;
  totalTags?: number;
  totalPlaylists?: number;
  totalAdmins?: number;
  activeAdmins?: number;
  maxAdmins?: number;
  scopedStats?: {
    totalArticles: number;
    publishedArticles: number;
    draftArticles: number;
    totalTags: number;
    totalPlaylists: number;
  };
}

const TOKEN_KEY = 'sn_admin_token';
export const getToken = (): string | null => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } };
export const setToken = (t: string | null) => {
  try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch { /* storage unavailable */ }
};

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

async function handleResponse<T>(res: Response, auth?: boolean): Promise<T> {
  const rawText = await res.text().catch(() => '');
  let data: { message?: string } = {};
  if (rawText) {
    try {
      data = JSON.parse(rawText);
    } catch {
      data = {};
    }
  }
  if (!res.ok) {
    if (res.status === 401 && auth) {
      setToken(null);
      window.dispatchEvent(new Event('sn-auth-expired'));
    }
    const fallback =
      res.status === 413
        ? 'File is too large for cloud upload (maximum 4.5 MB).'
        : rawText && rawText.length <= 200
          ? rawText
          : `Request failed (${res.status})`;
    throw new ApiError(data.message || fallback, res.status);
  }
  return data as T;
}

async function request<T>(path: string, opts: { method?: string; body?: unknown; auth?: boolean } = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if (opts.auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  let res: Response;
  try {
    res = await fetch(path, {
      method: opts.method || 'GET',
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch {
    throw new ApiError('ಸರ್ವರ್ ಸಂಪರ್ಕ ಸಾಧ್ಯವಾಗಲಿಲ್ಲ (Server unreachable)', 0);
  }
  return handleResponse<T>(res, opts.auth);
}

async function uploadBinaryMedia(file: File): Promise<{ url: string; mediaType: string; mimeType: string; size: number }> {
  const headers: Record<string, string> = {
    'Content-Type': file.type || 'application/octet-stream',
    'X-Filename': encodeURIComponent(file.name),
  };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch('/api/admin/upload-media', { method: 'POST', headers, body: file });
  } catch {
    throw new ApiError('ಸರ್ವರ್ ಸಂಪರ್ಕ ಸಾಧ್ಯವಾಗಲಿಲ್ಲ (Server unreachable)', 0);
  }
  return handleResponse(res, true);
}

export const api = {
  tts: (text: string, language: VoiceMode, speaker?: string) =>
    request<{ audios: string[]; provider?: string; voice?: string; language?: string }>('/api/tts', {
      method: 'POST',
      body: { text, language, speaker },
    }),

  // Public Categories, Articles & Playlists (Central Website)
  listCategories: () => request<CategoryItem[]>('/api/categories'),
  listArticles: (params: { q?: string; category?: string } = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]).toString();
    return request<ArticleItem[]>(`/api/articles${qs ? `?${qs}` : ''}`);
  },
  getArticle: (id: string) => request<ArticleItem>(`/api/articles/${encodeURIComponent(id)}`),
  listPlaylists: () => request<PublicPlaylistItem[]>('/api/playlists'),

  // Admin Auth & Profile
  login: (email: string, password: string) =>
    request<{ token: string; admin: AdminAccount }>('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    }),
  me: () => request<{ admin: AdminAccount }>('/api/admin/me', { auth: true }),
  updateProfile: (body: {
    name?: string;
    bio?: string;
    currentPassword?: string;
    newPassword?: string;
    dashboardConfig?: Partial<DashboardConfig>;
  }) => request<{ admin: AdminAccount }>('/api/admin/profile', { method: 'PUT', body, auth: true }),

  // Independent Dashboards (Role + Owner Enforced)
  getDashboard: (id: string) =>
    request<{ admin: AdminAccount; stats: AdminAccountStats }>(`/api/admin/dashboards/${encodeURIComponent(id)}`, { auth: true }),
  updateDashboard: (id: string, dashboardConfig: Partial<DashboardConfig>) =>
    request<{ admin: AdminAccount }>(`/api/admin/dashboards/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: { dashboardConfig },
      auth: true,
    }),

  // Super Admin Account Management (1 Super Admin + max 4 Admins)
  listAdminAccounts: () =>
    request<{ accounts: AdminAccount[]; adminCount: number; maxAdmins: number }>('/api/admin/accounts', { auth: true }),
  createAdminAccount: (body: {
    name: string;
    email: string;
    password: string;
    bio?: string;
    dashboardConfig?: Partial<DashboardConfig>;
  }) => request<{ admin: AdminAccount }>('/api/admin/accounts', { method: 'POST', body, auth: true }),
  updateAdminAccount: (id: string, body: {
    name?: string;
    email?: string;
    bio?: string;
    active?: boolean;
    dashboardConfig?: Partial<DashboardConfig>;
  }) => request<{ admin: AdminAccount }>(`/api/admin/accounts/${encodeURIComponent(id)}`, { method: 'PUT', body, auth: true }),
  toggleAdminStatus: (id: string, active: boolean) =>
    request<{ admin: AdminAccount }>(`/api/admin/accounts/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: { active },
      auth: true,
    }),
  resetAdminPassword: (id: string, password: string) =>
    request<{ message: string }>(`/api/admin/accounts/${encodeURIComponent(id)}/reset-password`, {
      method: 'POST',
      body: { password },
      auth: true,
    }),
  deleteAdminAccount: (id: string) =>
    request<{ message: string }>(`/api/admin/accounts/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true }),

  // Admin Stats
  adminStats: (ownerId?: string) => {
    const qs = ownerId ? `?ownerId=${encodeURIComponent(ownerId)}` : '';
    return request<Stats>(`/api/admin/stats${qs}`, { auth: true });
  },

  // Global Categories
  adminCategories: () => request<CategoryItem[]>('/api/admin/categories', { auth: true }),
  createCategory: (body: { name: string; labelEn?: string }) =>
    request<CategoryItem>('/api/admin/categories', { method: 'POST', body, auth: true }),
  deleteCategory: (id: string) =>
    request<{ message: string }>(`/api/admin/categories/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true }),

  // Articles (Strict Ownership RBAC)
  adminArticles: (params: { status?: string; ownerId?: string; category?: string; tag?: string } = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]).toString();
    return request<ArticleItem[]>(`/api/admin/articles${qs ? `?${qs}` : ''}`, { auth: true });
  },
  adminArticle: (id: string) => request<ArticleItem>(`/api/admin/articles/${encodeURIComponent(id)}`, { auth: true }),
  createArticle: (body: ArticleInput) => request<ArticleItem>('/api/admin/articles', { method: 'POST', body, auth: true }),
  updateArticle: (id: string, body: ArticleInput) =>
    request<ArticleItem>(`/api/admin/articles/${encodeURIComponent(id)}`, { method: 'PUT', body, auth: true }),
  deleteArticle: (id: string) =>
    request<{ message: string; deletedCount?: number; deletedIds?: string[] }>(`/api/admin/articles/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true }),
  bulkDeleteArticles: (ids: string[]) =>
    request<{ message: string; deletedCount: number; deletedIds: string[] }>('/api/admin/articles/bulk-delete', {
      method: 'POST',
      body: { ids },
      auth: true,
    }),

  // Personal Tags
  adminTags: (ownerId?: string) => {
    const qs = ownerId ? `?ownerId=${encodeURIComponent(ownerId)}` : '';
    return request<TagItem[]>(`/api/admin/tags${qs}`, { auth: true });
  },
  createTag: (body: { name: string; color?: string; ownerId?: string }) =>
    request<TagItem>('/api/admin/tags', { method: 'POST', body, auth: true }),
  updateTag: (id: string, body: { name?: string; color?: string }) =>
    request<TagItem>(`/api/admin/tags/${encodeURIComponent(id)}`, { method: 'PUT', body, auth: true }),
  deleteTag: (id: string) =>
    request<{ message: string }>(`/api/admin/tags/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true }),

  // Personal Playlists / Article Collections
  adminPlaylists: (ownerId?: string) => {
    const qs = ownerId ? `?ownerId=${encodeURIComponent(ownerId)}` : '';
    return request<PlaylistItem[]>(`/api/admin/playlists${qs}`, { auth: true });
  },
  createPlaylist: (body: { title: string; description?: string; articleIds?: string[]; accentColor?: string; ownerId?: string }) =>
    request<PlaylistItem>('/api/admin/playlists', { method: 'POST', body, auth: true }),
  updatePlaylist: (id: string, body: { title?: string; description?: string; articleIds?: string[]; accentColor?: string }) =>
    request<PlaylistItem>(`/api/admin/playlists/${encodeURIComponent(id)}`, { method: 'PUT', body, auth: true }),
  deletePlaylist: (id: string) =>
    request<{ message: string }>(`/api/admin/playlists/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true }),

  // Admin Smart Fetch & Uploads
  fetchUrlContent: (url: string) => request<ArticleInput>('/api/admin/fetch-url', { method: 'POST', body: { url }, auth: true }),
  parsePdf: async (pdfInput: File | string) => {
    if (typeof pdfInput === 'string') {
      return request<ArticleInput>('/api/admin/parse-pdf', { method: 'POST', body: { pdfData: pdfInput }, auth: true });
    }
    const headers: Record<string, string> = {
      'Content-Type': pdfInput.type || 'application/pdf',
    };
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    let res: Response;
    try {
      res = await fetch('/api/admin/parse-pdf', { method: 'POST', headers, body: pdfInput });
    } catch {
      throw new ApiError('ಸರ್ವರ್ ಸಂಪರ್ಕ ಸಾಧ್ಯವಾಗಲಿಲ್ಲ (Server unreachable)', 0);
    }
    return handleResponse<ArticleInput>(res, true);
  },
  uploadImage: (image: string, filename?: string) =>
    request<{ url: string }>('/api/admin/upload-image', { method: 'POST', body: { image, filename }, auth: true }),
  uploadMedia: (file: File) => uploadBinaryMedia(file),
};
