import React, { useState } from 'react';
import {
  MessageSquareCode,
  Terminal,
  Radio,
  ScanEye,
  KeyRound,
  Grid,
  ShieldCheck,
  AlertTriangle,
  Flame,
  Bug,
  Lock,
  Download,
} from 'lucide-react';
import { ActiveModule } from '../types';
import { downloadProjectZip } from '../utils/download';

interface SidebarProps {
  activeModule: ActiveModule;
  setActiveModule: (module: ActiveModule) => void;
  isLiveActive: boolean;
  isOpen?: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeModule,
  setActiveModule,
  isLiveActive,
  isOpen = false,
  onClose,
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

  const modules = [
    {
      id: 'chat' as ActiveModule,
      name: 'Tactical Chat',
      bangla: 'কমান্ড চ্যাট',
      icon: MessageSquareCode,
      badge: 'GEMINI 3.8',
      desc: 'High-level reasoning & threat briefings',
    },
    {
      id: 'terminal' as ActiveModule,
      name: 'Terminal & Tools',
      bangla: 'টার্মিনাল কমান্ড',
      icon: Terminal,
      badge: 'KALI / CLI',
      desc: 'Nmap, Metasploit, Burp cheatsheets',
    },
    {
      id: 'live' as ActiveModule,
      name: 'Live Voice Link',
      bangla: 'লাইভ ভয়েস লিঙ্ক',
      icon: Radio,
      badge: isLiveActive ? 'LINKED' : 'REAL-TIME',
      desc: 'Full-duplex Gemini Live audio channel',
    },
    {
      id: 'scanner' as ActiveModule,
      name: 'Vulnerability Scan',
      bangla: 'ভালনারেবিলিটি স্ক্যানার',
      icon: ScanEye,
      badge: 'SAST AUDIT',
      desc: 'OWASP code review & patch generator',
    },
    {
      id: 'crypto' as ActiveModule,
      name: 'Encryption Lab',
      bangla: 'ক্রিপ্টোগ্রাফি ল্যাব',
      icon: KeyRound,
      badge: 'CIPHERS',
      desc: 'AES, Hashes, Base64, Reverse Shells',
    },
    {
      id: 'matrix' as ActiveModule,
      name: 'Threat Matrix',
      bangla: 'ট্যাকটিক্স ম্যাট্রিক্স',
      icon: Grid,
      badge: 'MITRE / OWASP',
      desc: 'Attack techniques & counter-measures',
    },
  ];

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-30 bg-black/70 backdrop-blur-xs md:hidden"
        />
      )}
      <aside
        className={`${
          isOpen ? 'fixed inset-y-0 left-0 z-40 flex' : 'hidden'
        } md:static md:flex w-72 md:w-64 lg:w-72 border-r border-[#1a1a1a] bg-[#090909] flex-col shrink-0 select-none`}
      >
      {/* Operative profile box */}
      <div className="p-3 border-b border-[#1a1a1a] bg-[#0c0c0c]/80">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded border border-[#00ff41]/40 bg-[#00ff41]/10 flex items-center justify-center font-mono font-bold text-[#00ff41] text-xs">
            OP-1
          </div>
          <div className="overflow-hidden">
            <div className="font-mono text-xs font-bold text-neutral-200 truncate">
              OPERATIVE // CLEARANCE 5
            </div>
            <div className="font-mono text-[10px] text-[#00ff41] flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[#00ff41] animate-pulse"></span>
              <span>SESSION ARMED</span>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Modules */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        <div className="px-2 py-1 font-mono text-[10px] tracking-wider text-neutral-500 font-semibold uppercase">
          Command Modules
        </div>

        {modules.map((m) => {
          const Icon = m.icon;
          const isActive = activeModule === m.id;
          return (
            <button
              key={m.id}
              onClick={() => setActiveModule(m.id)}
              className={`w-full text-left rounded-lg p-2.5 transition-all flex items-start gap-3 border ${
                isActive
                  ? 'bg-[#00ff41]/10 border-[#00ff41]/50 text-neutral-100 shadow-[0_0_12px_rgba(0,255,65,0.15)]'
                  : 'bg-transparent border-transparent text-neutral-400 hover:bg-[#141414] hover:text-neutral-200 hover:border-[#222]'
              }`}
            >
              <div
                className={`p-1.5 rounded border mt-0.5 ${
                  isActive
                    ? 'border-[#00ff41]/60 bg-[#00ff41]/20 text-[#00ff41]'
                    : 'border-[#222] bg-[#0f0f0f] text-neutral-400'
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`font-mono text-xs font-semibold truncate ${
                      isActive ? 'text-[#00ff41]' : 'text-neutral-200'
                    }`}
                  >
                    {m.name}
                  </span>
                  <span
                    className={`font-mono text-[9px] px-1 py-0.2 rounded border uppercase font-bold shrink-0 ${
                      m.id === 'live' && isLiveActive
                        ? 'border-red-500 bg-red-950/60 text-red-400 animate-pulse'
                        : isActive
                        ? 'border-[#00ff41]/40 bg-[#00ff41]/20 text-[#00ff41]'
                        : 'border-[#262626] bg-[#121212] text-neutral-500'
                    }`}
                  >
                    {m.badge}
                  </span>
                </div>
                <div className="font-mono text-[10px] text-neutral-500 truncate mt-0.5">
                  {m.desc}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Download Source Code ZIP */}
      <div className="p-3 border-t border-[#1a1a1a] bg-[#0b0b0b]">
        <button
          type="button"
          onClick={handleDownloadZip}
          disabled={isDownloading}
          className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-lg border border-[#00ff41]/50 bg-[#00ff41]/10 text-[#00ff41] font-mono text-xs font-bold hover:bg-[#00ff41]/20 hover:border-[#00ff41] transition-all shadow-[0_0_12px_rgba(0,255,65,0.15)] disabled:opacity-50 cursor-pointer"
        >
          <Download className={`h-4 w-4 ${isDownloading ? 'animate-bounce' : ''}`} />
          <span>{isDownloading ? 'ডাউনলোড হচ্ছে...' : 'ZIP ফাইল ডাউনলোড'}</span>
        </button>
      </div>

      {/* Security Directives Box */}
      <div className="p-3 border-t border-[#1a1a1a] bg-[#070707] space-y-2">
        <div className="flex items-center justify-between font-mono text-[10px] text-neutral-400">
          <span className="flex items-center gap-1 text-[#00ff41]">
            <ShieldCheck className="h-3 w-3" />
            <span>ETHICAL DIRECTIVE</span>
          </span>
          <span className="text-[9px] bg-neutral-900 border border-neutral-800 px-1 py-0.5 rounded text-neutral-400">
            WHITE HAT
          </span>
        </div>
        <p className="font-mono text-[10px] text-neutral-500 leading-tight">
          Strictly authorized defensive penetration testing & secure remediation. Unauthorized offensive intrusions are declined.
        </p>

        {/* Quick specs */}
        <div className="pt-2 border-t border-[#181818] grid grid-cols-2 gap-1 font-mono text-[9px] text-neutral-500">
          <div>ENGINE: <span className="text-neutral-300">GEMINI 3.8</span></div>
          <div>AUDIO: <span className="text-neutral-300">16/24kHz PCM</span></div>
        </div>
      </div>
    </aside>
    </>
  );
};
