import { useCallback, useEffect, useRef, useState } from 'react';

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface BrowserSpeechRecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionResultList {
  readonly length: number;
  [index: number]: BrowserSpeechRecognitionResult;
}

interface BrowserSpeechRecognitionEvent {
  readonly resultIndex: number;
  readonly results: BrowserSpeechRecognitionResultList;
}

interface BrowserSpeechRecognitionErrorEvent {
  readonly error: string;
  readonly message?: string;
}

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

interface SpeechWindow extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

const VOICE_REPLY_KEY = 'cymbalmart-voice-reply-v1';

function getRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as SpeechWindow;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getRecognitionConstructor() !== null;
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

function normalizeForSpeech(text: string): string {
  return text
    .replace(/·/g, ', ')
    .replace(/×/g, ' by ')
    .replace(/\s+/g, ' ')
    .trim();
}

function mapRecognitionError(errorCode: string): string {
  switch (errorCode) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone access was blocked. Allow microphone permission or type your request below.';
    case 'audio-capture':
      return 'No microphone was detected. Connect a microphone or type your request below.';
    case 'no-speech':
      return 'No speech was heard. Tap the mic to try again, or type your request below.';
    case 'network':
      return 'Voice recognition needs an active connection in this browser. You can type your request below.';
    case 'aborted':
      return '';
    default:
      return 'Voice input encountered an issue. You can continue by typing your request below.';
  }
}

export interface UseVoiceControlOptions {
  onFinalTranscript: (transcript: string) => void;
}

export function useVoiceControl({ onFinalTranscript }: UseVoiceControlOptions) {
  const recognitionSupported = isSpeechRecognitionSupported();
  const synthesisSupported = isSpeechSynthesisSupported();

  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceReplyEnabled, setVoiceReplyEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(VOICE_REPLY_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const onFinalRef = useRef(onFinalTranscript);
  onFinalRef.current = onFinalTranscript;

  useEffect(() => {
    try {
      window.localStorage.setItem(VOICE_REPLY_KEY, String(voiceReplyEnabled));
    } catch {
      // Ignore storage quota errors
    }
  }, [voiceReplyEnabled]);

  const stopSpeaking = useCallback(() => {
    if (isSpeechSynthesisSupported()) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setSpeakingMessageId(null);
  }, []);

  const speak = useCallback(
    (text: string, messageId?: string) => {
      if (!isSpeechSynthesisSupported() || !text.trim()) return;
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(normalizeForSpeech(text));
        utterance.lang = 'en-US';
        utterance.rate = 1.0;
        utterance.pitch = 1.0;

        const voices = window.speechSynthesis.getVoices();
        const preferredVoice =
          voices.find((v) => v.lang.startsWith('en-US') && !v.localService) ??
          voices.find((v) => v.lang.startsWith('en-US')) ??
          voices.find((v) => v.lang.startsWith('en'));
        if (preferredVoice) {
          utterance.voice = preferredVoice;
        }

        utterance.onstart = () => {
          setIsSpeaking(true);
          setSpeakingMessageId(messageId ?? null);
        };
        utterance.onend = () => {
          setIsSpeaking(false);
          setSpeakingMessageId(null);
        };
        utterance.onerror = () => {
          setIsSpeaking(false);
          setSpeakingMessageId(null);
        };

        window.speechSynthesis.speak(utterance);
      } catch {
        setIsSpeaking(false);
        setSpeakingMessageId(null);
      }
    },
    []
  );

  const stopListening = useCallback(() => {
    const active = recognitionRef.current;
    if (active) {
      try {
        active.stop();
      } catch {
        // Ignore if already stopped
      }
    }
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  const startListening = useCallback(() => {
    setVoiceError(null);
    const RecognitionCtor = getRecognitionConstructor();
    if (!RecognitionCtor) {
      setVoiceError('Voice input is not supported in this browser. Type your request below instead.');
      return;
    }

    stopSpeaking();

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors
      }
    }

    try {
      const recognition = new RecognitionCtor();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      let finalCaptured = '';

      recognition.onstart = () => {
        setIsListening(true);
        setInterimTranscript('');
        setVoiceError(null);
      };

      recognition.onresult = (event: BrowserSpeechRecognitionEvent) => {
        let interim = '';
        let finalChunk = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          const text = result[0]?.transcript ?? '';
          if (result.isFinal) {
            finalChunk += text;
          } else {
            interim += text;
          }
        }
        if (finalChunk.trim()) {
          finalCaptured = `${finalCaptured} ${finalChunk}`.trim();
        }
        setInterimTranscript(interim.trim() || finalCaptured);
      };

      recognition.onerror = (event: BrowserSpeechRecognitionErrorEvent) => {
        const message = mapRecognitionError(event.error);
        if (message) setVoiceError(message);
        setIsListening(false);
        setInterimTranscript('');
      };

      recognition.onend = () => {
        setIsListening(false);
        const committed = finalCaptured.trim();
        setInterimTranscript('');
        recognitionRef.current = null;
        if (committed) {
          onFinalRef.current(committed);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceError('Could not start voice input. You can type your request below instead.');
    }
  }, [stopSpeaking]);

  const toggleVoiceReply = useCallback(() => {
    setVoiceReplyEnabled((prev) => {
      const next = !prev;
      if (!next) stopSpeaking();
      return next;
    });
  }, [stopSpeaking]);

  const clearVoiceError = useCallback(() => {
    setVoiceError(null);
  }, []);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup errors
        }
        recognitionRef.current = null;
      }
      if (isSpeechSynthesisSupported()) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  return {
    recognitionSupported,
    synthesisSupported,
    isListening,
    isSpeaking,
    speakingMessageId,
    interimTranscript,
    voiceError,
    voiceReplyEnabled,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
    toggleVoiceReply,
    clearVoiceError,
  };
}
