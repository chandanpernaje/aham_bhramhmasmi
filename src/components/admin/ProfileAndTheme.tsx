import React, { useState } from 'react';
import { Check, ImagePlus, KeyRound, Loader2, Palette, User } from 'lucide-react';
import { AdminAccount, api, DashboardConfig, DashboardHeaderStyle } from '../../lib/api';
import { Language } from '../../lib/i18n';
import { ADMIN_THEME_PRESETS, AVATAR_OPTIONS, resolveTheme } from './themePresets';

const card = 'rounded-2xl border border-black/10 bg-white shadow-sm';
const field = 'w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm outline-none focus:ring-2';
const btn = 'inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer transition-all disabled:opacity-50';

/* ==================== Profile & Password ("My Profile") ==================== */
export const ProfileEditor: React.FC<{
  account: AdminAccount;
  isOwnProfile: boolean;
  accentColor: string;
  lang: Language;
  onUpdated: (updated: AdminAccount) => void;
}> = ({ account, isOwnProfile, accentColor, lang, onUpdated }) => {
  const isEn = lang === 'en';
  const primaryStyle = { backgroundColor: accentColor, color: '#fff' };

  const [name, setName] = useState(account.name);
  const [bio, setBio] = useState(account.bio || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setOkMsg(null);
    try {
      const res = isOwnProfile
        ? await api.updateProfile({
            name: name.trim(),
            bio: bio.trim(),
            ...(newPassword ? { currentPassword, newPassword } : {}),
          })
        : await api.updateAdminAccount(account._id, {
            name: name.trim(),
            bio: bio.trim(),
          });

      setCurrentPassword('');
      setNewPassword('');
      setOkMsg(isEn ? 'Profile updated successfully ✓' : 'ಪ್ರೊಫೈಲ್ ಉಳಿಸಲಾಗಿದೆ ✓');
      onUpdated(res.admin);
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Update failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSave} className={`${card} p-5 space-y-5 max-w-2xl`}>
      <div className="flex items-center gap-3 border-b border-black/10 pb-4">
        <img
          src={account.dashboardConfig?.avatarUrl || '/images/shankaracharya.jpg'}
          alt={account.name}
          className="w-14 h-14 rounded-2xl object-cover border-2"
          style={{ borderColor: accentColor }}
        />
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-serif font-bold text-lg">{account.name}</h3>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: accentColor }}>
              {account.role === 'super_admin' ? (isEn ? 'Super Admin' : 'ಸೂಪರ್ ಅಡ್ಮಿನ್') : (isEn ? 'Admin' : 'ಅಡ್ಮಿನ್')}
            </span>
          </div>
          <p className="text-xs opacity-65 mt-0.5">{account.email} · ID: {account._id}</p>
        </div>
      </div>

      <div className="space-y-3">
        <label className="block text-xs font-semibold">
          <span className="inline-flex items-center gap-1"><User className="w-3.5 h-3.5" /> {isEn ? 'Display Name *' : 'ಹೆಸರು *'}</span>
          <input required className={`${field} mt-1`} value={name} onChange={(e) => setName(e.target.value)} />
        </label>

        <label className="block text-xs font-semibold">
          {isEn ? 'Profile Bio / Notes (Internal)' : 'ಪರಿಚಯ / ಟಿಪ್ಪಣಿ (ಆಂತರಿಕ)'}
          <textarea className={`${field} mt-1`} rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
        </label>
      </div>

      {isOwnProfile && (
        <div className="pt-3 border-t border-black/10 space-y-3">
          <span className="text-xs font-bold flex items-center gap-1.5" style={{ color: accentColor }}>
            <KeyRound className="w-3.5 h-3.5" />
            {isEn ? 'Change Password (Optional)' : 'ಪಾಸ್‌ವರ್ಡ್ ಬದಲಾಯಿಸಿ (ಐಚ್ಛಿಕ)'}
          </span>
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block text-xs font-semibold">
              {isEn ? 'Current Password' : 'ಪ್ರಸ್ತುತ ಪಾಸ್‌ವರ್ಡ್'}
              <input
                type="password"
                autoComplete="current-password"
                className={`${field} mt-1`}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </label>
            <label className="block text-xs font-semibold">
              {isEn ? 'New Password' : 'ಹೊಸ ಪಾಸ್‌ವರ್ಡ್'}
              <input
                type="password"
                autoComplete="new-password"
                className={`${field} mt-1`}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </label>
          </div>
        </div>
      )}

      {err && <p className="text-xs text-red-600">{err}</p>}
      {okMsg && <p className="text-xs text-emerald-700 font-semibold">{okMsg}</p>}

      <div className="flex justify-end">
        <button disabled={busy} style={primaryStyle} className={btn}>
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
          {isEn ? 'Save Profile' : 'ಪ್ರೊಫೈಲ್ ಉಳಿಸಿ'}
        </button>
      </div>
    </form>
  );
};

/* ==================== Dashboard Customization ("Dashboard Customization") ==================== */
export const DashboardCustomizer: React.FC<{
  account: AdminAccount;
  lang: Language;
  onSaved: (updated: AdminAccount) => void;
}> = ({ account, lang, onSaved }) => {
  const isEn = lang === 'en';
  const [cfg, setCfg] = useState<DashboardConfig>(() => resolveTheme(account.dashboardConfig));
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);

  const up = <K extends keyof DashboardConfig>(k: K, v: DashboardConfig[K]) =>
    setCfg((prev) => ({ ...prev, [k]: v }));

  const applyPreset = (presetId: string) => {
    const p = ADMIN_THEME_PRESETS.find((x) => x.id === presetId);
    if (!p) return;
    setCfg((prev) => ({
      ...prev,
      accentColor: p.accentColor,
      surfaceTint: p.surfaceTint,
      headerStyle: p.headerStyle,
      avatarUrl: p.avatarUrl,
    }));
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.currentTarget;
    const file = inputEl.files?.[0];
    if (!file) return;
    setUploading(true);
    setErr(null);
    try {
      const res = await api.uploadMedia(file);
      if (res.url) up('avatarUrl', res.url);
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Upload failed');
    } finally {
      setUploading(false);
      inputEl.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setOkMsg(null);
    try {
      const res = await api.updateDashboard(account._id, cfg);
      setOkMsg(isEn ? 'Dashboard theme saved & persisted ✓' : 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ವಿನ್ಯಾಸ ಉಳಿಸಲಾಗಿದೆ ✓');
      onSaved(res.admin);
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Save failed');
    } finally {
      setBusy(false);
    }
  };

  const primaryStyle = { backgroundColor: cfg.accentColor, color: '#fff' };

  return (
    <form onSubmit={handleSave} className={`${card} p-5 space-y-6`}>
      <div className="flex items-center gap-2 border-b border-black/10 pb-3">
        <Palette className="w-5 h-5" style={{ color: cfg.accentColor }} />
        <div>
          <h3 className="font-serif font-bold text-base">
            {isEn ? 'Dashboard Identity & Visual Theme' : 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಗುರುತು ಮತ್ತು ವಿನ್ಯಾಸ'}
          </h3>
          <p className="text-xs opacity-65">
            {isEn
              ? 'Personalize your independent workspace theme. Persisted automatically across logins.'
              : 'ನಿಮ್ಮ ಸ್ವತಂತ್ರ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ಗೆ ಪ್ರತ್ಯೇಕ ಬಣ್ಣ, ಚಿತ್ರ ಮತ್ತು ಸ್ವಾಗತ ಸಂದೇಶ ಹೊಂದಿಸಿ.'}
          </p>
        </div>
      </div>

      {/* Live Preview Header Banner */}
      <div
        className="rounded-xl p-4 border transition-all"
        style={{
          background:
            cfg.headerStyle === 'gradient'
              ? `linear-gradient(120deg, ${cfg.accentColor}, ${cfg.accentColor}cc)`
              : cfg.surfaceTint,
          borderColor: `${cfg.accentColor}55`,
          borderTopWidth: cfg.headerStyle === 'bordered' ? '5px' : '1px',
          color: cfg.headerStyle === 'gradient' ? '#ffffff' : '#2c221e',
        }}
      >
        <div className="flex items-center gap-3.5">
          <img
            src={cfg.avatarUrl || '/images/shankaracharya.jpg'}
            alt=""
            className="w-12 h-12 rounded-xl object-cover border-2 border-white/60 shadow-xs"
          />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-serif font-bold text-base">
                {cfg.welcomeTitle || `${account.name} — ${isEn ? 'Workspace' : 'ಕಾರ್ಯಕ್ಷೇತ್ರ'}`}
              </span>
              {cfg.badgeText && (
                <span
                  className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider"
                  style={{
                    backgroundColor: cfg.headerStyle === 'gradient' ? 'rgba(255,255,255,0.22)' : cfg.accentColor,
                    color: '#fff',
                  }}
                >
                  {cfg.badgeText}
                </span>
              )}
            </div>
            <p className="text-xs opacity-80 mt-0.5">
              {cfg.welcomeSubtitle || (isEn ? 'Live preview of your custom dashboard header' : 'ನಿಮ್ಮ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಮುನ್ನೋಟ')}
            </p>
          </div>
        </div>
      </div>

      {/* 1-Click Theme Presets */}
      <div className="space-y-2">
        <span className="text-xs font-bold block">{isEn ? 'Curated Presets' : 'ಸಿದ್ಧ ವಿನ್ಯಾಸಗಳು'}</span>
        <div className="flex flex-wrap gap-2">
          {ADMIN_THEME_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p.id)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer bg-white hover:bg-black/5"
              style={{ borderColor: cfg.accentColor === p.accentColor ? p.accentColor : 'rgba(0,0,0,0.12)' }}
            >
              <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: p.accentColor }} />
              <span>{isEn ? p.nameEn : p.nameKn}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Custom Fields */}
      <div className="grid sm:grid-cols-3 gap-4">
        <label className="block text-xs font-semibold">
          {isEn ? 'Accent Color' : 'ಮುಖ್ಯ ಬಣ್ಣ'}
          <div className="flex items-center gap-2 mt-1">
            <input
              type="color"
              className="h-9 w-12 rounded-lg border p-0.5 cursor-pointer"
              value={cfg.accentColor}
              onChange={(e) => up('accentColor', e.target.value)}
            />
            <input
              className={field}
              value={cfg.accentColor}
              onChange={(e) => up('accentColor', e.target.value)}
            />
          </div>
        </label>

        <label className="block text-xs font-semibold">
          {isEn ? 'Background Tint' : 'ಹಿನ್ನೆಲೆ ಬಣ್ಣ'}
          <div className="flex items-center gap-2 mt-1">
            <input
              type="color"
              className="h-9 w-12 rounded-lg border p-0.5 cursor-pointer"
              value={cfg.surfaceTint}
              onChange={(e) => up('surfaceTint', e.target.value)}
            />
            <input
              className={field}
              value={cfg.surfaceTint}
              onChange={(e) => up('surfaceTint', e.target.value)}
            />
          </div>
        </label>

        <label className="block text-xs font-semibold">
          {isEn ? 'Header Style' : 'ಹೆಡರ್ ಶೈಲಿ'}
          <select
            className={`${field} mt-1`}
            value={cfg.headerStyle}
            onChange={(e) => up('headerStyle', e.target.value as DashboardHeaderStyle)}
          >
            <option value="classic">{isEn ? 'Classic Parchment' : 'ಕ್ಲಾಸಿಕ್'}</option>
            <option value="gradient">{isEn ? 'Accent Gradient' : 'ಗ್ರೇಡಿಯಂಟ್'}</option>
            <option value="bordered">{isEn ? 'Bold Top Border' : 'ಬಾರ್ಡರ್ ಶೈಲಿ'}</option>
            <option value="minimal">{isEn ? 'Clean Minimal' : 'ಸರಳ ಶೈಲಿ'}</option>
          </select>
        </label>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <label className="block text-xs font-semibold">
          {isEn ? 'Welcome Title' : 'ಸ್ವಾಗತ ಶೀರ್ಷಿಕೆ'}
          <input
            className={`${field} mt-1`}
            value={cfg.welcomeTitle}
            onChange={(e) => up('welcomeTitle', e.target.value)}
            placeholder={`${account.name} Workspace`}
          />
        </label>
        <label className="block text-xs font-semibold">
          {isEn ? 'Workspace Badge Text' : 'ಬ್ಯಾಡ್ಜ್ ಹೆಸರು'}
          <input
            className={`${field} mt-1`}
            value={cfg.badgeText}
            onChange={(e) => up('badgeText', e.target.value)}
            placeholder="e.g. Vedanta Desk"
          />
        </label>
      </div>

      <label className="block text-xs font-semibold">
        {isEn ? 'Welcome Subtitle' : 'ಸ್ವಾಗತ ಉಪಶೀರ್ಷಿಕೆ'}
        <input
          className={`${field} mt-1`}
          value={cfg.welcomeSubtitle}
          onChange={(e) => up('welcomeSubtitle', e.target.value)}
          placeholder={isEn ? 'Personal message shown on your dashboard overview' : 'ನಿಮ್ಮ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ನಲ್ಲಿ ಕಾಣಿಸುವ ಸಂದೇಶ'}
        />
      </label>

      {/* Avatar Picker + Gallery Upload */}
      <div className="space-y-2">
        <label className="block text-xs font-semibold">{isEn ? 'Profile Image' : 'ಪ್ರೊಫೈಲ್ ಚಿತ್ರ'}</label>
        <div className="flex flex-wrap items-center gap-2">
          <input
            className={`${field} flex-1 min-w-[200px]`}
            value={cfg.avatarUrl}
            onChange={(e) => up('avatarUrl', e.target.value)}
          />
          <label style={primaryStyle} className={`${btn} cursor-pointer`}>
            <ImagePlus className="w-3.5 h-3.5" />
            {uploading ? (isEn ? 'Uploading...' : 'ಅಪ್ಲೋಡ್...') : (isEn ? 'Upload Image' : 'ಚಿತ್ರ ಅಪ್ಲೋಡ್')}
            <input type="file" accept="image/*" className="hidden" disabled={uploading} onChange={handleAvatarUpload} />
          </label>
        </div>
        <div className="flex flex-wrap gap-1.5 pt-1">
          {AVATAR_OPTIONS.map((a) => (
            <button
              key={a.path}
              type="button"
              onClick={() => up('avatarUrl', a.path)}
              style={cfg.avatarUrl === a.path ? primaryStyle : undefined}
              className="text-[11px] px-2.5 py-1 rounded-lg border border-black/15 cursor-pointer"
            >
              {isEn ? a.labelEn : a.labelKn}
            </button>
          ))}
        </div>
      </div>

      {err && <p className="text-xs text-red-600">{err}</p>}
      {okMsg && <p className="text-xs text-emerald-700 font-semibold">{okMsg}</p>}

      <div className="flex justify-end">
        <button disabled={busy} style={primaryStyle} className={btn}>
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
          {isEn ? 'Save Theme Settings' : 'ವಿನ್ಯಾಸ ಉಳಿಸಿ'}
        </button>
      </div>
    </form>
  );
};
