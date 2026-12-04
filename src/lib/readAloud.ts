import { useCallback, useEffect, useRef, useState } from 'react';
import { api, BlogLanguage, VoiceMode } from './api';

const HAS_KANNADA = /[\u0C80-\u0CFF]/;
const HAS_DEVANAGARI = /[\u0900-\u0963\u0966-\u097F]/;

/** Split text into sentences for sentence-by-sentence TTS and highlighting.
 *  Splits after Sanskrit danda (। ॥), ! ? and full stops that are not part of a number (1.2). */
export function splitSentences(text: string, maxLen = 380): string[] {
  const raw = text.match(/[\s\S]+?(?:[।॥!?]+|(?<!\d)\.(?!\d)|$)\s*/g) || [text];
  const out: string[] = [];
  for (const piece of raw) {
    if (!piece.trim()) continue;
    if (piece.length <= maxLen) { out.push(piece); continue; }
    // Very long sentence: break on commas / semicolons / spaces so each TTS request stays small.
    let rest = piece;
    while (rest.length > maxLen) {
      let cut = Math.max(rest.lastIndexOf(',', maxLen), rest.lastIndexOf(';', maxLen), rest.lastIndexOf(' ', maxLen));
      if (cut < maxLen / 2) cut = maxLen;
      out.push(rest.slice(0, cut + 1));
      rest = rest.slice(cut + 1);
    }
    if (rest.trim()) out.push(rest);
  }
  return out;
}

export interface ReadPlan {
  /** sentences for each input block (display order) */
  blocks: string[][];
  /** index of the first sentence of each block in `flat` */
  offsets: number[];
  /** every sentence in reading order */
  flat: string[];
}

export function buildPlan(blockTexts: string[]): ReadPlan {
  const blocks = blockTexts.map((t) => splitSentences(t));
  const offsets: number[] = [];
  const flat: string[] = [];
  blocks.forEach((b) => { offsets.push(flat.length); flat.push(...b); });
  return { blocks, offsets, flat };
}

/** Remove characters that should not be read aloud (markup, URLs). */
export const speakable = (s: string) =>
  s.replace(/https?:\/\/\S+/g, '').replace(/[#>*_`•✦]/g, ' ').replace(/\s+/g, ' ').trim();

export type ReadStatus = 'idle' | 'loading' | 'playing' | 'paused';

function pickSpeechLang(text: string, mode: VoiceMode): BlogLanguage {
  const hasKn = HAS_KANNADA.test(text);
  const hasSa = HAS_DEVANAGARI.test(text);
  if (mode === 'sa') return hasKn && !hasSa ? 'kn' : 'sa';
  if (mode === 'kn') return !hasKn && hasSa ? 'sa' : 'kn';
  if (mode === 'en') {
    if (hasKn) return 'kn';
    if (hasSa) return 'sa';
    return 'en';
  }
  if (hasSa && !hasKn) return 'sa';
  if (hasKn) return 'kn';
  return /[A-Za-z]/.test(text) ? 'en' : 'kn';
}

function findMatchingBrowserVoice(lang: BlogLanguage): { bcp47: string; voice: SpeechSynthesisVoice | null } {
  const bcp47 = lang === 'kn' ? 'kn-IN' : lang === 'sa' ? 'hi-IN' : 'en-IN';
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { bcp47, voice: null };
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return { bcp47, voice: null };

  const prefix = lang === 'kn' ? 'kn' : lang === 'sa' ? 'hi' : 'en';
  const exact = voices.find((v) => v.lang.toLowerCase() === bcp47.toLowerCase());
  const byPrefix = voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
  return { bcp47, voice: exact || byPrefix || null };
}

export function useReadAloud(initialLanguage: VoiceMode = 'auto') {
  const [status, setStatus] = useState<ReadStatus>('idle');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [error, setError] = useState<string | null>(null);
  const [rate, setRateState] = useState(1);
  const [voiceLang, setVoiceLangState] = useState<VoiceMode>(initialLanguage);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const usingBrowserSpeechRef = useRef(false);
  const runRef = useRef(0);
  const flatRef = useRef<string[]>([]);
  const activeIdxRef = useRef(-1);
  const cacheRef = useRef(new Map<string, Promise<string>>());
  const rateRef = useRef(1);
  const voiceLangRef = useRef<VoiceMode>(initialLanguage);

  // Trigger async browser voice loading early
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }
  }, []);

  const cancelBrowserSpeech = useCallback(() => {
    usingBrowserSpeechRef.current = false;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const fetchAudio = useCallback((i: number, mode: VoiceMode) => {
    const cache = cacheRef.current;
    const cacheKey = `${mode}:${i}`;
    if (!cache.has(cacheKey)) {
      const text = speakable(flatRef.current[i] || '');
      const p = text
        ? api.tts(text, mode).then((r) => {
            if (!r.audios?.[0]) throw new Error('TTS returned no audio');
            return `data:audio/mpeg;base64,${r.audios[0]}`;
          })
        : Promise.resolve('');
      cache.set(cacheKey, p);
      p.catch(() => cache.delete(cacheKey));
    }
    return cache.get(cacheKey)!;
  }, []);

  const stop = useCallback(() => {
    runRef.current++;
    const a = audioRef.current;
    if (a) { a.onended = null; a.onerror = null; a.pause(); a.removeAttribute('src'); }
    cancelBrowserSpeech();
    activeIdxRef.current = -1;
    setStatus('idle');
    setActiveIndex(-1);
  }, [cancelBrowserSpeech]);

  const speakWithBrowserFallback = useCallback((text: string, mode: VoiceMode, i: number, run: number, onAdvance: () => void) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setError('Speech synthesis is unavailable in this browser.');
      stop();
      return;
    }
    cancelBrowserSpeech();
    const speechLang = pickSpeechLang(text, mode);
    const { bcp47, voice } = findMatchingBrowserVoice(speechLang);
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = bcp47;
    if (voice) utter.voice = voice;
    utter.rate = rateRef.current;
    usingBrowserSpeechRef.current = true;

    utter.onstart = () => {
      if (run === runRef.current) setStatus('playing');
    };
    utter.onend = () => {
      usingBrowserSpeechRef.current = false;
      if (run === runRef.current) onAdvance();
    };
    utter.onerror = (ev) => {
      usingBrowserSpeechRef.current = false;
      if (run !== runRef.current) return;
      if (ev.error === 'interrupted' || ev.error === 'canceled') return;
      setError('Device speech playback failed.');
      stop();
    };

    window.speechSynthesis.speak(utter);
    setStatus('playing');
  }, [cancelBrowserSpeech, stop]);

  const playFrom = useCallback(async (i: number, run: number) => {
    const flat = flatRef.current;
    if (run !== runRef.current) return;
    if (i >= flat.length) { stop(); return; }

    const mode = voiceLangRef.current;
    const rawSentence = flat[i] || '';
    const cleanText = speakable(rawSentence);
    if (!cleanText) {
      void playFrom(i + 1, run);
      return;
    }

    activeIdxRef.current = i;
    setActiveIndex(i);
    setStatus('loading');
    cancelBrowserSpeech();

    try {
      const src = await fetchAudio(i, mode);
      if (run !== runRef.current) return;
      if (!src) {
        void playFrom(i + 1, run);
        return;
      }

      // Prefetch next two sentences for seamless reading
      fetchAudio(i + 1, mode).catch(() => {});
      fetchAudio(i + 2, mode).catch(() => {});

      const audio = audioRef.current!;
      audio.onended = () => { void playFrom(i + 1, run); };
      audio.onerror = () => {
        if (run === runRef.current) {
          speakWithBrowserFallback(cleanText, mode, i, run, () => void playFrom(i + 1, run));
        }
      };
      audio.src = src;
      audio.playbackRate = rateRef.current;
      try {
        await audio.play();
        if (run === runRef.current) setStatus('playing');
      } catch {
        if (run === runRef.current) {
          setError('Browser blocked audio. Tap play again.');
          stop();
        }
      }
    } catch {
      if (run !== runRef.current) return;
      // Instant free browser Web Speech fallback if server TTS is unavailable
      speakWithBrowserFallback(cleanText, mode, i, run, () => void playFrom(i + 1, run));
    }
  }, [cancelBrowserSpeech, fetchAudio, speakWithBrowserFallback, stop]);

  /** Start reading `sentences` from index `from`. Must be called from a click handler (mobile autoplay rules). */
  const play = useCallback((sentences: string[], from = 0) => {
    if (!audioRef.current) audioRef.current = new Audio();
    const changed = flatRef.current !== sentences;
    if (changed) { cacheRef.current.clear(); flatRef.current = sentences; }
    setError(null);
    const run = ++runRef.current;
    audioRef.current.pause();
    cancelBrowserSpeech();
    void playFrom(from, run);
  }, [cancelBrowserSpeech, playFrom]);

  const pause = useCallback(() => {
    if (usingBrowserSpeechRef.current && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.pause();
    } else {
      audioRef.current?.pause();
    }
    setStatus('paused');
  }, []);

  const resume = useCallback(() => {
    if (usingBrowserSpeechRef.current && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.resume();
      setStatus('playing');
      return;
    }
    const a = audioRef.current;
    if (!a) return;
    a.play().then(() => setStatus('playing')).catch(() => setError('Browser blocked audio. Tap play again.'));
  }, []);

  const jump = useCallback((delta: number) => {
    const next = Math.min(Math.max(activeIdxRef.current + delta, 0), flatRef.current.length - 1);
    play(flatRef.current, next);
  }, [play]);

  const setRate = useCallback((r: number) => {
    rateRef.current = r;
    setRateState(r);
    if (audioRef.current) audioRef.current.playbackRate = r;
  }, []);

  const setVoiceLang = useCallback((nextMode: VoiceMode) => {
    voiceLangRef.current = nextMode;
    setVoiceLangState(nextMode);
    if (activeIdxRef.current >= 0 && flatRef.current.length > 0 && status !== 'idle') {
      play(flatRef.current, activeIdxRef.current);
    }
  }, [play, status]);

  useEffect(() => () => {
    runRef.current++;
    const a = audioRef.current;
    if (a) { a.onended = null; a.pause(); }
    cancelBrowserSpeech();
  }, [cancelBrowserSpeech]);

  return {
    status,
    activeIndex,
    error,
    rate,
    voiceLang,
    setRate,
    setVoiceLang,
    play,
    pause,
    resume,
    stop,
    jump,
    dismissError: () => setError(null),
  };
}

export type ReadAloud = ReturnType<typeof useReadAloud>;
