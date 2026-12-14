import React, { useState } from 'react';
import {
  ShieldAlert,
  Radio,
  Volume2,
  VolumeX,
  Languages,
  Monitor,
  Cpu,
  Wifi,
  Download,
  Menu,
  X,
} from 'lucide-react';
import { LanguageMode } from '../types';
import { downloadProjectZip } from '../utils/download';

interface HeaderProps {
  ttsEnabled: boolean;
  setTtsEnabled: (val: boolean) => void;
  scanlinesActive: boolean;
  setScanlinesActive: (val: boolean) => void;
  languageMode: LanguageMode;
  setLanguageMode: (mode: LanguageMode) => void;
  onOpenLiveVoice: () => void;
  isLiveActive: boolean;
  isMobileMenuOpen: boolean;
  onToggleMobileMenu: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  ttsEnabled,
  setTtsEnabled,
  scanlinesActive,
  setScanlinesActive,
  languageMode,
  setLanguageMode,
  onOpenLiveVoice,
  isLiveActive,
  isMobileMenuOpen,
  onToggleMobileMenu,
}) => {
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownloadZip = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      await downloadProjectZip();
    } catch (err) {
      console.error('ZIP download failed:', err);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-[#1a1a1a] bg-[#050505]/90 px-4 py-3 backdrop-blur-md">
      {/* Brand & Identity */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={onToggleMobileMenu}
          className="md:hidden flex h-9 w-9 items-center justify-center rounded border border-[#1a1a1a] bg-[#0f0f0f] text-[#00ff41] hover:border-[#00ff41]/50"
          aria-label="Toggle Modules Menu"
        >
          {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>

        <div className="relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded border border-[#00ff41]/50 bg-[#0f0f0f] shadow-[0_0_15px_rgba(0,255,65,0.2)]">
          <ShieldAlert className="h-5 w-5 text-[#00ff41] animate-pulse" />
          <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#00ff41] opacity-75"></span>
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#00ff41]"></span>
          </span>
        </div>

        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-mono text-lg font-bold tracking-widest text-[#00ff41] text-glow">
              PREDATOR
            </h1>
            <span className="rounded border border-[#00ff41]/40 bg-[#00ff41]/10 px-1.5 py-0.2 font-mono text-[10px] font-semibold text-[#00ff41]">
              v3.1-TAC
            </span>
          </div>
          <p className="font-mono text-[11px] text-neutral-400">
            ELITE CYBERSECURITY & OFFENSIVE DEFENSE SPECIALIST
          </p>
        </div>
      </div>

      {/* Center Tactical Telemetry (Desktop) */}
      <div className="hidden lg:flex items-center gap-4 rounded border border-[#1a1a1a] bg-[#0c0c0c] px-3 py-1 font-mono text-[11px]">
        <div className="flex items-center gap-1.5 text-neutral-400">
          <Wifi className="h-3.5 w-3.5 text-[#00ff41]" />
          <span>NET: <span className="text-[#00ff41]">ENCRYPTED</span></span>
        </div>
        <div className="h-3 w-px bg-[#222]" />
        <div className="flex items-center gap-1.5 text-neutral-400">
          <Cpu className="h-3.5 w-3.5 text-neutral-400" />
          <span>DEFCON: <span className="text-amber-400 font-bold">3</span></span>
        </div>
        <div className="h-3 w-px bg-[#222]" />
        <div className="flex items-center gap-1.5 text-neutral-400">
          <span className="h-1.5 w-1.5 rounded-full bg-[#00ff41]" />
          <span>WHITE HAT: <span className="text-neutral-200">ENFORCED</span></span>
        </div>
      </div>

      {/* Control Actions */}
      <div className="flex items-center gap-2">
        {/* Language Switcher */}
        <div className="flex items-center rounded border border-[#1a1a1a] bg-[#0f0f0f] p-0.5">
          <button
            onClick={() => setLanguageMode('auto')}
            className={`px-2 py-1 font-mono text-xs rounded transition-colors ${
              languageMode === 'auto'
                ? 'bg-[#00ff41]/20 text-[#00ff41] font-semibold'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
            title="Auto-detect English or Bangla"
          >
            AUTO
          </button>
          <button
            onClick={() => setLanguageMode('en')}
            className={`px-2 py-1 font-mono text-xs rounded transition-colors ${
              languageMode === 'en'
                ? 'bg-[#00ff41]/20 text-[#00ff41] font-semibold'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
            title="English Response"
          >
            ENG
          </button>
          <button
            onClick={() => setLanguageMode('bn')}
            className={`px-2 py-1 font-mono text-xs rounded transition-colors ${
              languageMode === 'bn'
                ? 'bg-[#00ff41]/20 text-[#00ff41] font-semibold'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
            title="বাংলা (Bangla) Response"
          >
            বাংলা
          </button>
        </div>

        {/* TTS Toggle */}
        <button
          onClick={() => setTtsEnabled(!ttsEnabled)}
          className={`flex items-center gap-1.5 rounded border px-2.5 py-1.5 font-mono text-xs transition-colors ${
            ttsEnabled
              ? 'border-[#00ff41]/60 bg-[#00ff41]/15 text-[#00ff41]'
              : 'border-[#222] bg-[#0f0f0f] text-neutral-400 hover:border-[#333]'
          }`}
          title="Toggle Voice Briefing (Gemini TTS - Fenrir)"
        >
          {ttsEnabled ? (
            <Volume2 className="h-3.5 w-3.5 text-[#00ff41]" />
          ) : (
            <VolumeX className="h-3.5 w-3.5 text-neutral-500" />
          )}
          <span className="hidden sm:inline">FENRIR TTS</span>
        </button>

        {/* CRT Scanline Toggle */}
        <button
          onClick={() => setScanlinesActive(!scanlinesActive)}
          className={`flex items-center gap-1.5 rounded border px-2.5 py-1.5 font-mono text-xs transition-colors ${
            scanlinesActive
              ? 'border-[#00ff41]/50 bg-[#00ff41]/10 text-[#00ff41]'
              : 'border-[#222] bg-[#0f0f0f] text-neutral-400 hover:border-[#333]'
          }`}
          title="Toggle CRT Scanline Effect"
        >
          <Monitor className="h-3.5 w-3.5" />
          <span className="hidden md:inline">SCANLINES</span>
        </button>

        {/* Project Source ZIP Download Button */}
        <button
          type="button"
          onClick={handleDownloadZip}
          disabled={isDownloading}
          className="flex items-center gap-1.5 rounded border border-[#00ff41]/60 bg-[#00ff41]/10 px-2.5 py-1.5 font-mono text-xs font-bold text-[#00ff41] hover:bg-[#00ff41]/25 hover:border-[#00ff41] transition-all shadow-[0_0_10px_rgba(0,255,65,0.2)] disabled:opacity-50 cursor-pointer"
          title="Download complete project source code as ZIP"
        >
          <Download className={`h-3.5 w-3.5 ${isDownloading ? 'animate-bounce' : ''}`} />
          <span>{isDownloading ? 'তৈরি হচ্ছে...' : 'ZIP ডাউনলোড'}</span>
        </button>

        {/* Live Voice Assistant Link Button */}
        <button
          onClick={onOpenLiveVoice}
          className={`flex items-center gap-2 rounded border px-3 py-1.5 font-mono text-xs font-bold transition-all ${
            isLiveActive
              ? 'border-red-500 bg-red-950/40 text-red-400 shadow-[0_0_12px_rgba(239,68,68,0.4)] animate-pulse'
              : 'border-[#00ff41] bg-[#00ff41]/20 text-[#00ff41] hover:bg-[#00ff41]/30 shadow-[0_0_10px_rgba(0,255,65,0.25)]'
          }`}
        >
          <Radio className={`h-3.5 w-3.5 ${isLiveActive ? 'animate-spin' : ''}`} />
          <span>{isLiveActive ? 'LIVE ACTIVE' : 'LIVE VOICE LINK'}</span>
        </button>
      </div>
    </header>
  );
};
