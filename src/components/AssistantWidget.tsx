import { useEffect, useRef, useState } from 'react';
import {
  Check,
  MessageSquare,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ASSISTANT_QUICK_PROMPTS, AssistantAction, AssistantChatMessage } from '../lib/assistantEngine';
import { formatCurrency } from '../lib/plannerAgent';
import { useVoiceControl } from '../lib/voiceControl';

interface AssistantWidgetProps {
  messages: AssistantChatMessage[];
  onSendMessage: (text: string) => void;
  onAddItem: (itemId: string) => void;
  onAction: (action: AssistantAction['type']) => void;
  onClearChat: () => void;
}

export function AssistantWidget({
  messages,
  onSendMessage,
  onAddItem,
  onAction,
  onClearChat,
}: AssistantWidgetProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [addedItemId, setAddedItemId] = useState<string | null>(null);
  const [shouldSpeakNextReply, setShouldSpeakNextReply] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastSpokenIdRef = useRef<string | null>(messages[messages.length - 1]?.id ?? null);

  const voice = useVoiceControl({
    onFinalTranscript: (transcript) => {
      setShouldSpeakNextReply(true);
      onSendMessage(transcript);
      setInput('');
    },
  });

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
      if (!voice.isListening) {
        window.setTimeout(() => inputRef.current?.focus(), 60);
      }
    }
  }, [open, messages.length, voice.isListening]);

  // Read newly arrived assistant replies aloud when voice mode is active or after a voice prompt.
  useEffect(() => {
    const latest = messages[messages.length - 1];
    if (!latest || latest.id === lastSpokenIdRef.current) return;
    if (latest.role !== 'assistant') return;

    lastSpokenIdRef.current = latest.id;

    if (messages.length > 1 && voice.synthesisSupported && (voice.voiceReplyEnabled || shouldSpeakNextReply)) {
      voice.speak(latest.text, latest.id);
    }
    if (shouldSpeakNextReply) {
      setShouldSpeakNextReply(false);
    }
  }, [messages, voice.synthesisSupported, voice.voiceReplyEnabled, voice.speak, shouldSpeakNextReply]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        voice.stopListening();
        voice.stopSpeaking();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, voice.stopListening, voice.stopSpeaking]);

  const handleClose = () => {
    voice.stopListening();
    voice.stopSpeaking();
    setOpen(false);
  };

  const handleOpenWithVoice = () => {
    setOpen(true);
    window.setTimeout(() => {
      voice.startListening();
    }, 80);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    voice.clearVoiceError();
    onSendMessage(trimmed);
    setInput('');
  };

  const handleMicToggle = () => {
    if (voice.isListening) {
      voice.stopListening();
    } else {
      voice.startListening();
    }
  };

  const handleAdd = (itemId: string) => {
    onAddItem(itemId);
    setAddedItemId(itemId);
    window.setTimeout(() => {
      setAddedItemId((curr) => (curr === itemId ? null : curr));
    }, 1200);
  };

  return (
    <>
      {/* Floating compact trigger with optional one-tap hands-free voice launch */}
      {!open && (
        <div className="fixed bottom-5 right-5 z-40 inline-flex items-center bg-pine text-white rounded-full shadow-lg overflow-hidden">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open Shopping Assistant"
            className="inline-flex items-center gap-2 pl-4 pr-3 py-2.5 text-sm font-medium hover:bg-pine-dark transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80"
          >
            <MessageSquare className="w-4 h-4" strokeWidth={1.75} />
            <span>Shopping Assistant</span>
          </button>
          <span className="h-5 w-px bg-white/25" aria-hidden="true" />
          <button
            type="button"
            onClick={handleOpenWithVoice}
            title={voice.recognitionSupported ? 'Talk to Shopping Assistant' : 'Open assistant (text fallback)'}
            aria-label={voice.recognitionSupported ? 'Start voice command with Shopping Assistant' : 'Open Shopping Assistant with text fallback'}
            className="px-3.5 py-2.5 hover:bg-pine-dark transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80"
          >
            <Mic className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>
      )}

      {/* Docked Chat Panel */}
      {open && (
        <aside
          role="dialog"
          aria-label="Shopping Assistant"
          className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-[400px] h-[560px] max-h-[84vh] z-50 bg-surface border border-hairline rounded-xl shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3.5 bg-canvas border-b border-hairline flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-base font-semibold text-ink leading-tight">
                Shopping Assistant
              </h2>
              <p className="text-[11px] text-slate-muted">
                Voice &amp; text helper · No API key required
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {voice.synthesisSupported && (
                <button
                  type="button"
                  onClick={voice.toggleVoiceReply}
                  title={voice.voiceReplyEnabled ? 'Mute spoken replies' : 'Read replies aloud'}
                  aria-label={voice.voiceReplyEnabled ? 'Mute spoken replies' : 'Read replies aloud'}
                  aria-pressed={voice.voiceReplyEnabled}
                  className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                    voice.voiceReplyEnabled
                      ? 'bg-pine-soft text-pine'
                      : 'text-slate-muted hover:text-ink hover:bg-mist'
                  }`}
                >
                  {voice.voiceReplyEnabled ? (
                    <Volume2 className="w-4 h-4" strokeWidth={1.75} />
                  ) : (
                    <VolumeX className="w-4 h-4" strokeWidth={1.75} />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  voice.stopSpeaking();
                  onClearChat();
                }}
                title="Clear conversation"
                aria-label="Clear conversation"
                className="p-1.5 text-slate-muted hover:text-ink hover:bg-mist rounded-md transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close Shopping Assistant"
                className="p-1.5 text-slate-muted hover:text-ink hover:bg-mist rounded-md transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 bg-surface">
            {messages.map((msg) => {
              const isThisSpeaking = voice.speakingMessageId === msg.id;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-pine text-white'
                        : 'bg-mist/80 text-ink border border-hairline/70'
                    }`}
                  >
                    <p>{msg.text}</p>

                    {/* Inline suggested items with real Add-to-Bag actions */}
                    {msg.suggestedItems && msg.suggestedItems.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {msg.suggestedItems.map((item) => {
                          const justAdded = addedItemId === item.id;
                          return (
                            <div
                              key={item.id}
                              className="bg-surface border border-hairline rounded-md px-3 py-2 flex items-center justify-between gap-2.5"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-ink truncate">
                                  {item.name}
                                </p>
                                <p className="text-[11px] text-slate-muted tabular-nums">
                                  {item.unitSize} · {formatCurrency(item.price)}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleAdd(item.id)}
                                className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                  justAdded
                                    ? 'bg-pine-soft text-pine border-pine/30'
                                    : 'bg-canvas text-ink border-hairline hover:bg-pine hover:text-white hover:border-pine'
                                }`}
                              >
                                {justAdded ? (
                                  <span className="inline-flex items-center gap-1">
                                    <Check className="w-3 h-3" />
                                    Added
                                  </span>
                                ) : (
                                  'Add'
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Quick navigation / action links */}
                    {msg.actions && msg.actions.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {msg.actions.map((action) => (
                          <button
                            key={`${msg.id}-${action.type}-${action.label}`}
                            type="button"
                            onClick={() => {
                              onAction(action.type);
                              if (
                                action.type === 'open_bag' ||
                                action.type === 'go_catalog' ||
                                action.type === 'go_checklist' ||
                                action.type === 'go_planner' ||
                                action.type === 'go_review' ||
                                action.type === 'go_checkout'
                              ) {
                                handleClose();
                              }
                            }}
                            className="text-xs font-medium text-pine hover:text-pine-dark underline underline-offset-4 cursor-pointer whitespace-nowrap"
                          >
                            {action.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-1 px-1">
                    <span className="text-[10px] text-slate-muted tabular-nums">
                      {msg.role === 'user' ? 'You' : 'Assistant'} · {msg.timestamp}
                    </span>
                    {msg.role === 'assistant' && voice.synthesisSupported && (
                      <button
                        type="button"
                        onClick={() =>
                          isThisSpeaking ? voice.stopSpeaking() : voice.speak(msg.text, msg.id)
                        }
                        aria-label={isThisSpeaking ? 'Stop speaking' : 'Listen to reply'}
                        className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-muted hover:text-pine transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {isThisSpeaking ? (
                          <>
                            <Square className="w-2.5 h-2.5 fill-current" />
                            <span>Stop</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3 h-3" strokeWidth={1.75} />
                            <span>Listen</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={endRef} />
          </div>

          {/* Live Voice Status / Text Fallback Notice */}
          {voice.isListening && (
            <div
              role="status"
              aria-live="polite"
              className="px-3.5 py-2 border-t border-pine/20 bg-pine-soft flex items-center justify-between gap-2 text-xs text-pine"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Mic className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                <span className="truncate font-medium">
                  {voice.interimTranscript
                    ? `“${voice.interimTranscript}”`
                    : 'Listening… speak your request'}
                </span>
              </div>
              <button
                type="button"
                onClick={voice.stopListening}
                className="px-2 py-0.5 text-[11px] font-semibold bg-surface border border-pine/30 rounded text-pine hover:bg-pine hover:text-white transition-colors shrink-0 cursor-pointer whitespace-nowrap"
              >
                Stop
              </button>
            </div>
          )}

          {!voice.isListening && voice.voiceError && (
            <div
              role="alert"
              className="px-3.5 py-2 border-t border-hairline bg-amber-50 flex items-start justify-between gap-2 text-[11px] text-amber-900"
            >
              <span className="leading-snug">{voice.voiceError}</span>
              <button
                type="button"
                onClick={() => {
                  voice.clearVoiceError();
                  inputRef.current?.focus();
                }}
                aria-label="Dismiss voice notice"
                className="text-amber-800 hover:text-ink shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {!voice.isListening && !voice.voiceError && !voice.recognitionSupported && (
            <div className="px-3.5 py-1.5 border-t border-hairline bg-mist/60 text-[11px] text-slate-muted">
              Voice input is unavailable in this browser — type below instead.
            </div>
          )}

          {/* Quick Prompt Bar */}
          <div className="px-3 pt-2.5 pb-1.5 border-t border-hairline bg-canvas flex gap-1.5 overflow-x-auto">
            {ASSISTANT_QUICK_PROMPTS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => onSendMessage(chip)}
                className="px-2.5 py-1 text-[11px] font-medium text-ink bg-surface border border-hairline hover:border-pine/50 rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Input Composer with Mic + Manual Text Fallback */}
          <form onSubmit={handleSubmit} className="p-3 bg-canvas flex items-center gap-2">
            <label htmlFor="shopping-assistant-input" className="sr-only">
              Ask Shopping Assistant
            </label>
            <button
              type="button"
              onClick={handleMicToggle}
              aria-label={voice.isListening ? 'Stop voice input' : 'Start voice input'}
              aria-pressed={voice.isListening}
              title={
                voice.isListening
                  ? 'Stop listening'
                  : voice.recognitionSupported
                  ? 'Speak your request'
                  : 'Voice input unavailable — use text input'
              }
              className={`p-2.5 rounded-md border transition-colors cursor-pointer shrink-0 ${
                voice.isListening
                  ? 'bg-pine text-white border-pine'
                  : voice.recognitionSupported
                  ? 'bg-surface text-ink border-hairline hover:border-pine hover:text-pine'
                  : 'bg-mist/70 text-slate-muted border-hairline'
              }`}
            >
              {voice.isListening ? (
                <MicOff className="w-4 h-4" strokeWidth={1.75} />
              ) : (
                <Mic className="w-4 h-4" strokeWidth={1.75} />
              )}
            </button>
            <input
              ref={inputRef}
              id="shopping-assistant-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                voice.isListening
                  ? 'Listening… or type here'
                  : 'Speak or type a request...'
              }
              className="flex-1 min-w-0 px-3 py-2 text-sm bg-surface border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-pine/40"
            />
            <button
              type="submit"
              aria-label="Send message"
              disabled={!input.trim()}
              className="p-2.5 text-white bg-pine hover:bg-pine-dark disabled:opacity-45 rounded-md transition-colors cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
