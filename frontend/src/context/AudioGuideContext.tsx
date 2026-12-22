import React, { createContext, useContext, useState, useRef } from 'react';
import { cleanTextForSpeech, synthesizeElevenLabsUrl } from '../services/voiceTts';

interface AudioGuideContextType {
  isPlaying: boolean;
  currentTitle: string;
  currentText: string;
  progress: number;
  playAudio: (title: string, text: string, langCode?: string) => void;
  pauseAudio: () => void;
  resumeAudio: () => void;
  stopAudio: () => void;
}

const AudioGuideContext = createContext<AudioGuideContextType | undefined>(undefined);

export const AudioGuideProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTitle, setCurrentTitle] = useState('');
  const [currentText, setCurrentText] = useState('');
  const [progress, setProgress] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const progressIntervalRef = useRef<number | null>(null);
  const playRequestIdRef = useRef(0);

  const clearTimersAndAudio = () => {
    if (progressIntervalRef.current !== null) {
      window.clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const stopAudio = () => {
    playRequestIdRef.current += 1;
    clearTimersAndAudio();
    setIsPlaying(false);
    setProgress(0);
    setCurrentTitle('');
    setCurrentText('');
  };

  const playAudio = (title: string, text: string, langCode: string = 'en') => {
    clearTimersAndAudio();
    const requestId = ++playRequestIdRef.current;

    setCurrentTitle(title);
    setCurrentText(text);
    setProgress(0);
    setIsPlaying(true);

    const cleanSpeechText = cleanTextForSpeech(text);

    void (async () => {
      const elevenLabsUrl = await synthesizeElevenLabsUrl(cleanSpeechText);
      if (playRequestIdRef.current !== requestId) {
        if (elevenLabsUrl) URL.revokeObjectURL(elevenLabsUrl);
        return;
      }

      if (elevenLabsUrl) {
        blobUrlRef.current = elevenLabsUrl;
        const audio = new Audio(elevenLabsUrl);
        audioRef.current = audio;

        audio.ontimeupdate = () => {
          if (audio.duration && Number.isFinite(audio.duration)) {
            setProgress(Math.min(100, Math.round((audio.currentTime / audio.duration) * 100)));
          }
        };
        audio.onended = () => {
          setIsPlaying(false);
          setProgress(100);
        };
        audio.onerror = () => {
          setIsPlaying(false);
        };

        await audio.play().catch(() => setIsPlaying(false));
        return;
      }

      // Fallback to browser SpeechSynthesis if ElevenLabs API key is not configured
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(cleanSpeechText);
        utterance.rate = 0.95;
        utterance.pitch = 1.0;

        const langMap: Record<string, string> = {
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

        utterance.lang = langMap[langCode] || 'en-US';
        const voices = window.speechSynthesis.getVoices();
        const matchedVoice = voices.find((v) => v.lang.startsWith(langCode));
        if (matchedVoice) {
          utterance.voice = matchedVoice;
        }

        utterance.onend = () => {
          setIsPlaying(false);
          setProgress(100);
        };
        utterance.onerror = () => {
          setIsPlaying(false);
        };

        window.speechSynthesis.speak(utterance);

        const estimatedDurationMs = Math.max(1500, (cleanSpeechText.split(' ').length / 2.5) * 1000);
        const startTime = Date.now();
        progressIntervalRef.current = window.setInterval(() => {
          const elapsed = Date.now() - startTime;
          const p = Math.min(100, Math.round((elapsed / estimatedDurationMs) * 100));
          setProgress(p);
          if (p >= 100 && progressIntervalRef.current !== null) {
            window.clearInterval(progressIntervalRef.current);
            progressIntervalRef.current = null;
          }
        }, 200);
      } else {
        setIsPlaying(false);
      }
    })();
  };

  const pauseAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.pause();
    }
    setIsPlaying(false);
  };

  const resumeAudio = () => {
    if (audioRef.current) {
      void audioRef.current.play();
    } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.resume();
    }
    setIsPlaying(true);
  };

  return (
    <AudioGuideContext.Provider
      value={{ isPlaying, currentTitle, currentText, progress, playAudio, pauseAudio, resumeAudio, stopAudio }}
    >
      {children}
    </AudioGuideContext.Provider>
  );
};

export const useAudioGuide = () => {
  const context = useContext(AudioGuideContext);
  if (!context) throw new Error('useAudioGuide must be used within an AudioGuideProvider');
  return context;
};
