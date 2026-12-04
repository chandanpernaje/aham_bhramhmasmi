import React, { useState } from 'react';
import { X, Send, CheckCircle2 } from 'lucide-react';
import { api } from '../lib/api';

export const BlogSubmitModal: React.FC<{ isDark: boolean; onClose: () => void }> = ({ isDark, onClose }) => {
  const [f, setF] = useState({ title: '', author: '', email: '', category: '', language: 'kn', tags: '', summary: '', content: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr(null);
    try { await api.submitBlog({ ...f, category: f.category || undefined }); setDone(true); }
    catch (x) { setErr(x instanceof Error ? x.message : 'Failed'); }
    finally { setBusy(false); }
  };

  const input = `w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-[#c6923b] ${isDark ? 'bg-[#221a15] border-[#85541e]/40' : 'bg-white border-[#c6923b]/30'}`;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4" role="dialog" aria-modal="true" aria-label="ಬ್ಲಾಗ್ ಸಲ್ಲಿಸಿ">
      <div className={`w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl p-5 shadow-2xl ${isDark ? 'bg-[#1f1712] text-[#f2e7d5]' : 'bg-[#faf7f2] text-[#2c221e]'}`}>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-serif text-xl font-bold">ನಿಮ್ಮ ಲೇಖನ ಸಲ್ಲಿಸಿ</h2>
          <button onClick={onClose} aria-label="ಮುಚ್ಚಿ" className="p-1.5 rounded-md hover:bg-black/10"><X className="w-5 h-5" /></button>
        </div>
        {done ? (
          <div className="py-10 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 mx-auto text-green-600" />
            <p className="font-medium">ನಿಮ್ಮ ಲೇಖನ ಸಲ್ಲಿಕೆಯಾಗಿದೆ. ನಿರ್ವಾಹಕರ ಪರಿಶೀಲನೆಯ ನಂತರ ಪ್ರಕಟವಾಗುತ್ತದೆ.</p>
            <button onClick={onClose} className="px-4 py-2 rounded-lg bg-[#c6923b] text-white text-sm font-semibold">ಸರಿ</button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <p className="text-xs opacity-70">ಸಲ್ಲಿಸಿದ ಲೇಖನಗಳು ನಿರ್ವಾಹಕರ ಅನುಮೋದನೆಯ ನಂತರವೇ ಸಾರ್ವಜನಿಕವಾಗಿ ಕಾಣಿಸುತ್ತವೆ.</p>
            <input required className={input} placeholder="ಶೀರ್ಷಿಕೆ *" value={f.title} onChange={set('title')} maxLength={240} />
            <div className="grid sm:grid-cols-2 gap-3">
              <input className={input} placeholder="ಲೇಖಕರ ಹೆಸರು" value={f.author} onChange={set('author')} />
              <input type="email" className={input} placeholder="ಇಮೇಲ್ (ಐಚ್ಛಿಕ, ಪ್ರಕಟವಾಗುವುದಿಲ್ಲ)" value={f.email} onChange={set('email')} />
              <input className={input} placeholder="ವರ್ಗ (ಉದಾ: ಶಂಕರತತ್ತ್ವ)" value={f.category} onChange={set('category')} />
              <select className={input} value={f.language} onChange={set('language')}>
                <option value="kn">ಕನ್ನಡ</option><option value="sa">ಸಂಸ್ಕೃತ</option><option value="en">English</option>
              </select>
            </div>
            <input className={input} placeholder="ಹ್ಯಾಶ್‌ಟ್ಯಾಗ್‌ಗಳು (ಕಾಮಾ ಬಳಸಿ ಬೇರ್ಪಡಿಸಿ)" value={f.tags} onChange={set('tags')} />
            <textarea className={input} rows={2} placeholder="ಸಂಕ್ಷಿಪ್ತ ಸಾರ" value={f.summary} onChange={set('summary')} maxLength={1000} />
            <textarea required className={`${input} min-h-[220px]`} placeholder={'ಲೇಖನ *\n\n## ಉಪಶೀರ್ಷಿಕೆ\n\nಪ್ಯಾರಾಗ್ರಾಫ್‌ಗಳನ್ನು ಖಾಲಿ ಸಾಲಿನಿಂದ ಬೇರ್ಪಡಿಸಿ.\n> ಉಲ್ಲೇಖ / ಶ್ಲೋಕ'} value={f.content} onChange={set('content')} />
            {err && <p className="text-sm text-red-600" role="alert">{err}</p>}
            <button disabled={busy} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#c6923b] hover:bg-[#9a6f23] text-white text-sm font-semibold disabled:opacity-60">
              <Send className="w-4 h-4" />{busy ? 'ಸಲ್ಲಿಸಲಾಗುತ್ತಿದೆ…' : 'ಸಲ್ಲಿಸಿ'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
