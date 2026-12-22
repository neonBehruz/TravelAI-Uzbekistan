export const ELEVENLABS_VOICE_ID = 'JBFqnCBsd6RMkjVDRZzb';

const isLocalhost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string) ||
  (isLocalhost ? 'http://localhost:5050/api' : '/api');

const SPEECH_LANG_MAP: Record<string, string> = {
  en: 'en-US',
  uz: 'uz-UZ',
  ru: 'ru-RU',
  tr: 'tr-TR',
  de: 'de-DE',
  fr: 'fr-FR',
  es: 'es-ES',
  zh: 'zh-CN',
  ja: 'ja-JP',
  ko: 'ko-KR'
};

export function cleanTextForSpeech(text: string): string {
  return text
    .replace(/#{1,6}\s+/g, '')
    .replace(/\*\*\*([^*]+)\*\*\*/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*/g, '')
    .trim();
}

export async function synthesizeElevenLabsUrl(text: string): Promise<string | null> {
  const cleaned = cleanTextForSpeech(text);
  if (!cleaned) return null;

  try {
    const res = await fetch(`${API_BASE_URL}/voice/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: cleaned, voiceId: ELEVENLABS_VOICE_ID })
    });
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!blob || blob.size === 0) return null;
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

let activeShortAudio: HTMLAudioElement | null = null;
let activeShortBlobUrl: string | null = null;

export function stopShortSpeech() {
  if (activeShortAudio) {
    activeShortAudio.pause();
    activeShortAudio = null;
  }
  if (activeShortBlobUrl) {
    URL.revokeObjectURL(activeShortBlobUrl);
    activeShortBlobUrl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export async function speakTextUnified(text: string, langCode: string = 'uz'): Promise<void> {
  stopShortSpeech();
  const cleaned = cleanTextForSpeech(text);
  if (!cleaned) return;

  const url = await synthesizeElevenLabsUrl(cleaned);
  if (url) {
    activeShortBlobUrl = url;
    const audio = new Audio(url);
    activeShortAudio = audio;
    audio.onended = () => stopShortSpeech();
    audio.onerror = () => stopShortSpeech();
    await audio.play().catch(() => stopShortSpeech());
    return;
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    const utterance = new SpeechSynthesisUtterance(cleaned);
    utterance.lang = SPEECH_LANG_MAP[langCode] || 'en-US';
    utterance.rate = 0.95;
    utterance.pitch = 1.0;
    const voices = window.speechSynthesis.getVoices();
    const matched = voices.find(v => v.lang.startsWith(langCode));
    if (matched) utterance.voice = matched;
    window.speechSynthesis.speak(utterance);
  }
}
