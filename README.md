# 🛡️ PREDATOR — Elite Cybersecurity & Ethical Hacking Assistant

An advanced, high-tech cybersecurity command center powered by Gemini models, designed for ethical hackers, penetration testers, and offensive defense researchers.

---

## ⚡ Features

1. **Tactical Intel & Chat:** High-level reasoning briefings with Gemini 3.1 Pro / 3.8 Flash. Multi-lingual support in English and বাংলা (Bangla).
2. **Live Voice Assistant (Gemini Live API):** Real-time full-duplex voice connection (16kHz in, 24kHz out) with dynamic oscilloscope visualizer.
3. **Voice Briefing (TTS):** Gemini TTS with the authoritative `Fenrir` voice.
4. **Speech-to-Text (STT):** Microphone integration for quick voice input in English & Bangla.
5. **Offensive Terminal & Tool Cheatsheets:** Interactive Kali Linux terminal simulator with Nmap, Metasploit, SQLmap, Wireshark, Gobuster, and Hydra command generators.
6. **Vulnerability Scanner & SAST Code Review:** Static Application Security Testing module with automated CWE/OWASP classification and patched code generation.
7. **Cryptography & Payload Lab:** Hashes (SHA-256, SHA-1, SHA-512, MD5, NTLM), Hash Identifier with Hashcat modes, Base64/Hex/ROT13 encoders, and reverse-shell generator.
8. **Threat Matrix:** MITRE ATT&CK and OWASP Top 10 tactical kill chain navigator.

---

## 🚀 Local Installation & Setup

### Prerequisites
- [Node.js](https://nodejs.org/) version 18 or higher
- A Google Gemini API Key (from [Google AI Studio](https://aistudio.google.com/))

### Steps

1. **Extract the ZIP file**
   ```bash
   unzip predator-source.zip
   cd predator
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure Environment Variables**
   Create a `.env` file in the root directory (or copy from `.env.example`):
   ```bash
   cp .env.example .env
   ```
   Add your Gemini API key in `.env`:
   ```env
   GEMINI_API_KEY="YOUR_ACTUAL_GEMINI_API_KEY"
   PORT=3000
   ```

4. **Start the Development Server**
   ```bash
   npm run dev
   ```

5. **Open in Browser**
   Navigate to:
   ```
   http://localhost:3000
   ```

---

## 🇧🇩 বাংলায় নির্দেশনা (Bangla Guide)

১. জিপ (ZIP) ফাইলটি আনজিপ করে ফোল্ডারে প্রবেশ করুন:
   ```bash
   cd predator
   ```
২. প্রয়োজনীয় প্যাকেজ ইন্সটল করুন:
   ```bash
   npm install
   ```
৩. `.env` ফাইলে আপনার `GEMINI_API_KEY` বসিয়ে দিন:
   ```env
   GEMINI_API_KEY="আপনার_এপিআই_কি"
   ```
৪. অ্যাপটি রান করুন:
   ```bash
   npm run dev
   ```
৫. ব্রাউজারে `http://localhost:3000` লিঙ্কে যান।

---

## 🔒 Ethical Directive & Disclaimer
This software is intended strictly for authorized security auditing, educational purposes, capture-the-flag (CTF) challenges, and defensive hardening. Unauthorized attacks on third-party systems are strictly prohibited.
