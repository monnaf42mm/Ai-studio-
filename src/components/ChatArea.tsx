import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Play,
  Pause,
  Copy,
  Check,
  ShieldAlert,
  Terminal,
  Trash2,
  Download,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import { marked } from 'marked';
import { ChatMessage, LanguageMode } from '../types';

interface ChatAreaProps {
  messages: ChatMessage[];
  onSendMessage: (text: string) => Promise<void>;
  isLoading: boolean;
  ttsEnabled: boolean;
  languageMode: LanguageMode;
  onClearChat: () => void;
}

export const ChatArea: React.FC<ChatAreaProps> = ({
  messages,
  onSendMessage,
  isLoading,
  ttsEnabled,
  languageMode,
  onClearChat,
}) => {
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const micStreamRef = useRef<MediaStream | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  useEffect(() => {
    return () => {
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const blobToBase64 = (blob: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        const base64 = result.split(',')[1] || '';
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });

  const toggleVoiceRecording = async () => {
    setMicError(null);

    if (isRecording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMicError('Voice recording is not supported in this browser. Please type your query.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      audioChunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : 'audio/mp4';

      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        micStreamRef.current = null;

        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        if (audioBlob.size < 200) return;

        setIsTranscribing(true);
        try {
          const base64Audio = await blobToBase64(audioBlob);
          const cleanMime = mimeType.split(';')[0];
          const res = await fetch('/api/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ audio: base64Audio, mimeType: cleanMime }),
          });
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || 'Transcription failed');
          }
          if (data.text) {
            setInputText((prev) => (prev ? `${prev} ${data.text}` : data.text));
          } else {
            setMicError('Could not detect speech. Please speak clearly and try again.');
          }
        } catch (err: any) {
          console.error('Transcription error:', err);
          setMicError(err?.message || 'Voice transcription failed.');
        } finally {
          setIsTranscribing(false);
        }
      };

      recorder.start();
      setIsRecording(true);
    } catch (err: any) {
      console.error('Microphone error:', err);
      setMicError('Microphone permission denied. Please allow microphone access.');
      setIsRecording(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isLoading) return;
    const query = inputText.trim();
    setInputText('');
    await onSendMessage(query);
  };

  const handleCopyMessage = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handlePlayTTS = async (msg: ChatMessage) => {
    if (playingAudioId === msg.id && audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      setPlayingAudioId(null);
      return;
    }

    try {
      if (msg.audioUrl) {
        if (!audioPlayerRef.current) {
          audioPlayerRef.current = new Audio();
        }
        audioPlayerRef.current.src = msg.audioUrl;
        audioPlayerRef.current.onended = () => setPlayingAudioId(null);
        await audioPlayerRef.current.play();
        setPlayingAudioId(msg.id);
        return;
      }

      // Fetch TTS from server
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: msg.content, voice: 'Fenrir' }),
      });
      const data = await res.json();
      if (data.audio) {
        const audioUrl = `data:audio/wav;base64,${data.audio}`;
        msg.audioUrl = audioUrl;

        if (!audioPlayerRef.current) {
          audioPlayerRef.current = new Audio();
        }
        audioPlayerRef.current.src = audioUrl;
        audioPlayerRef.current.onended = () => setPlayingAudioId(null);
        await audioPlayerRef.current.play();
        setPlayingAudioId(msg.id);
      }
    } catch (err) {
      console.error('TTS playback error:', err);
    }
  };

  const handleExportChat = () => {
    const markdownContent = messages
      .map(
        (m) =>
          `### [${m.role.toUpperCase()}] - ${m.timestamp}\n\n${m.content}\n\n---\n`
      )
      .join('\n');

    const blob = new Blob([markdownContent], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `predator_security_briefing_${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const promptChips = [
    {
      label: 'Audit SQL Injection in PHP',
      prompt: 'Explain SQL injection in PHP authentication scripts. Provide a vulnerable sample, how an attacker triggers it in a lab, and the prepared statement fix.',
    },
    {
      label: 'বাংলায় স্টিলথ এনম্যাপ স্ক্যান',
      prompt: 'এনম্যাপ (Nmap) ব্যবহার করে কীভাবে ফায়ারওয়াল ফাঁকি দিয়ে একটি টার্গেটে স্টিলথ সিন (SYN) ও ডিকয় স্ক্যান চালানো যায় বাংলায় বিস্তারিত বুঝিয়ে দাও।',
    },
    {
      label: 'OWASP Top 10: SSRF Mechanics',
      prompt: 'Provide a senior security engineer breakdown of Server-Side Request Forgery (SSRF). How does it target AWS cloud metadata (169.254.169.254) and how do we remediate it?',
    },
    {
      label: 'বাংলায় বাফার ওভারফ্লো মেকানিক্স',
      prompt: 'সি (C) প্রোগ্রামে বাফার ওভারফ্লো কীভাবে কাজ করে? স্ট্যাক মেমোরি, EIP/RIP ওভাররাইট এবং মেমোরি সেফটি (ASLR/DEP/Canary) বাংলায় ব্যাখ্যা কর।',
    },
    {
      label: 'Active Directory Kerberoasting',
      prompt: 'Explain the Kerberoasting attack mechanism against SPNs in Active Directory, detection via Event ID 4769, and encryption remediation.',
    },
  ];

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#050505]">
      {/* Top action controls bar */}
      <div className="border-b border-[#1a1a1a] bg-[#0a0a0a] px-4 py-2.5 flex items-center justify-between text-xs font-mono">
        <div className="flex items-center gap-2 text-neutral-400">
          <Terminal className="h-4 w-4 text-[#00ff41]" />
          <span>CHANNEL: <span className="text-[#00ff41]">SECURE INTEL / GEMINI 3.8</span></span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportChat}
            disabled={messages.length === 0}
            className="flex items-center gap-1 px-2.5 py-1 rounded border border-[#222] bg-[#121212] text-neutral-400 hover:text-white hover:border-[#333] transition-colors disabled:opacity-40"
            title="Export mission briefing log as Markdown"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Export Log</span>
          </button>

          <button
            onClick={onClearChat}
            className="flex items-center gap-1 px-2.5 py-1 rounded border border-[#222] bg-[#121212] text-neutral-400 hover:text-red-400 hover:border-red-500/40 transition-colors"
            title="Clear terminal buffer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Clear</span>
          </button>
        </div>
      </div>

      {/* Messages stream */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-5 font-mono text-xs">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${
                isUser ? 'items-end' : 'items-start'
              } space-y-1.5`}
            >
              {/* Message metadata header */}
              <div className="flex items-center gap-2 px-1 text-[11px] text-neutral-500">
                <span className={isUser ? 'text-cyan-400 font-bold' : 'text-[#00ff41] font-bold'}>
                  {isUser ? 'OPERATIVE' : 'PREDATOR // ADVISOR'}
                </span>
                <span>•</span>
                <span>{msg.timestamp}</span>
                {!isUser && msg.threatLevel && (
                  <>
                    <span>•</span>
                    <span className="text-red-400 font-semibold border border-red-500/40 bg-red-950/30 px-1 py-0.2 rounded text-[10px]">
                      {msg.threatLevel}
                    </span>
                  </>
                )}
              </div>

              {/* Message body container */}
              <div
                className={`relative max-w-3xl rounded-xl p-4 md:p-5 border text-neutral-200 leading-relaxed shadow-lg ${
                  isUser
                    ? 'bg-[#101920] border-cyan-500/30 shadow-[0_0_15px_rgba(0,180,216,0.08)]'
                    : 'bg-[#0b0f0b] border-[#00ff41]/35 shadow-[0_0_20px_rgba(0,255,65,0.06)]'
                }`}
              >
                {/* Content rendering */}
                {isUser ? (
                  <p className="whitespace-pre-wrap font-mono text-xs">{msg.content}</p>
                ) : (
                  <div
                    className="markdown-body max-w-none text-xs font-mono leading-relaxed"
                    dangerouslySetInnerHTML={{
                      __html: marked.parse(msg.content) as string,
                    }}
                  />
                )}

                {/* Assistant footer toolbar */}
                {!isUser && (
                  <div className="mt-4 pt-3 border-t border-[#1a1a1a] flex items-center justify-between gap-3 text-[11px] text-neutral-400">
                    <div className="flex items-center gap-2">
                      {/* Fenrir Voice Audio Briefing button */}
                      <button
                        onClick={() => handlePlayTTS(msg)}
                        className={`flex items-center gap-1.5 rounded border px-2.5 py-1 transition-all ${
                          playingAudioId === msg.id
                            ? 'border-[#00ff41] bg-[#00ff41]/20 text-[#00ff41] shadow-[0_0_10px_rgba(0,255,65,0.2)]'
                            : 'border-[#222] bg-[#121212] hover:border-[#333] hover:text-neutral-200'
                        }`}
                      >
                        {playingAudioId === msg.id ? (
                          <>
                            <Pause className="h-3 w-3 fill-current text-[#00ff41]" />
                            <span>PAUSE BRIEFING</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3 w-3 text-[#00ff41]" />
                            <span>LISTEN (FENRIR)</span>
                          </>
                        )}
                      </button>

                      {playingAudioId === msg.id && (
                        <div className="flex items-center gap-0.5">
                          <span className="h-3 w-1 bg-[#00ff41] animate-pulse rounded-full"></span>
                          <span className="h-4 w-1 bg-[#00ff41] animate-ping rounded-full"></span>
                          <span className="h-2 w-1 bg-[#00ff41] animate-pulse rounded-full"></span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleCopyMessage(msg.id, msg.content)}
                        className="flex items-center gap-1 hover:text-white transition-colors"
                        title="Copy raw markdown"
                      >
                        {copiedId === msg.id ? (
                          <Check className="h-3 w-3 text-[#00ff41]" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Loading state indicator */}
        {isLoading && (
          <div className="flex flex-col items-start space-y-1.5">
            <div className="flex items-center gap-2 px-1 text-[11px] text-neutral-500">
              <span className="text-[#00ff41] font-bold">PREDATOR // ADVISOR</span>
              <span>•</span>
              <span className="text-amber-400">ANALYZING THREAT ARCHITECTURE...</span>
            </div>
            <div className="rounded-xl border border-[#00ff41]/40 bg-[#0b0f0b] p-4 text-xs flex items-center gap-3">
              <Sparkles className="h-4 w-4 animate-spin text-[#00ff41]" />
              <span className="text-neutral-300">
                Compiling multi-vector cybersecurity intelligence...
              </span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Prompt Suggestions Chips */}
      {messages.length <= 2 && (
        <div className="border-t border-[#161616] bg-[#080808] px-4 py-2">
          <div className="text-[10px] text-neutral-500 font-mono uppercase mb-1.5 flex items-center gap-1">
            <Terminal className="h-3 w-3 text-[#00ff41]" />
            <span>Tactical Inquiry Chips (English &amp; বাংলা)</span>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {promptChips.map((chip, idx) => (
              <button
                key={idx}
                onClick={() => onSendMessage(chip.prompt)}
                className="whitespace-nowrap rounded border border-[#222] bg-[#0e0e0e] px-2.5 py-1 text-[11px] font-mono text-neutral-300 hover:border-[#00ff41]/50 hover:bg-[#00ff41]/10 hover:text-[#00ff41] transition-all"
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {micError && (
        <div className="border-t border-red-500/30 bg-red-950/30 px-4 py-1.5 font-mono text-[11px] text-red-300 flex items-center justify-between">
          <span>{micError}</span>
          <button
            type="button"
            onClick={() => setMicError(null)}
            className="text-red-400 hover:text-white ml-2"
          >
            ✕
          </button>
        </div>
      )}

      {/* Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-[#1a1a1a] bg-[#0b0b0b] p-3 md:p-4 flex items-center gap-2"
      >
        {/* STT Voice mic button */}
        <button
          type="button"
          onClick={() => void toggleVoiceRecording()}
          disabled={isTranscribing || isLoading}
          className={`flex h-10 w-10 items-center justify-center rounded-lg border transition-all shrink-0 ${
            isRecording
              ? 'border-red-500 bg-red-950/60 text-red-400 shadow-[0_0_15px_rgba(239,68,68,0.5)] animate-pulse'
              : isTranscribing
              ? 'border-amber-500 bg-amber-950/40 text-amber-400'
              : 'border-[#222] bg-[#141414] text-neutral-400 hover:border-[#00ff41]/60 hover:text-[#00ff41]'
          }`}
          title={
            isRecording
              ? 'Recording... Click again to transcribe'
              : isTranscribing
              ? 'Transcribing speech...'
              : 'Voice-to-Text Input (English / বাংলা)'
          }
        >
          {isRecording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </button>

        {/* Input box */}
        <div className="relative flex-1 min-w-0">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={
              isRecording
                ? 'Recording voice... Tap mic again to convert to text'
                : isTranscribing
                ? 'Transcribing spoken audio...'
                : languageMode === 'bn'
                ? 'সাইবার সিকিউরিটি বা পেনিট্রেশন টেস্টিং প্রশ্ন লিখুন...'
                : 'Transmit pentesting query, exploit review, or defense inquiry...'
            }
            className="w-full rounded-lg border border-[#222] bg-[#070707] px-3 sm:px-4 py-2.5 font-mono text-xs text-neutral-200 placeholder:text-neutral-600 focus:border-[#00ff41]/70 focus:outline-none focus:ring-1 focus:ring-[#00ff41]/50 transition-all"
            disabled={isLoading || isTranscribing}
          />
        </div>

        {/* Send button */}
        <button
          type="submit"
          disabled={!inputText.trim() || isLoading || isTranscribing}
          className="flex h-10 items-center gap-1.5 rounded-lg border border-[#00ff41] bg-[#00ff41]/20 px-3 sm:px-4 font-mono text-xs font-bold text-[#00ff41] hover:bg-[#00ff41]/30 transition-all disabled:opacity-40 shrink-0 shadow-[0_0_15px_rgba(0,255,65,0.2)]"
        >
          <span className="hidden sm:inline">TRANSMIT</span>
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  );
};
