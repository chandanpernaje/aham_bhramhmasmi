import React, { useEffect } from 'react';
import { Pause, Play, Square, SkipBack, SkipForward, Loader2, Volume2, X } from 'lucide-react';
import type { ReadAloud, ReadPlan } from '../lib/readAloud';
import type { VoiceMode } from '../lib/api';
import type { Language } from '../lib/i18n';

/** Renders one block of text as clickable sentences; the sentence being read gets highlighted. */
export const ReadableText: React.FC<{
  sentences: string[];
  offset: number;
  ra: ReadAloud;
  flat: string[];
  lang?: Language;
}> = ({ sentences, offset, ra, flat, lang = 'kn' }) => (
  <>
    {sentences.map((s, k) => {
      const idx = offset + k;
      const active = ra.activeIndex === idx;
      return (
        <span
          key={idx}
          id={`ra-${idx}`}
          className={`ra-sentence ${active ? 'ra-active' : ''}`}
          onClick={() => ra.play(flat, idx)}
          title={lang === 'en' ? 'Read from here' : 'ಇಲ್ಲಿಂದ ಓದಿಸಿ'}
        >
          {s}
        </span>
      );
    })}
  </>
);

/** Floating player bar: play / pause / stop / previous / next / voice language (KN/SA/EN) / speed. */
export const ReadAloudBar: React.FC<{
  ra: ReadAloud;
  plan: ReadPlan;
  isDark: boolean;
  lang?: Language;
}> = ({ ra, plan, isDark, lang = 'kn' }) => {
  const { status, activeIndex } = ra;
  const isEn = lang === 'en';

  // Keep the highlighted sentence in view while reading.
  useEffect(() => {
    if (activeIndex < 0) return;
    document.getElementById(`ra-${activeIndex}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [activeIndex]);

  const idle = status === 'idle';
  const btn = `p-1.5 sm:p-2 rounded-full transition-colors cursor-pointer disabled:opacity-40 ${
    isDark ? 'hover:bg-[#3a2c23]' : 'hover:bg-[#efe6d6]'
  }`;

  const selectClass = `text-[11px] sm:text-xs font-medium rounded-md border px-1.5 py-1 outline-none cursor-pointer ${
    isDark
      ? 'bg-[#2c211b] border-[#85541e]/40 text-[#f5ebd7]'
      : 'bg-[#f7f1e6] border-[#c6923b]/30 text-[#2c221e]'
  }`;

  return (
    <div className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] sm:bottom-4 left-1/2 -translate-x-1/2 z-40 w-[min(95vw,38rem)]">
      {ra.error && (
        <div className="mb-2 flex items-start gap-2 rounded-xl bg-red-700 text-white text-xs px-3 py-2 shadow-lg" role="alert">
          <span className="flex-1">{ra.error}</span>
          <button onClick={ra.dismissError} aria-label={isEn ? 'Close' : 'ಮುಚ್ಚಿ'}><X className="w-4 h-4" /></button>
        </div>
      )}
      <div
        className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-1.5 rounded-2xl sm:rounded-full border shadow-xl px-2.5 sm:px-3 py-1.5 backdrop-blur ${
          isDark ? 'bg-[#221a15]/95 border-[#85541e]/50 text-[#f5ebd7]' : 'bg-white/95 border-[#c6923b]/40 text-[#2c221e]'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <Volume2 className="w-4 h-4 text-[#c6923b] shrink-0 ml-0.5 sm:ml-1" />
          {idle ? (
            <button
              onClick={() => ra.play(plan.flat, 0)}
              disabled={plan.flat.length === 0}
              className="flex-1 text-left text-xs sm:text-sm font-semibold px-1 py-1 sm:py-0 cursor-pointer disabled:opacity-40 truncate"
            >
              {isEn ? 'Listen (Audio)' : 'ಲೇಖನ ಕೇಳಿ (ಓದಿಸಿ)'}
            </button>
          ) : (
            <span className="flex-1 text-[11px] sm:text-xs opacity-80 px-1 truncate">
              {status === 'loading'
                ? (isEn ? 'Loading…' : 'ಲೋಡ್…')
                : status === 'paused'
                  ? (isEn ? 'Paused' : 'ವಿರಾಮ')
                  : (isEn ? 'Reading' : 'ಓದುತ್ತಿದೆ')}{' '}
              · {activeIndex + 1}/{plan.flat.length}
            </span>
          )}
        </div>
        {!idle && (
          <div className="flex items-center gap-0.5 shrink-0">
            <button className={btn} onClick={() => ra.jump(-1)} aria-label={isEn ? 'Previous sentence' : 'ಹಿಂದಿನ ವಾಕ್ಯ'}><SkipBack className="w-4 h-4" /></button>
            {status === 'loading' ? (
              <span className="p-1.5"><Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin text-[#c6923b]" /></span>
            ) : status === 'playing' ? (
              <button className={btn} onClick={ra.pause} aria-label={isEn ? 'Pause' : 'ವಿರಾಮ'}><Pause className="w-4 h-4 sm:w-5 sm:h-5" /></button>
            ) : (
              <button className={btn} onClick={ra.resume} aria-label={isEn ? 'Resume' : 'ಮುಂದುವರಿಸಿ'}><Play className="w-4 h-4 sm:w-5 sm:h-5" /></button>
            )}
            <button className={btn} onClick={() => ra.jump(1)} aria-label={isEn ? 'Next sentence' : 'ಮುಂದಿನ ವಾಕ್ಯ'}><SkipForward className="w-4 h-4" /></button>
            <button className={btn} onClick={ra.stop} aria-label={isEn ? 'Stop' : 'ನಿಲ್ಲಿಸಿ'}><Square className="w-3.5 h-3.5 sm:w-4 sm:h-4" /></button>
          </div>
        )}

        <div className="flex items-center gap-1.5 shrink-0 ml-auto sm:ml-0">
          {/* Voice Language Selector across all 3 supported languages + Auto */}
          <select
            value={ra.voiceLang}
            onChange={(e) => ra.setVoiceLang(e.target.value as VoiceMode)}
            aria-label={isEn ? 'Voice language' : 'ಧ್ವನಿಯ ಭಾಷೆ'}
            title={isEn ? 'Select voice language (Auto / Kannada / Sanskrit / English)' : 'ಧ್ವನಿಯ ಭಾಷೆ ಆಯ್ಕೆಮಾಡಿ'}
            className={selectClass}
          >
            <option value="auto">{isEn ? 'Auto (KN/SA/EN)' : 'ಸ್ವಯಂ (ಕ/ಸಂ/En)'}</option>
            <option value="kn">{isEn ? 'Kannada' : 'ಕನ್ನಡ'}</option>
            <option value="sa">{isEn ? 'Sanskrit' : 'ಸಂಸ್ಕೃತ'}</option>
            <option value="en">English</option>
          </select>

          {/* Playback Speed */}
          <select
            value={ra.rate}
            onChange={(e) => ra.setRate(Number(e.target.value))}
            aria-label={isEn ? 'Playback speed' : 'ವೇಗ'}
            className={selectClass}
          >
            {[0.75, 1, 1.25, 1.5].map((r) => <option key={r} value={r}>{r}×</option>)}
          </select>
        </div>
      </div>
    </div>
  );
};
