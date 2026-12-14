import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Radio,
  X,
  Volume2,
  VolumeX,
  Activity,
  Zap,
  Send,
} from 'lucide-react';
import { float32ToPcm16Base64, LiveAudioPlayer } from '../utils/audio';

interface LiveVoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConnectionChange?: (connected: boolean) => void;
}

export const LiveVoiceModal: React.FC<LiveVoiceModalProps> = ({
  isOpen,
  onClose,
  onConnectionChange,
}) => {
  const [status, setStatus] = useState<
    'idle' | 'connecting' | 'connected' | 'error' | 'closed'
  >('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerMuted, setIsSpeakerMuted] = useState(false);
  const [textNudge, setTextNudge] = useState('');
  const [transcripts, setTranscripts] = useState<
    { speaker: 'User' | 'Predator'; text: string; time: string }[]
  >([]);
  const [micVolume, setMicVolume] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const livePlayerRef = useRef<LiveAudioPlayer | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const isMutedRef = useRef(false);
  isMutedRef.current = isMuted;

  const isSpeakerMutedRef = useRef(false);
  isSpeakerMutedRef.current = isSpeakerMuted;

  const disconnect = () => {
    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // ignore
      }
      processorRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      void audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }
    if (livePlayerRef.current) {
      livePlayerRef.current.close();
      livePlayerRef.current = null;
    }
    setStatus('closed');
    setMicVolume(0);
    onConnectionChange?.(false);
  };

  const connectLive = async () => {
    disconnect();

    try {
      setStatus('connecting');
      setErrorMessage('');

      // 1. Initialize player for 24kHz model output
      if (!livePlayerRef.current) {
        livePlayerRef.current = new LiveAudioPlayer();
      }
      await livePlayerRef.current.init();

      // 2. Setup WebSocket to backend
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/live`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = async () => {
        try {
          if (!navigator.mediaDevices?.getUserMedia) {
            throw new Error('Microphone API is unavailable in this browser context.');
          }

          const stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
          });
          streamRef.current = stream;

          const AudioContextClass =
            window.AudioContext || (window as any).webkitAudioContext;
          const inputCtx = new AudioContextClass();
          if (inputCtx.state === 'suspended') {
            await inputCtx.resume();
          }
          audioCtxRef.current = inputCtx;

          const source = inputCtx.createMediaStreamSource(stream);
          const processor = inputCtx.createScriptProcessor(4096, 1, 1);
          const silentGain = inputCtx.createGain();
          silentGain.gain.value = 0;
          processorRef.current = processor;

          const actualSampleRate = inputCtx.sampleRate || 16000;

          processor.onaudioprocess = (e) => {
            if (isMutedRef.current) {
              setMicVolume(0);
              return;
            }

            const inputData = e.inputBuffer.getChannelData(0);

            let sum = 0;
            for (let i = 0; i < inputData.length; i++) {
              sum += inputData[i] * inputData[i];
            }
            const rms = Math.sqrt(sum / inputData.length);
            setMicVolume(Math.min(1, rms * 8));

            if (ws.readyState === WebSocket.OPEN) {
              const base64Audio = float32ToPcm16Base64(inputData, actualSampleRate);
              ws.send(JSON.stringify({ audio: base64Audio }));
            }
          };

          source.connect(processor);
          processor.connect(silentGain);
          silentGain.connect(inputCtx.destination);
        } catch (micErr: any) {
          console.error('[Live] Microphone access error:', micErr);
          setErrorMessage(
            micErr?.message ||
              'Microphone access denied. Grant microphone permission or type below to speak via text.'
          );
          // Keep WebSocket open so text nudge still works in restricted environments
        }
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          if (data.status === 'connected') {
            setStatus('connected');
            onConnectionChange?.(true);
          }

          if (data.audio && !isSpeakerMutedRef.current) {
            livePlayerRef.current?.playChunk(data.audio);
          }

          if (data.interrupted) {
            livePlayerRef.current?.interrupt();
          }

          if (data.transcript) {
            const speaker: 'User' | 'Predator' =
              data.speaker === 'User' ? 'User' : 'Predator';
            const timeStr = new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            });
            setTranscripts((prev) => {
              const last = prev[prev.length - 1];
              if (last && last.speaker === speaker) {
                return [
                  ...prev.slice(0, -1),
                  { ...last, text: `${last.text}${data.transcript}`, time: timeStr },
                ];
              }
              return [...prev.slice(-15), { speaker, text: data.transcript, time: timeStr }];
            });
          }

          if (data.error) {
            console.error('[Live] Server error:', data.error);
            setErrorMessage(data.error);
            setStatus('error');
          }
        } catch (err) {
          console.error('[Live] Parsing message error:', err);
        }
      };

      ws.onerror = () => {
        setStatus('error');
        setErrorMessage('Neural voice link disconnected or unavailable.');
      };

      ws.onclose = () => {
        setStatus('closed');
        onConnectionChange?.(false);
      };
    } catch (err: any) {
      console.error('[Live] Init error:', err);
      setStatus('error');
      setErrorMessage(err?.message || 'Failed to start Live Audio session.');
    }
  };

  const handleSendTextToLive = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = textNudge.trim();
    if (!trimmed || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;

    const timeStr = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setTranscripts((prev) => [...prev.slice(-15), { speaker: 'User', text: trimmed, time: timeStr }]);
    wsRef.current.send(JSON.stringify({ text: trimmed }));
    setTextNudge('');
  };

  useEffect(() => {
    if (isOpen) {
      void connectLive();
    } else {
      disconnect();
    }
    return () => {
      disconnect();
    };
  }, [isOpen]);

  // Audio Visualizer Canvas animation
  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let angle = 0;
    const render = () => {
      animFrameRef.current = requestAnimationFrame(render);
      const width = canvas.width;
      const height = canvas.height;
      const centerX = width / 2;
      const centerY = height / 2;

      ctx.clearRect(0, 0, width, height);

      ctx.strokeStyle = 'rgba(0, 255, 65, 0.15)';
      ctx.lineWidth = 1;
      for (let r = 25; r <= 110; r += 28) {
        ctx.beginPath();
        ctx.arc(centerX, centerY, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.moveTo(centerX - 120, centerY);
      ctx.lineTo(centerX + 120, centerY);
      ctx.moveTo(centerX, centerY - 120);
      ctx.lineTo(centerX, centerY + 120);
      ctx.stroke();

      angle += 0.04;
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(angle);
      const gradient = ctx.createLinearGradient(0, 0, 110, 0);
      gradient.addColorStop(0, 'rgba(0, 255, 65, 0.4)');
      gradient.addColorStop(1, 'rgba(0, 255, 65, 0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 110, 0, 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      const vol = status === 'connected' ? Math.max(0.12, micVolume) : 0.05;
      const bars = 48;
      const step = (Math.PI * 2) / bars;

      for (let i = 0; i < bars; i++) {
        const theta = i * step;
        const wave = Math.sin(theta * 6 + angle * 3) * 12 * vol;
        const barHeight = 25 + vol * 65 + wave;

        const x1 = centerX + Math.cos(theta) * 45;
        const y1 = centerY + Math.sin(theta) * 45;
        const x2 = centerX + Math.cos(theta) * (45 + barHeight);
        const y2 = centerY + Math.sin(theta) * (45 + barHeight);

        ctx.strokeStyle =
          status === 'connected'
            ? `rgba(0, 255, 65, ${0.4 + vol * 0.6})`
            : 'rgba(100, 100, 100, 0.3)';
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(centerX, centerY, 16 + vol * 12, 0, Math.PI * 2);
      ctx.fillStyle =
        status === 'connected'
          ? `rgba(0, 255, 65, ${0.25 + vol * 0.4})`
          : 'rgba(50, 50, 50, 0.5)';
      ctx.fill();
      ctx.strokeStyle = status === 'connected' ? '#00ff41' : '#444';
      ctx.lineWidth = 2;
      ctx.stroke();
    };

    render();

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isOpen, status, micVolume]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-md">
      <div className="relative w-full max-w-2xl rounded-xl border border-[#00ff41]/50 bg-[#0a0a0a] shadow-[0_0_40px_rgba(0,255,65,0.2)] overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header bar */}
        <div className="flex items-center justify-between border-b border-[#1a1a1a] bg-[#0f0f0f] px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Radio className="h-5 w-5 text-[#00ff41] animate-pulse shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-xs sm:text-sm font-bold text-[#00ff41] tracking-wider text-glow">
                  PREDATOR LIVE VOICE CHANNEL
                </span>
                <span className="rounded border border-[#00ff41]/40 bg-[#00ff41]/10 px-1.5 py-0.2 font-mono text-[10px] text-[#00ff41]">
                  FULL DUPLEX 16/24kHz
                </span>
              </div>
              <div className="font-mono text-[10px] text-neutral-400">
                GEMINI LIVE API // REAL-TIME CONVERSATION
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              disconnect();
              onClose();
            }}
            className="rounded p-1.5 text-neutral-400 hover:bg-[#1a1a1a] hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tactical status readout */}
        <div className="border-b border-[#181818] bg-[#080808] px-4 py-2 flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${
                status === 'connected'
                  ? 'bg-[#00ff41] animate-ping'
                  : status === 'connecting'
                  ? 'bg-amber-400 animate-pulse'
                  : 'bg-red-500'
              }`}
            />
            <span className="text-neutral-300 uppercase text-[11px]">
              STATUS:{' '}
              <span
                className={
                  status === 'connected'
                    ? 'text-[#00ff41] font-bold'
                    : status === 'connecting'
                    ? 'text-amber-400 font-bold'
                    : 'text-red-400 font-bold'
                }
              >
                {status === 'connected'
                  ? 'HANDS-FREE LINK ACTIVE'
                  : status === 'connecting'
                  ? 'ACQUIRING AUDIO UPLINK...'
                  : status === 'error'
                  ? 'LINK ERROR'
                  : 'CHANNEL CLOSED'}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-3 text-neutral-400 text-[11px]">
            <span>VOICE: <span className="text-[#00ff41]">FENRIR</span></span>
            <span>PCM: <span className="text-neutral-300">16/24kHz</span></span>
          </div>
        </div>

        {/* Center Visualizer & Oscilloscope */}
        <div className="relative flex flex-col items-center justify-center p-4 sm:p-5 bg-gradient-to-b from-[#060606] to-[#0d0d0d]">
          <canvas
            ref={canvasRef}
            width={220}
            height={220}
            className="rounded-full shadow-[0_0_30px_rgba(0,255,65,0.15)]"
          />

          <div className="mt-3 text-center">
            <div className="font-mono text-xs font-semibold text-[#00ff41] tracking-wider flex items-center justify-center gap-2">
              <Zap className="h-3.5 w-3.5 text-[#00ff41]" />
              <span>
                {status === 'connected'
                  ? 'SPEAK FREELY — NO BUTTON PRESSING NEEDED'
                  : 'INITIALIZING VOICE LINK...'}
              </span>
            </div>
            <p className="font-mono text-[11px] text-neutral-400 mt-1 max-w-sm">
              English &amp; বাংলা supported. Speak naturally or send a prompt below.
            </p>
          </div>

          {errorMessage && (
            <div className="mt-3 rounded border border-red-500/50 bg-red-950/40 px-3 py-2 text-xs font-mono text-red-300 text-center max-w-md">
              {errorMessage}
            </div>
          )}
        </div>

        {/* Live Transcripts box */}
        <div className="flex-1 min-h-[110px] max-h-40 overflow-y-auto border-t border-[#1a1a1a] bg-[#070707] p-3 font-mono text-xs space-y-2">
          <div className="text-[10px] uppercase text-neutral-500 tracking-wider flex items-center gap-1.5">
            <Activity className="h-3 w-3 text-[#00ff41]" />
            <span>Live Audio Transcript Feed</span>
          </div>

          {transcripts.length === 0 ? (
            <div className="text-neutral-600 italic text-[11px] py-2 text-center">
              Awaiting transmission... Speak into your microphone.
            </div>
          ) : (
            transcripts.map((t, idx) => (
              <div key={idx} className="flex gap-2">
                <span className="text-neutral-500 shrink-0 text-[10px]">
                  [{t.time}]
                </span>
                <span
                  className={`font-semibold shrink-0 ${
                    t.speaker === 'Predator' ? 'text-[#00ff41]' : 'text-cyan-400'
                  }`}
                >
                  {t.speaker}:
                </span>
                <span className="text-neutral-300">{t.text}</span>
              </div>
            ))
          )}
        </div>

        {/* Text prompt input for Live channel */}
        <form
          onSubmit={handleSendTextToLive}
          className="border-t border-[#1a1a1a] bg-[#090909] px-4 py-2 flex items-center gap-2"
        >
          <input
            type="text"
            value={textNudge}
            onChange={(e) => setTextNudge(e.target.value)}
            placeholder="Optional: Type to send a live prompt to Predator voice..."
            disabled={status !== 'connected'}
            className="flex-1 bg-[#050505] border border-[#222] rounded px-3 py-1.5 font-mono text-xs text-neutral-200 placeholder:text-neutral-600 focus:outline-none focus:border-[#00ff41]/50 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={status !== 'connected' || !textNudge.trim()}
            className="rounded border border-[#00ff41]/60 bg-[#00ff41]/15 px-3 py-1.5 font-mono text-xs font-bold text-[#00ff41] hover:bg-[#00ff41]/25 disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>

        {/* Footer controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1a1a1a] bg-[#0c0c0c] px-4 py-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsMuted(!isMuted)}
              disabled={status !== 'connected'}
              className={`flex items-center gap-1.5 rounded border px-3 py-1.5 font-mono text-xs transition-colors ${
                isMuted
                  ? 'border-red-500/50 bg-red-950/30 text-red-400'
                  : 'border-[#222] bg-[#141414] text-neutral-300 hover:border-[#00ff41]/50'
              }`}
            >
              {isMuted ? <MicOff className="h-4 w-4 text-red-400" /> : <Mic className="h-4 w-4 text-[#00ff41]" />}
              <span>{isMuted ? 'MIC MUTED' : 'MIC ACTIVE'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!isSpeakerMuted) {
                  livePlayerRef.current?.interrupt();
                }
                setIsSpeakerMuted(!isSpeakerMuted);
              }}
              className={`flex items-center gap-1.5 rounded border px-3 py-1.5 font-mono text-xs transition-colors ${
                isSpeakerMuted
                  ? 'border-red-500/50 bg-red-950/30 text-red-400'
                  : 'border-[#222] bg-[#141414] text-neutral-300 hover:border-[#00ff41]/50'
              }`}
            >
              {isSpeakerMuted ? (
                <VolumeX className="h-4 w-4 text-red-400" />
              ) : (
                <Volume2 className="h-4 w-4 text-[#00ff41]" />
              )}
              <span>{isSpeakerMuted ? 'MUTED' : 'SPEAKER ON'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {status !== 'connected' ? (
              <button
                type="button"
                onClick={() => void connectLive()}
                className="flex items-center gap-1.5 rounded border border-[#00ff41] bg-[#00ff41]/20 px-3 py-1.5 font-mono text-xs font-bold text-[#00ff41] hover:bg-[#00ff41]/30 transition-colors"
              >
                <Radio className="h-3.5 w-3.5" />
                <span>RECONNECT</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={disconnect}
                className="flex items-center gap-1.5 rounded border border-red-500/60 bg-red-950/40 px-3 py-1.5 font-mono text-xs font-bold text-red-400 hover:bg-red-900/50 transition-colors"
              >
                <span>TERMINATE</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                disconnect();
                onClose();
              }}
              className="rounded border border-[#222] bg-[#141414] px-3 py-1.5 font-mono text-xs text-neutral-300 hover:border-[#333] transition-colors"
            >
              CLOSE
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
