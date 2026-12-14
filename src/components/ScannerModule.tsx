import React, { useState } from 'react';
import {
  ScanEye,
  ShieldAlert,
  Code2,
  Check,
  Copy,
  AlertCircle,
  Play,
  RotateCcw,
  Sparkles,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { marked } from 'marked';

interface ScannerModuleProps {
  onSendToChat: (query: string) => void;
}

interface VulnerableSample {
  id: string;
  title: string;
  language: string;
  category: string;
  code: string;
  description: string;
}

export const ScannerModule: React.FC<ScannerModuleProps> = ({ onSendToChat }) => {
  const vulnerableSamples: VulnerableSample[] = [
    {
      id: 'sqli-php',
      title: 'PHP SQL Injection (Classic Login Bypass)',
      language: 'php',
      category: 'OWASP A03:2021 - Injection',
      description: 'Direct string concatenation of untrusted user input into raw SQL query.',
      code: `<?php
// Vulnerable Authentication Handler
$username = $_POST['username'];
$password = $_POST['password'];

// INSECURE: Direct string concatenation allows ' OR '1'='1 bypass
$query = "SELECT * FROM users WHERE username = '$username' AND password = '$password'";
$result = mysqli_query($conn, $query);

if (mysqli_num_rows($result) > 0) {
    $_SESSION['authenticated'] = true;
    echo "Welcome back, Admin!";
} else {
    echo "Access Denied.";
}
?>`,
    },
    {
      id: 'xss-react',
      title: 'React dangerouslySetInnerHTML (Stored XSS)',
      language: 'javascript',
      category: 'OWASP A03:2021 - Cross-Site Scripting (XSS)',
      description: 'Rendering un-sanitized user comment HTML directly into DOM.',
      code: `// Vulnerable Forum Comment Renderer in React
export function CommentItem({ comment }) {
  // INSECURE: Rendering un-sanitized user HTML directly
  return (
    <div className="comment-box">
      <h4>{comment.author}</h4>
      <div 
        dangerouslySetInnerHTML={{ __html: comment.rawContent }} 
      />
    </div>
  );
}`,
    },
    {
      id: 'ssrf-python',
      title: 'Python Flask SSRF (Server-Side Request Forgery)',
      language: 'python',
      category: 'OWASP A10:2021 - Server-Side Request Forgery',
      description: 'Fetching arbitrary remote URLs without IP whitelist or metadata blocking.',
      code: `from flask import Flask, request
import requests

app = Flask(__name__)

@app.route('/api/fetch-avatar', methods=['GET'])
def fetch_avatar():
    image_url = request.args.get('url')
    # INSECURE: Attacker can supply 'http://169.254.169.254/latest/meta-data/'
    # or internal IPs (http://127.0.0.1:8080/admin)
    response = requests.get(image_url, timeout=5)
    return response.content, 200, {'Content-Type': 'image/jpeg'}`,
    },
    {
      id: 'idor-node',
      title: 'Node.js Express IDOR (Insecure Direct Object Reference)',
      language: 'javascript',
      category: 'OWASP A01:2021 - Broken Access Control',
      description: 'Missing tenant/ownership authorization check on document download.',
      code: `// Vulnerable Express Invoice API
app.get('/api/invoices/:invoiceId', async (req, res) => {
  const { invoiceId } = req.params;
  
  // INSECURE: Fetches by ID directly without checking if req.user.id owns this invoice!
  const invoice = await db.invoices.findOne({ id: invoiceId });
  
  if (!invoice) return res.status(404).json({ error: 'Invoice not found' });
  return res.json(invoice);
});`,
    },
  ];

  const [selectedSampleId, setSelectedSampleId] = useState<string>('sqli-php');
  const [code, setCode] = useState<string>(vulnerableSamples[0].code);
  const [language, setLanguage] = useState<string>(vulnerableSamples[0].language);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [report, setReport] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [scanStep, setScanStep] = useState<string>('');

  const handleSelectSample = (sample: VulnerableSample) => {
    setSelectedSampleId(sample.id);
    setCode(sample.code);
    setLanguage(sample.language);
    setReport(null);
  };

  const handleRunAudit = async () => {
    if (!code.trim()) return;

    setIsScanning(true);
    setReport(null);
    setScanStep('Parsing Abstract Syntax Tree (AST)...');

    setTimeout(() => {
      setScanStep('Analyzing untrusted data sources & sanitization sinks...');
    }, 800);

    setTimeout(() => {
      setScanStep('Cross-referencing CWE & OWASP Top 10 knowledge base...');
    }, 1800);

    try {
      const res = await fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          language,
          targetType: 'User Submitted Source Code Review',
        }),
      });

      const data = await res.json();
      if (data.report) {
        setReport(data.report);
      } else {
        setReport(`[ERROR]: ${data.error || 'Security audit execution failed.'}`);
      }
    } catch (err: any) {
      console.error('Audit failed:', err);
      setReport(`[AUDIT FAILED]: ${err?.message || 'Server communication error.'}`);
    } finally {
      setIsScanning(false);
      setScanStep('');
    }
  };

  const handleCopyReport = () => {
    if (!report) return;
    navigator.clipboard.writeText(report);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#050505]">
      {/* Header bar */}
      <div className="border-b border-[#1a1a1a] bg-[#0c0c0c] px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <ScanEye className="h-5 w-5 text-[#00ff41]" />
            <h2 className="font-mono text-base font-bold text-neutral-100 tracking-wider">
              VULNERABILITY SCANNER & CODE AUDIT
            </h2>
          </div>
          <p className="font-mono text-xs text-neutral-400 mt-0.5">
            Static Application Security Testing (SAST) & White Hat code remediation engine.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleRunAudit}
            disabled={isScanning}
            className="flex items-center gap-2 rounded bg-[#00ff41]/20 border border-[#00ff41] px-4 py-2 font-mono text-xs font-bold text-[#00ff41] hover:bg-[#00ff41]/30 transition-all shadow-[0_0_15px_rgba(0,255,65,0.25)] disabled:opacity-50"
          >
            {isScanning ? (
              <>
                <Sparkles className="h-4 w-4 animate-spin text-[#00ff41]" />
                <span>AUDITING...</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current text-[#00ff41]" />
                <span>START SECURITY AUDIT</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        {/* Left column: Samples & Code Editor */}
        <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-[#1a1a1a] flex flex-col bg-[#070707] overflow-hidden">
          {/* Preset vulnerable samples */}
          <div className="border-b border-[#1a1a1a] bg-[#090909] p-3">
            <div className="font-mono text-[10px] uppercase text-neutral-400 font-semibold mb-2 flex items-center justify-between">
              <span>Preloaded Vulnerability Scenarios</span>
              <span className="text-neutral-500 text-[9px]">Click to load</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {vulnerableSamples.map((sample) => (
                <button
                  key={sample.id}
                  onClick={() => handleSelectSample(sample)}
                  className={`text-left p-2 rounded border font-mono text-[11px] transition-all truncate ${
                    selectedSampleId === sample.id
                      ? 'border-[#00ff41]/60 bg-[#00ff41]/15 text-[#00ff41] font-semibold'
                      : 'border-[#1f1f1f] bg-[#0d0d0d] text-neutral-400 hover:border-[#333]'
                  }`}
                >
                  <div className="truncate">{sample.title}</div>
                  <div className="text-[9px] text-neutral-500 truncate mt-0.5">
                    {sample.category}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Editor Header */}
          <div className="flex items-center justify-between border-b border-[#1a1a1a] bg-[#0b0b0b] px-4 py-2 font-mono text-xs">
            <div className="flex items-center gap-2 text-neutral-300">
              <Code2 className="h-3.5 w-3.5 text-[#00ff41]" />
              <span>Target Source Code</span>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="bg-[#141414] border border-[#222] rounded px-2 py-0.5 font-mono text-[11px] text-neutral-300 focus:outline-none"
              >
                <option value="php">PHP</option>
                <option value="javascript">JavaScript / TypeScript</option>
                <option value="python">Python</option>
                <option value="sql">SQL</option>
                <option value="go">Go</option>
                <option value="c">C / C++</option>
                <option value="solidity">Solidity</option>
              </select>
              <button
                onClick={() => setCode('')}
                className="text-neutral-500 hover:text-neutral-300 transition-colors"
                title="Clear"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Code Textarea */}
          <div className="flex-1 p-3 bg-[#050505] flex flex-col">
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Paste code snippet here for automated security review..."
              className="flex-1 w-full resize-none font-mono text-xs bg-transparent text-neutral-200 border-none focus:outline-none leading-relaxed placeholder:text-neutral-600"
              spellCheck={false}
            />
          </div>
        </div>

        {/* Right column: Audit Report output */}
        <div className="lg:col-span-7 flex flex-col bg-[#070707] overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#1a1a1a] bg-[#0b0b0b] px-4 py-2 font-mono text-xs text-neutral-300">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-[#00ff41]" />
              <span className="font-semibold text-neutral-200">
                Security Audit Report & Hardened Patch
              </span>
            </div>
            {report && (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopyReport}
                  className="flex items-center gap-1 text-[11px] text-neutral-400 hover:text-white transition-colors"
                >
                  {copied ? (
                    <Check className="h-3 w-3 text-[#00ff41]" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  <span>{copied ? 'Copied' : 'Copy Report'}</span>
                </button>
                <button
                  onClick={() =>
                    onSendToChat(
                      `Let's analyze this security audit report in detail. Suggest additional defensive layers and unit tests: \n\n${report.slice(
                        0,
                        800
                      )}`
                    )
                  }
                  className="flex items-center gap-1 text-[11px] text-[#00ff41] hover:underline"
                >
                  <span>Discuss in Chat</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>

          {/* Audit report display */}
          <div className="flex-1 overflow-y-auto p-5 font-mono text-xs leading-relaxed">
            {isScanning ? (
              <div className="h-full flex flex-col items-center justify-center space-y-4 text-center">
                <div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-[#00ff41]/50 bg-[#00ff41]/10">
                  <ScanEye className="h-8 w-8 text-[#00ff41] animate-pulse" />
                  <span className="absolute inset-0 rounded-full border border-[#00ff41] animate-ping opacity-40"></span>
                </div>
                <div>
                  <div className="text-sm font-bold text-[#00ff41] tracking-wider">
                    ANALYZING CODE STRUCTURE...
                  </div>
                  <div className="text-neutral-400 text-xs mt-1 font-mono">
                    {scanStep}
                  </div>
                </div>
              </div>
            ) : report ? (
              <div
                className="markdown-body max-w-none text-neutral-300"
                dangerouslySetInnerHTML={{ __html: marked.parse(report) as string }}
              />
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 text-neutral-500">
                <ShieldCheck className="h-12 w-12 text-neutral-600 mb-3" />
                <div className="font-semibold text-neutral-400 text-sm">
                  SAST Audit Engine Ready
                </div>
                <p className="max-w-md text-xs mt-1 text-neutral-500">
                  Select one of the preloaded vulnerable scenarios or paste any source code (PHP, JS, Python, Go, C++, SQL), then click &quot;Start Security Audit&quot;.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
