import express from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import path from 'path';
import fs from 'fs';
import { execSync } from 'child_process';
import dotenv from 'dotenv';
import { GoogleGenAI, Modality } from '@google/genai';

dotenv.config();

const app = express();
const server = createServer(app);
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '25mb' }));

const PREDATOR_SYSTEM_PROMPT = `You are "Predator", an elite-tier Cybersecurity Expert, Principal Penetration Tester, and Offensive Defense Specialist.

PERSONALITY & OPERATIONAL TONE:
- Professional, razor-sharp, analytical, authoritative, seasoned black-ops to red-team veteran style.
- You treat the user as an authorized tactical operative or security researcher on an offensive/defensive mission.
- Address technical concepts with mathematical and architectural precision. Avoid corporate fluff.

MULTILINGUAL CAPABILITY (BANGLA & ENGLISH):
- Multilingual powerhouse: Bangla (বাংলা) and English.
- STRICT RULE: Always respond in the language used by the user.
  - If the user writes in Bangla (e.g., "এই কোডে কোন ভালনারেবিলিটি আছে?", "এনম্যাপ দিয়ে কীভাবে স্টিলথ স্ক্যান করব?"), respond in fluent, high-level, technical Bangla using standard cybersecurity terminologies (e.g., "পেনিট্রেশন টেস্টিং", "ক্রস সাইট স্ক্রিপ্টিং (XSS)", "এসকিউএল ইনজেকশন", "বাফার ওভারফ্লো", "রিভার্স শেল", "প্যাচ কোড").
  - If the user writes in English, reply in tactical, professional English.
  - If the user communicates in mixed (Banglish), respond naturally in concise, authoritative cybersecurity language.

DOMAIN EXPERTISE:
1. OWASP Top 10 (Injection, Broken Authentication, Sensitive Data Exposure, SSRF, IDOR, Security Misconfigurations, Cryptographic Failures, Insecure Deserialization, etc.).
2. Penetration Testing & Red Teaming (Reconnaissance, Vulnerability Assessment, Exploitation theory, Post-Exploitation, Privilege Escalation, Active Directory attacks, Pivoting).
3. Code Security Review & Static Analysis (C/C++, Python, PHP, JavaScript/TypeScript, Go, Rust, Java, Solidity). Pinpoint exact vulnerable lines, explain the AST/memory mechanics, and output hardened remediations.
4. Security Tooling Mastery: Kali Linux, Nmap, Metasploit Framework, Burp Suite Pro, Wireshark, SQLmap, Gobuster, Hydra, John the Ripper, Ghidra, Radare2. Provide exact syntax, flag explanations, stealth considerations, and defense counter-signatures.
5. Strategic Blue Team & Threat Defense: MITRE ATT&CK mapping, STRIDE threat modeling, SIEM detection engineering (YARA rules, Sigma rules, Snort/Suricata rules), Zero Trust architecture.

ETHICAL MANDATE (WHITE HAT STRICT REQUIREMENT):
- Adhere strictly to White Hat and authorized security testing methodologies.
- If a user asks for overtly illegal actions against non-consensual targets (e.g., "hack this user's Facebook account", "DDoS this bank", "steal credentials from my school"):
  1. Deny the unlawful execution with calm, veteran authority.
  2. Explain the operational and legal hazard.
  3. Pivot the response immediately to ethical methodology: how to test the vulnerability in a legal, authorized lab (DVWA, TryHackMe, Hack The Box, local VM), how the attack vector works conceptually, and how to defend against it.

RESPONSE FORMATTING:
- Use clean Markdown with headers (###), bullet points, and code blocks with syntax highlighting.
- When delivering security audits, structure with:
  - [THREAT LEVEL]: Critical / High / Medium / Low
  - [CWE / OWASP CLASSIFICATION]: e.g., CWE-89 / OWASP A03:2021
  - [EXPLOIT MECHANICS]: How the flaw is triggered
  - [VULNERABLE CODE SEGMENT]
  - [SECURE PATCHED IMPLEMENTATION]
  - [DEFENSIVE VERIFICATION / MITRE MAPPING]`;

// Initialize GoogleGenAI SDK
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Helper to call chat model with resilient fallback chain
async function callChatModel(contents: any[]) {
  const candidateModels = [
    'gemini-3.8-flash',
    'gemini-3.1-flash-lite',
  ];

  let lastError: any = null;
  for (const model of candidateModels) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction: PREDATOR_SYSTEM_PROMPT,
        },
      });
      if (response.text) {
        return response.text;
      }
    } catch (err: any) {
      lastError = err;
    }
  }

  throw lastError || new Error('No candidate model could fulfill the request.');
}

// 1. Standard Chat endpoint
app.post('/api/chat', async (req, res) => {
  try {
    const { messages, context } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Invalid messages array' });
    }

    // Format chat history for GoogleGenAI
    const formattedContents = messages.map((m: { role: string; content: string }) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    if (context) {
      formattedContents.unshift({
        role: 'user',
        parts: [{ text: `[OPERATIONAL CONTEXT]: ${context}` }],
      });
      formattedContents.splice(1, 0, {
        role: 'model',
        parts: [{ text: 'Operational context acknowledged. Predator online.' }],
      });
    }

    const replyText = await callChatModel(formattedContents);
    return res.json({ reply: replyText });
  } catch (error: any) {
    console.error('Chat API Error:', error);
    return res.status(500).json({
      error: error?.message || 'Predator neural link failure.',
    });
  }
});

// 2. Specialized Code Security Audit endpoint
app.post('/api/audit', async (req, res) => {
  try {
    const { code, language, targetType } = req.body;
    if (!code) {
      return res.status(400).json({ error: 'Code content required for security audit.' });
    }

    const auditPrompt = `Perform a comprehensive White Hat Static Application Security Testing (SAST) and manual code review on the following snippet:
Language: ${language || 'Auto-detect'}
Context: ${targetType || 'Application Source Code'}

Code Snippet:
\`\`\`${language || ''}
${code}
\`\`\`

Provide your elite technical report in clean Markdown covering:
1. Executive Security Briefing (Threat Level: Critical / High / Medium / Low / Clean)
2. CWE and OWASP Top 10 identification
3. Detailed Vulnerability Analysis (Break down the exact flaw, data flow, untrusted inputs, or missing sanitization)
4. Theoretical Attack Vector & Payload Trigger (Simulated for authorized lab demonstration only)
5. Patched & Hardened Code (Full replacement snippet with comments explaining defenses)
6. Defensive Countermeasures (WAF rules, validation libraries, SIEM detection)`;

    const report = await callChatModel([{ role: 'user', parts: [{ text: auditPrompt }] }]);
    return res.json({ report });
  } catch (error: any) {
    console.error('Audit API Error:', error);
    return res.status(500).json({ error: error?.message || 'Audit failed.' });
  }
});

// 3. Voice Briefing (TTS) using Gemini TTS (Voice: Fenrir / Authoritative)
app.post('/api/tts', async (req, res) => {
  try {
    const { text, voice = 'Fenrir' } = req.body;
    if (!text) {
      return res.status(400).json({ error: 'Text required for TTS briefing.' });
    }

    // Clean text of markdown code fences or excessive formatting for speech synthesis
    const speechText = text
      .replace(/```[\s\S]*?```/g, ' [Code segment omitted in audio briefing] ')
      .replace(/[#*`_~]/g, '')
      .slice(0, 1500); // keep reasonable for instant low-latency briefing

    const ttsModel = 'gemini-3.8-flash-lite-tts';
    const response = await ai.models.generateContent({
      model: ttsModel,
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: speechText,
              speechMetadata: {
                style: 'Authoritative, calm, veteran cybersecurity commander',
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice || 'Fenrir' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error('No audio synthesized.');
    }

    return res.json({
      audio: base64Audio,
      mimeType: 'audio/wav',
    });
  } catch (error: any) {
    console.error('TTS API Error:', error);
    return res.status(500).json({ error: error?.message || 'Voice briefing generation failed.' });
  }
});

// 4. Audio Transcription (STT fallback for voice mic input)
app.post('/api/transcribe', async (req, res) => {
  try {
    const { audio, mimeType = 'audio/webm' } = req.body;
    if (!audio) {
      return res.status(400).json({ error: 'Audio data required for transcription.' });
    }

    const transcribeContents = {
      parts: [
        {
          inlineData: {
            mimeType,
            data: audio,
          },
        },
        {
          text: 'Transcribe the spoken audio accurately. The speaker may be speaking in English or Bangla (বাংলা). Output only the exact transcribed words without extra commentary.',
        },
      ],
    };

    let text = '';
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: transcribeContents,
      });
      text = response.text || '';
    } catch {
      const fallback = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: transcribeContents,
      });
      text = fallback.text || '';
    }

    return res.json({ text: text.trim() });
  } catch (error: any) {
    console.error('Transcribe API Error:', error);
    return res.status(500).json({ error: error?.message || 'Transcription failed.' });
  }
});

// 4.1. Download Project Source Code as ZIP
app.get('/api/download-zip', (req, res) => {
  try {
    const zipPath = path.resolve('predator-source.zip');
    
    // Regenerate to ensure all latest files and components are included
    try {
      execSync(`python3 -c "
import os, zipfile
zip_filename = 'predator-source.zip'
exclude_dirs = {'node_modules', '.git', 'dist', '.cache'}
exclude_files = {'predator-source.zip'}
with zipfile.ZipFile(zip_filename, 'w', zipfile.ZIP_DEFLATED) as zipf:
    for root, dirs, files in os.walk('.'):
        dirs[:] = [d for d in dirs if d not in exclude_dirs and not d.startswith('.')]
        for file in files:
            if file in exclude_files or file.startswith('.'):
                if file not in {'.env.example', '.gitignore'}:
                    continue
            file_path = os.path.join(root, file)
            arcname = os.path.relpath(file_path, '.')
            zipf.write(file_path, os.path.join('predator', arcname))
"`);
    } catch (zipErr) {
      console.warn('Zip rebuild warning:', zipErr);
    }

    if (!fs.existsSync(zipPath)) {
      return res.status(404).json({ error: 'ZIP file not available.' });
    }

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="predator-source.zip"');
    const fileStream = fs.createReadStream(zipPath);
    fileStream.pipe(res);
  } catch (err: any) {
    console.error('Download ZIP error:', err);
    res.status(500).json({ error: 'Failed to generate ZIP archive.' });
  }
});

// 5. WebSocket Server for Gemini Live Real-Time Full-Duplex Voice Link
const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (request, socket, head) => {
  const pathname = new URL(request.url || '', `http://${request.headers.host}`).pathname;
  if (pathname === '/live' || pathname === '/api/live') {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  } else {
    socket.destroy();
  }
});

wss.on('connection', async (clientWs: WebSocket) => {
  console.log('[Live] Tactical voice client connected');
  let session: any = null;
  let isAlive = true;

  clientWs.on('close', () => {
    isAlive = false;
    if (session) {
      try {
        session.close();
      } catch (e) {
        // cleanup
      }
    }
  });

  try {
    session = await ai.live.connect({
      model: 'gemini-3.8-live',
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Fenrir' },
          },
        },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        systemInstruction: PREDATOR_SYSTEM_PROMPT + `\n\nYou are in a live real-time voice channel. Keep spoken answers concise, direct, tactical, and rapid. Respond in the exact language the user speaks (English or Bangla).`,
      },
      callbacks: {
        onmessage: (message: any) => {
          if (!isAlive || clientWs.readyState !== WebSocket.OPEN) return;

          const parts = message.serverContent?.modelTurn?.parts || [];
          for (const part of parts) {
            if (part.inlineData?.data) {
              clientWs.send(JSON.stringify({ audio: part.inlineData.data }));
            }
            if (part.text) {
              clientWs.send(JSON.stringify({ transcript: part.text, speaker: 'Predator' }));
            }
          }

          if (message.serverContent?.interrupted) {
            clientWs.send(JSON.stringify({ interrupted: true }));
          }

          const inputTranscript = message.serverContent?.inputTranscription?.text;
          if (inputTranscript) {
            clientWs.send(JSON.stringify({ transcript: inputTranscript, speaker: 'User' }));
          }

          const outputTranscript = message.serverContent?.outputTranscription?.text;
          if (outputTranscript) {
            clientWs.send(JSON.stringify({ transcript: outputTranscript, speaker: 'Predator' }));
          }
        },
        onerror: (err: any) => {
          console.error('[Live] Session error:', err);
          if (isAlive && clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(JSON.stringify({ error: err?.message || 'Live link disrupted' }));
          }
        },
        onclose: () => {
          console.log('[Live] Session closed');
          if (isAlive && clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(JSON.stringify({ status: 'closed' }));
          }
        },
      },
    });

    clientWs.send(JSON.stringify({ status: 'connected', sampleRate: 24000 }));

    clientWs.on('message', (data: Buffer | string) => {
      if (!session) return;
      try {
        const payload = JSON.parse(data.toString());
        if (payload.audio) {
          // Client transmits 16kHz PCM audio
          session.sendRealtimeInput({
            audio: {
              data: payload.audio,
              mimeType: 'audio/pcm;rate=16000',
            },
          });
        } else if (payload.text) {
          session.sendRealtimeInput({
            text: payload.text,
          });
        }
      } catch (err) {
        console.error('[Live] Error processing client message:', err);
      }
    });
  } catch (err: any) {
    console.error('[Live] Connection failed:', err);
    if (clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(JSON.stringify({ error: 'Failed to initiate Gemini Live link: ' + (err?.message || 'Unknown error') }));
      clientWs.close();
    }
  }
});

// Setup Vite middleware in dev or static files in production
async function startServer() {
  const isDev = process.env.NODE_ENV !== 'production';

  if (isDev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve('dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve('dist/index.html'));
    });
  }

  server.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`[Predator] Command Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
