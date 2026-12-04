import React, { useState } from 'react';
import {
  Check,
  ExternalLink,
  KeyRound,
  Loader2,
  Pencil,
  Power,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { AdminAccount, api, DashboardHeaderStyle } from '../../lib/api';
import { ADMIN_TEXT, Language } from '../../lib/i18n';
import { ADMIN_THEME_PRESETS } from './themePresets';

const card = 'rounded-2xl border border-black/10 bg-white shadow-sm';
const field = 'w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm outline-none focus:ring-2';
const btn = 'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer transition-all disabled:opacity-50';
const ghost = `${btn} border border-black/15 text-[#4a3b31] hover:bg-black/5`;

interface SuperAdminAccountsProps {
  accounts: AdminAccount[];
  adminCount: number;
  maxAdmins: number;
  accentColor: string;
  lang: Language;
  onRefresh: () => void;
  onInspectDashboard: (adminId: string) => void;
}

export const SuperAdminAccounts: React.FC<SuperAdminAccountsProps> = ({
  accounts,
  adminCount,
  maxAdmins,
  accentColor,
  lang,
  onRefresh,
  onInspectDashboard,
}) => {
  const t = ADMIN_TEXT[lang];
  const isEn = lang === 'en';
  const primaryStyle = { backgroundColor: accentColor, color: '#fff' };

  // Create Admin Form State
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [bio, setBio] = useState('');
  const [presetIdx, setPresetIdx] = useState(1);

  // Edit Admin Form State
  const [editingAccount, setEditingAccount] = useState<AdminAccount | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editAccent, setEditAccent] = useState('#3730a3');
  const [editTint, setEditTint] = useState('#f4f6fc');
  const [editHeader, setEditHeader] = useState<DashboardHeaderStyle>('gradient');
  const [editWelcome, setEditWelcome] = useState('');
  const [editBadge, setEditBadge] = useState('');

  // Reset Password State
  const [resetTarget, setResetTarget] = useState<AdminAccount | null>(null);
  const [resetPw, setResetPw] = useState('');

  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const preset = ADMIN_THEME_PRESETS[presetIdx % ADMIN_THEME_PRESETS.length];
      await api.createAdminAccount({
        name: name.trim(),
        email: email.trim(),
        password,
        bio: bio.trim(),
        dashboardConfig: {
          accentColor: preset.accentColor,
          surfaceTint: preset.surfaceTint,
          headerStyle: preset.headerStyle,
          avatarUrl: preset.avatarUrl,
          welcomeTitle: `${name.trim()} — Workspace`,
          badgeText: `Admin #${adminCount + 1}`,
        },
      });
      setName('');
      setEmail('');
      setPassword('');
      setBio('');
      setShowCreate(false);
      flash(isEn ? 'Admin account created ✓' : 'ಹೊಸ ಅಡ್ಮಿನ್ ಖಾತೆ ರಚಿಸಲಾಗಿದೆ ✓');
      onRefresh();
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Failed to create Admin account');
    } finally {
      setBusy(false);
    }
  };

  const openEdit = (acc: AdminAccount) => {
    setEditingAccount(acc);
    setEditName(acc.name);
    setEditEmail(acc.email);
    setEditBio(acc.bio || '');
    setEditAccent(acc.dashboardConfig?.accentColor || '#c6923b');
    setEditTint(acc.dashboardConfig?.surfaceTint || '#faf7f2');
    setEditHeader(acc.dashboardConfig?.headerStyle || 'classic');
    setEditWelcome(acc.dashboardConfig?.welcomeTitle || '');
    setEditBadge(acc.dashboardConfig?.badgeText || '');
    setErr(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount) return;
    setBusy(true);
    setErr(null);
    try {
      await api.updateAdminAccount(editingAccount._id, {
        name: editName.trim(),
        email: editEmail.trim(),
        bio: editBio.trim(),
        dashboardConfig: {
          accentColor: editAccent,
          surfaceTint: editTint,
          headerStyle: editHeader,
          welcomeTitle: editWelcome.trim(),
          badgeText: editBadge.trim(),
        },
      });
      setEditingAccount(null);
      flash(isEn ? 'Account updated ✓' : 'ಖಾತೆ ನವೀಕರಿಸಲಾಗಿದೆ ✓');
      onRefresh();
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Update failed');
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget || !resetPw) return;
    setBusy(true);
    setErr(null);
    try {
      await api.resetAdminPassword(resetTarget._id, resetPw);
      setResetTarget(null);
      setResetPw('');
      flash(isEn ? 'Password reset successfully ✓' : 'ಪಾಸ್‌ವರ್ಡ್ ಬದಲಾಯಿಸಲಾಗಿದೆ ✓');
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Password reset failed');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleStatus = async (acc: AdminAccount) => {
    setErr(null);
    try {
      await api.toggleAdminStatus(acc._id, !acc.active);
      flash(acc.active ? (isEn ? 'Account deactivated ✓' : 'ಖಾತೆ ನಿಷ್ಕ್ರಿಯಗೊಳಿಸಲಾಗಿದೆ ✓') : (isEn ? 'Account activated ✓' : 'ಖಾತೆ ಸಕ್ರಿಯಗೊಳಿಸಲಾಗಿದೆ ✓'));
      onRefresh();
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Status update failed');
    }
  };

  const handleDelete = async (acc: AdminAccount) => {
    const msg = isEn
      ? `Delete Admin account "${acc.name}"? Their articles will be safely reassigned to Super Admin.`
      : `"${acc.name}" ಖಾತೆಯನ್ನು ಅಳಿಸಬೇಕೇ? ಅವರ ಲೇಖನಗಳನ್ನು ಸೂಪರ್ ಅಡ್ಮಿನ್‌ಗೆ ವರ್ಗಾಯಿಸಲಾಗುತ್ತದೆ.`;
    if (!window.confirm(msg)) return;
    setErr(null);
    try {
      await api.deleteAdminAccount(acc._id);
      flash(isEn ? 'Account deleted ✓' : 'ಖಾತೆ ಅಳಿಸಲಾಗಿದೆ ✓');
      onRefresh();
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Delete failed');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Summary Bar */}
      <div className={`${card} p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3`}>
        <div>
          <h3 className="font-serif font-bold text-lg">
            {t.adminAccountsTab} ({adminCount} / {maxAdmins} {isEn ? 'Admin Slots Used' : 'ಅಡ್ಮಿನ್ ಸ್ಥಾನಗಳು'})
          </h3>
          <p className="text-xs opacity-70 mt-0.5">
            {isEn
              ? '1 Super Admin with full control and up to 4 independent Admin publishing accounts.'
              : '೧ ಸೂಪರ್ ಅಡ್ಮಿನ್ ಮತ್ತು ಗರಿಷ್ಠ ೪ ಸ್ವತಂತ್ರ ಅಡ್ಮಿನ್ ಖಾತೆಗಳ ನಿರ್ವಹಣೆ.'}
          </p>
        </div>

        <button
          type="button"
          disabled={adminCount >= maxAdmins}
          onClick={() => { setShowCreate((v) => !v); setEditingAccount(null); setErr(null); }}
          style={primaryStyle}
          className={btn}
        >
          <UserPlus className="w-4 h-4" />
          {adminCount >= maxAdmins ? (isEn ? '4 / 4 Limit Reached' : '೪ / ೪ ಮಿತಿ ಪೂರ್ಣ') : t.createAdminBtn}
        </button>
      </div>

      {err && <p className="text-xs text-red-600 bg-red-50 border border-red-200 p-3 rounded-xl">{err}</p>}

      {/* Create New Admin Account Form */}
      {showCreate && (
        <form onSubmit={handleCreate} className={`${card} p-5 space-y-4`}>
          <div className="flex items-center justify-between border-b border-black/10 pb-3">
            <h4 className="font-serif font-bold text-base">{t.createAdminBtn}</h4>
            <button type="button" onClick={() => setShowCreate(false)} className={ghost}>{t.cancelBtn}</button>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <label className="block text-xs font-semibold">
              {isEn ? 'Admin Name *' : 'ಅಡ್ಮಿನ್ ಹೆಸರು *'}
              <input required className={`${field} mt-1`} value={name} onChange={(e) => setName(e.target.value)} placeholder={isEn ? 'Enter admin name' : 'ಅಡ್ಮಿನ್ ಹೆಸರು'} />
            </label>
            <label className="block text-xs font-semibold">
              {t.emailLabel} *
              <input required type="email" className={`${field} mt-1`} value={email} onChange={(e) => setEmail(e.target.value)} placeholder={isEn ? 'Enter email address' : 'ಇಮೇಲ್ ವಿಳಾಸ'} />
            </label>
            <label className="block text-xs font-semibold">
              {t.passwordLabel} *
              <input required type="password" minLength={4} className={`${field} mt-1`} value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block text-xs font-semibold">
              {isEn ? 'Notes / Bio' : 'ಟಿಪ್ಪಣಿ'}
              <input className={`${field} mt-1`} value={bio} onChange={(e) => setBio(e.target.value)} />
            </label>
            <div className="block text-xs font-semibold">
              <span>{isEn ? 'Initial Dashboard Theme' : 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಬಣ್ಣದ ವಿನ್ಯಾಸ'}</span>
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {ADMIN_THEME_PRESETS.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPresetIdx(idx)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer"
                    style={{
                      borderColor: presetIdx === idx ? p.accentColor : 'rgba(0,0,0,0.15)',
                      backgroundColor: presetIdx === idx ? `${p.accentColor}15` : '#fff',
                    }}
                  >
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: p.accentColor }} />
                    <span>{isEn ? p.nameEn : p.nameKn}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowCreate(false)} className={ghost}>{t.cancelBtn}</button>
            <button disabled={busy} style={primaryStyle} className={btn}>
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              {t.createAdminBtn}
            </button>
          </div>
        </form>
      )}

      {/* Edit Account & Dashboard Theme Modal/Panel */}
      {editingAccount && (
        <form onSubmit={handleSaveEdit} className={`${card} p-5 space-y-4 border-2`} style={{ borderColor: editAccent }}>
          <div className="flex items-center justify-between border-b border-black/10 pb-3">
            <h4 className="font-serif font-bold text-base">
              {isEn ? `Edit Account & Theme: ${editingAccount.name}` : `ಖಾತೆ ಮತ್ತು ವಿನ್ಯಾಸ ತಿದ್ದಿ: ${editingAccount.name}`}
            </h4>
            <button type="button" onClick={() => setEditingAccount(null)} className={ghost}>{t.cancelBtn}</button>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <label className="block text-xs font-semibold">
              {isEn ? 'Name' : 'ಹೆಸರು'}
              <input required className={`${field} mt-1`} value={editName} onChange={(e) => setEditName(e.target.value)} />
            </label>
            <label className="block text-xs font-semibold">
              {t.emailLabel}
              <input required type="email" className={`${field} mt-1`} value={editEmail} onChange={(e) => setEditEmail(e.target.value)} />
            </label>
            <label className="block text-xs font-semibold">
              {isEn ? 'Badge Label' : 'ಬ್ಯಾಡ್ಜ್ ಹೆಸರು'}
              <input className={`${field} mt-1`} value={editBadge} onChange={(e) => setEditBadge(e.target.value)} />
            </label>
          </div>

          <div className="grid sm:grid-cols-4 gap-3">
            <label className="block text-xs font-semibold">
              {isEn ? 'Accent Color' : 'ಮುಖ್ಯ ಬಣ್ಣ'}
              <input type="color" className="mt-1 h-9 w-full rounded border p-0.5 cursor-pointer block" value={editAccent} onChange={(e) => setEditAccent(e.target.value)} />
            </label>
            <label className="block text-xs font-semibold">
              {isEn ? 'Surface Tint' : 'ಹಿನ್ನೆಲೆ ಬಣ್ಣ'}
              <input type="color" className="mt-1 h-9 w-full rounded border p-0.5 cursor-pointer block" value={editTint} onChange={(e) => setEditTint(e.target.value)} />
            </label>
            <label className="block text-xs font-semibold">
              {isEn ? 'Header Style' : 'ಹೆಡರ್ ಶೈಲಿ'}
              <select className={`${field} mt-1`} value={editHeader} onChange={(e) => setEditHeader(e.target.value as DashboardHeaderStyle)}>
                <option value="classic">Classic</option>
                <option value="gradient">Gradient</option>
                <option value="bordered">Bordered</option>
                <option value="minimal">Minimal</option>
              </select>
            </label>
            <label className="block text-xs font-semibold">
              {isEn ? 'Welcome Title' : 'ಸ್ವಾಗತ ಶೀರ್ಷಿಕೆ'}
              <input className={`${field} mt-1`} value={editWelcome} onChange={(e) => setEditWelcome(e.target.value)} />
            </label>
          </div>

          <label className="block text-xs font-semibold">
            {isEn ? 'Bio / Notes' : 'ಟಿಪ್ಪಣಿ'}
            <input className={`${field} mt-1`} value={editBio} onChange={(e) => setEditBio(e.target.value)} />
          </label>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditingAccount(null)} className={ghost}>{t.cancelBtn}</button>
            <button disabled={busy} style={primaryStyle} className={btn}>
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              {t.saveBtn}
            </button>
          </div>
        </form>
      )}

      {/* Reset Password Inline Box */}
      {resetTarget && (
        <form onSubmit={handleResetPassword} className={`${card} p-4 bg-amber-50/70 border-amber-300 flex flex-wrap items-end gap-3`}>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-bold mb-1">
              {isEn ? `Reset Password for ${resetTarget.name} (${resetTarget.email})` : `${resetTarget.name} ಖಾತೆಗೆ ಹೊಸ ಪಾಸ್‌ವರ್ಡ್`}
            </label>
            <input
              required
              type="password"
              minLength={4}
              className={field}
              value={resetPw}
              onChange={(e) => setResetPw(e.target.value)}
              placeholder={isEn ? 'Enter new password...' : 'ಹೊಸ ಪಾಸ್‌ವರ್ಡ್ ಬರೆಯಿರಿ...'}
            />
          </div>
          <button disabled={busy} style={primaryStyle} className={btn}>
            <KeyRound className="w-3.5 h-3.5" />{t.resetPasswordBtn}
          </button>
          <button type="button" onClick={() => { setResetTarget(null); setResetPw(''); }} className={ghost}>{t.cancelBtn}</button>
        </form>
      )}

      {/* Account List */}
      <div className="grid md:grid-cols-2 gap-4">
        {accounts.map((acc) => {
          const isSuper = acc.role === 'super_admin';
          const color = acc.dashboardConfig?.accentColor || '#c6923b';
          return (
            <div key={acc._id} className={`${card} p-4 flex flex-col justify-between gap-4 border-l-4`} style={{ borderLeftColor: color }}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <img
                    src={acc.dashboardConfig?.avatarUrl || '/images/shankaracharya.jpg'}
                    alt={acc.name}
                    className="w-12 h-12 rounded-xl object-cover border-2 shrink-0"
                    style={{ borderColor: color }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h4 className="font-serif font-bold text-base truncate">{acc.name}</h4>
                      <span
                        className="text-[10px] font-bold px-2 py-0.5 rounded-full text-white uppercase tracking-wider"
                        style={{ backgroundColor: color }}
                      >
                        {isSuper ? t.superAdminBadge : acc.dashboardConfig?.badgeText || t.adminBadge}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          acc.active ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {acc.active ? t.activeStatus : t.inactiveStatus}
                      </span>
                    </div>
                    <p className="text-xs opacity-75 truncate mt-0.5">{acc.email}</p>
                    <p className="text-[11px] opacity-55 mt-0.5">ID: {acc._id}</p>
                  </div>
                </div>
              </div>

              {/* Quick Stats Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center bg-black/[0.025] rounded-xl p-2 text-[11px]">
                <div>
                  <div className="font-bold text-sm">{acc.stats?.publishedArticles ?? 0}</div>
                  <div className="opacity-65">{t.publishedBadge}</div>
                </div>
                <div>
                  <div className="font-bold text-sm">{acc.stats?.draftArticles ?? 0}</div>
                  <div className="opacity-65">{t.draftBadge}</div>
                </div>
                <div>
                  <div className="font-bold text-sm">{acc.stats?.tagsCount ?? 0}</div>
                  <div className="opacity-65">{isEn ? 'Tags' : 'ಟ್ಯಾಗ್'}</div>
                </div>
                <div>
                  <div className="font-bold text-sm">{acc.stats?.playlistsCount ?? 0}</div>
                  <div className="opacity-65">{isEn ? 'Playlists' : 'ಸಂಗ್ರಹ'}</div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-1.5 pt-2 border-t border-black/10">
                <button
                  type="button"
                  onClick={() => onInspectDashboard(acc._id)}
                  style={primaryStyle}
                  className={btn}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {t.inspectDashboardBtn}
                </button>

                <div className="flex flex-wrap items-center gap-1">
                  <button type="button" onClick={() => openEdit(acc)} className={ghost} title={t.editBtn}>
                    <Pencil className="w-3.5 h-3.5" />{t.editBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setResetTarget(acc); setResetPw(''); }}
                    className={ghost}
                    title={t.resetPasswordBtn}
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                  </button>
                  {!isSuper && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(acc)}
                        className={`${ghost} ${acc.active ? 'text-amber-700' : 'text-emerald-700'}`}
                        title={acc.active ? t.deactivateBtn : t.activateBtn}
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(acc)}
                        className={`${ghost} text-red-700 hover:bg-red-50`}
                        title={t.deleteAria}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                  {isSuper && <ShieldCheck className="w-4 h-4 opacity-50 ml-1" />}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 max-w-[calc(100vw-2rem)] w-max text-center rounded-full bg-[#251e1a] text-[#f7eee2] text-xs px-4 py-2 shadow-xl z-50">
          {toast}
        </div>
      )}
    </div>
  );
};
