/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { ChatArea } from './components/ChatArea';
import { TerminalModule } from './components/TerminalModule';
import { LiveVoiceModal } from './components/LiveVoiceModal';
import { ScannerModule } from './components/ScannerModule';
import { CryptoModule } from './components/CryptoModule';
import { MatrixModule } from './components/MatrixModule';
import { ActiveModule, ChatMessage, LanguageMode } from './types';

export default function App() {
  const [activeModule, setActiveModule] = useState<ActiveModule>('chat');
  const [ttsEnabled, setTtsEnabled] = useState<boolean>(false);
  const [scanlinesActive, setScanlinesActive] = useState<boolean>(true);
  const [languageMode, setLanguageMode] = useState<LanguageMode>('auto');
  const [isLiveModalOpen, setIsLiveModalOpen] = useState<boolean>(false);
  const [isLiveActive, setIsLiveActive] = useState<boolean>(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Initial welcome message from Predator
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      role: 'assistant',
      content: `### [OPERATIONAL STATUS: ARMED // WHITE HAT DIRECTIVE ENGAGED]

Predator online. Elite Cybersecurity Specialist and Principal Red Team / Blue Team Advisor.

**Operational Capabilities Ready:**
- **OWASP Top 10 & SAST Code Audits:** Memory safety, SQLi, XSS, SSRF, IDOR, and cryptanalysis.
- **Offensive Security Tooling:** Kali Linux, Nmap flags, Metasploit Framework, Burp Suite Pro, Wireshark, SQLmap, and Hydra.
- **Strategic Threat Architecture:** MITRE ATT&CK mapping, SIEM rules (Sigma/YARA), and Zero Trust hardening.
- **Bilingual Interface:** Multilingual support in **English** and **বাংলা (Bangla)**.

*Notice: All operational recommendations follow strictly authorized, ethical penetration testing methodologies.*

Transmit your target scenario, select a command module from the sidebar, or open the **Live Voice Link** for low-latency hands-free audio briefings.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      threatLevel: 'INFO',
    },
  ]);

  // Handle chat message transmission
  const handleSendMessage = async (text: string) => {
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMessage: ChatMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: timeStr,
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    try {
      // Determine language hint if forced
      let contextHint = '';
      if (languageMode === 'bn') {
        contextHint = 'User requested responses specifically in technical, fluent Bangla (বাংলা).';
      } else if (languageMode === 'en') {
        contextHint = 'User requested responses in English.';
      }

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMessage].map((m) => ({
            role: m.role,
            content: m.content,
          })),
          context: contextHint,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to retrieve briefing from Predator.');
      }

      const replyContent = data.reply;
      const assistantMessage: ChatMessage = {
        id: `ast-${Date.now()}`,
        role: 'assistant',
        content: replyContent,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        threatLevel: replyContent.includes('Critical') || replyContent.includes('CRITICAL')
          ? 'CRITICAL'
          : replyContent.includes('High') || replyContent.includes('HIGH')
          ? 'HIGH'
          : 'INFO',
      };

      setMessages((prev) => [...prev, assistantMessage]);

      // If TTS voice briefing is enabled, synthesize and speak immediately
      if (ttsEnabled) {
        try {
          const ttsRes = await fetch('/api/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: replyContent, voice: 'Fenrir' }),
          });
          const ttsData = await ttsRes.json();
          if (ttsData.audio) {
            const audio = new Audio(`data:audio/wav;base64,${ttsData.audio}`);
            audio.play();
          }
        } catch (e) {
          console.warn('Auto-TTS playback warning:', e);
        }
      }
    } catch (err: any) {
      console.error('Chat error:', err);
      const errorMessage: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content: `### [COMMUNICATION HAZARD]\n\nNeural link disrupted: ${err?.message || 'Unknown network error'}.\nCheck network connectivity or API key allocation.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        threatLevel: 'CRITICAL',
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendToChat = async (query: string) => {
    setActiveModule('chat');
    await handleSendMessage(query);
  };

  const handleClearChat = () => {
    setMessages([]);
  };

  return (
    <div
      className={`relative h-dvh flex flex-col overflow-hidden bg-[#050505] text-neutral-200 font-sans selection:bg-[#00ff41]/20 selection:text-[#00ff41] ${
        scanlinesActive ? 'cyber-scanlines' : ''
      }`}
    >
      {/* Glassmorphism Header */}
      <Header
        ttsEnabled={ttsEnabled}
        setTtsEnabled={setTtsEnabled}
        scanlinesActive={scanlinesActive}
        setScanlinesActive={setScanlinesActive}
        languageMode={languageMode}
        setLanguageMode={setLanguageMode}
        onOpenLiveVoice={() => setIsLiveModalOpen(true)}
        isLiveActive={isLiveActive}
        isMobileMenuOpen={isMobileMenuOpen}
        onToggleMobileMenu={() => setIsMobileMenuOpen((prev) => !prev)}
      />

      {/* Main Tactical Workspace */}
      <div className="flex-1 min-h-0 flex flex-row overflow-hidden relative">
        {/* Responsive Sidebar */}
        <Sidebar
          activeModule={activeModule}
          setActiveModule={(mod) => {
            setIsMobileMenuOpen(false);
            if (mod === 'live') {
              setIsLiveModalOpen(true);
            } else {
              setActiveModule(mod);
            }
          }}
          isLiveActive={isLiveActive}
          isOpen={isMobileMenuOpen}
          onClose={() => setIsMobileMenuOpen(false)}
        />

        {/* Active Module Panel */}
        <main className="flex-1 min-h-0 min-w-0 flex flex-col overflow-hidden">
          {activeModule === 'chat' && (
            <ChatArea
              messages={messages}
              onSendMessage={handleSendMessage}
              isLoading={isLoading}
              ttsEnabled={ttsEnabled}
              languageMode={languageMode}
              onClearChat={handleClearChat}
            />
          )}

          {activeModule === 'terminal' && (
            <TerminalModule onSendToChat={handleSendToChat} />
          )}

          {activeModule === 'scanner' && (
            <ScannerModule onSendToChat={handleSendToChat} />
          )}

          {activeModule === 'crypto' && (
            <CryptoModule onSendToChat={handleSendToChat} />
          )}

          {activeModule === 'matrix' && (
            <MatrixModule onSendToChat={handleSendToChat} />
          )}
        </main>
      </div>

      {/* Live Voice Assistant Modal */}
      <LiveVoiceModal
        isOpen={isLiveModalOpen}
        onClose={() => setIsLiveModalOpen(false)}
        onConnectionChange={(connected) => setIsLiveActive(connected)}
      />
    </div>
  );
}
