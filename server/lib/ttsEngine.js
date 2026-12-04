import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const HAS_KANNADA = /[\u0C80-\u0CFF]/;
// Exclude Devanagari danda (U+0964 ।) and double-danda (U+0965 ॥), which also punctuate Kannada verses
const HAS_DEVANAGARI = /[\u0900-\u0963\u0966-\u097F]/;
const HAS_LATIN = /[A-Za-z]/;

export const TTS_VOICES = {
  kn: { edgeVoice: 'kn-IN-SapnaNeural', sarvamCode: 'kn-IN' },
  sa: { edgeVoice: 'hi-IN-SwaraNeural', sarvamCode: 'hi-IN' },
  en: { edgeVoice: 'en-IN-NeerjaNeural', sarvamCode: 'en-IN' },
};

/**
 * Determine the best speech synthesis language ('kn' | 'sa' | 'en') from request + script.
 * Ensures Kannada-script Sanskrit is never sent to a Hindi-only voice (which ignores Kannada Unicode).
 */
export function resolveSpeechLanguage(text, requested = 'auto') {
  const s = String(text || '');
  const hasKn = HAS_KANNADA.test(s);
  const hasSa = HAS_DEVANAGARI.test(s);
  const hasEn = HAS_LATIN.test(s);

  if (requested === 'sa') {
    // Devanagari text uses Sanskrit/Hindi voice; Kannada-script Sanskrit falls back to Kannada voice so syllables are spoken.
    return hasKn && !hasSa ? 'kn' : 'sa';
  }
  if (requested === 'kn') {
    return !hasKn && hasSa ? 'sa' : 'kn';
  }
  if (requested === 'en') {
    if (hasKn) return 'kn';
    if (hasSa) return 'sa';
    return 'en';
  }

  // 'auto' mode: match script per sentence
  if (hasSa && !hasKn) return 'sa';
  if (hasKn) return 'kn';
  if (hasEn) return 'en';
  return 'kn';
}

function escapeXmlForSsml(raw) {
  return String(raw || '')
    .replace(/[।॥]+/g, '.')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .trim();
}

async function synthesizeWithEdgeTts(text, voiceName) {
  const safeText = escapeXmlForSsml(text);
  const tts = new MsEdgeTTS({ connectionTimeoutMs: 12000, synthesisTimeoutMs: 25000 });
  try {
    await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(safeText);
    const chunks = [];
    await new Promise((resolve, reject) => {
      audioStream.on('data', (chunk) => chunks.push(chunk));
      audioStream.on('end', resolve);
      audioStream.on('error', reject);
    });
    const buffer = Buffer.concat(chunks);
    if (!buffer.length) throw new Error('Edge TTS returned empty audio');
    return buffer.toString('base64');
  } finally {
    try {
      tts.close();
    } catch {
      // ignore close errors
    }
  }
}

async function synthesizeWithSarvam(text, targetLanguageCode, speaker = 'anushka') {
  const apiKey = process.env.SARVAM_API_KEY?.trim();
  if (!apiKey) return null;

  const response = await fetch('https://api.sarvam.ai/text-to-speech', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-subscription-key': apiKey,
    },
    body: JSON.stringify({
      inputs: [String(text)],
      target_language_code: targetLanguageCode,
      speaker,
      model: 'bulbul:v2',
      pace: 1.0,
      speech_sample_rate: 22050,
      output_audio_codec: 'mp3',
    }),
  });

  if (!response.ok) return null;
  const payload = await response.json();
  if (!payload?.audios?.length) return null;
  return payload.audios[0];
}

/**
 * Synthesize speech using Sarvam AI if configured, otherwise free Microsoft Edge Neural TTS
 * across Kannada (kn-IN-SapnaNeural), Sanskrit (hi-IN-SwaraNeural), and English (en-IN-NeerjaNeural).
 */
export async function synthesizeSpeech(text, requestedLanguage = 'auto', speaker = 'anushka') {
  const langKey = resolveSpeechLanguage(text, requestedLanguage);
  const profile = TTS_VOICES[langKey] || TTS_VOICES.kn;

  // 1. Optional Sarvam AI (if user explicitly adds SARVAM_API_KEY in .env)
  try {
    const sarvamAudio = await synthesizeWithSarvam(text, profile.sarvamCode, speaker);
    if (sarvamAudio) {
      return {
        audios: [sarvamAudio],
        provider: 'sarvam',
        voice: speaker,
        language: langKey,
      };
    }
  } catch {
    // Fall through to free Edge Neural TTS
  }

  // 2. Free Microsoft Edge Neural TTS (₹0, no API key needed)
  const edgeBase64 = await synthesizeWithEdgeTts(text, profile.edgeVoice);
  return {
    audios: [edgeBase64],
    provider: 'edge-tts',
    voice: profile.edgeVoice,
    language: langKey,
  };
}
