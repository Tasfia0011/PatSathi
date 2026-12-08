import type { LanguageCode } from '../types';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function isTtsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

export function isSttSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export function cleanTextForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[*_`#>~]/g, ' ')
    .replace(/\[(.*?)\]\(.*?\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function pickVoiceForLang(voices: SpeechSynthesisVoice[], lang: LanguageCode): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;
  if (lang === 'bn') {
    return (
      voices.find((v) => v.lang.toLowerCase() === 'bn-bd') ??
      voices.find((v) => v.lang.toLowerCase() === 'bn-in') ??
      voices.find((v) => v.lang.toLowerCase().startsWith('bn')) ??
      null
    );
  }
  return (
    voices.find((v) => v.lang.toLowerCase() === 'en-us') ??
    voices.find((v) => v.lang.toLowerCase() === 'en-gb') ??
    voices.find((v) => v.lang.toLowerCase().startsWith('en')) ??
    null
  );
}

export function stopSpeaking(): void {
  if (!isTtsSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore speech synthesis cancellation errors
  }
}

export function speakText(
  text: string,
  lang: LanguageCode,
  callbacks?: {
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  },
): boolean {
  if (!isTtsSupported()) {
    callbacks?.onError?.();
    return false;
  }

  const cleaned = cleanTextForSpeech(text);
  if (!cleaned) {
    callbacks?.onEnd?.();
    return false;
  }

  stopSpeaking();

  const utterance = new SpeechSynthesisUtterance(cleaned);
  utterance.lang = lang === 'bn' ? 'bn-BD' : 'en-US';
  utterance.rate = lang === 'bn' ? 0.96 : 1;
  utterance.pitch = 1;

  const speakWithResolvedVoice = () => {
    const voices = window.speechSynthesis.getVoices();
    const matchedVoice = pickVoiceForLang(voices, lang);
    if (matchedVoice) {
      utterance.voice = matchedVoice;
      utterance.lang = matchedVoice.lang;
    }
    utterance.onstart = () => callbacks?.onStart?.();
    utterance.onend = () => callbacks?.onEnd?.();
    utterance.onerror = () => callbacks?.onError?.();
    window.speechSynthesis.speak(utterance);
  };

  const existingVoices = window.speechSynthesis.getVoices();
  if (existingVoices.length > 0) {
    speakWithResolvedVoice();
  } else {
    let spoken = false;
    const handleVoices = () => {
      if (spoken) return;
      spoken = true;
      window.speechSynthesis.removeEventListener?.('voiceschanged', handleVoices);
      speakWithResolvedVoice();
    };
    window.speechSynthesis.addEventListener?.('voiceschanged', handleVoices);
    // Fallback timeout if browser doesn't fire voiceschanged
    window.setTimeout(() => {
      if (!spoken) {
        spoken = true;
        window.speechSynthesis.removeEventListener?.('voiceschanged', handleVoices);
        speakWithResolvedVoice();
      }
    }, 150);
  }

  return true;
}

export function startVoiceRecognition(
  lang: LanguageCode,
  callbacks: {
    onResult: (transcript: string, isFinal: boolean) => void;
    onError: (errorCode: string) => void;
    onEnd: () => void;
  },
): (() => void) | null {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) {
    callbacks.onError('unsupported');
    return null;
  }

  const recognition = new Ctor();
  recognition.lang = lang === 'bn' ? 'bn-BD' : 'en-US';
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;

  recognition.onresult = (event) => {
    let transcript = '';
    let isFinal = false;
    for (let i = 0; i < event.results.length; i++) {
      const result = event.results[i];
      transcript += result[0]?.transcript ?? '';
      if (result.isFinal) isFinal = true;
    }
    callbacks.onResult(transcript.trim(), isFinal);
  };

  recognition.onerror = (event) => {
    callbacks.onError(event.error || 'unknown');
  };

  recognition.onend = () => {
    callbacks.onEnd();
  };

  try {
    recognition.start();
    return () => {
      try {
        recognition.stop();
      } catch {
        // ignore stop errors
      }
    };
  } catch {
    callbacks.onError('start_failed');
    return null;
  }
}
