import React, { useState } from 'react';
import {
  Grid,
  Shield,
  AlertTriangle,
  Lock,
  Search,
  ExternalLink,
  ChevronRight,
  Send,
  Eye,
  FileCode,
} from 'lucide-react';

interface MatrixModuleProps {
  onSendToChat: (query: string) => void;
}

interface ThreatItem {
  id: string;
  name: string;
  tactic: string;
  mitreId: string;
  severity: 'Critical' | 'High' | 'Medium';
  description: string;
  detection: string;
  mitigation: string;
}

export const MatrixModule: React.FC<MatrixModuleProps> = ({ onSendToChat }) => {
  const [selectedTactic, setSelectedTactic] = useState<string>('All');
  const [activeItem, setActiveItem] = useState<ThreatItem | null>(null);

  const threatItems: ThreatItem[] = [
    {
      id: 't1190',
      name: 'Exploit Public-Facing Application',
      tactic: 'Initial Access',
      mitreId: 'T1190',
      severity: 'Critical',
      description:
        'Adversaries may attempt to exploit a vulnerability or weakness in an Internet-facing computer or program (e.g. Log4Shell, SQLi, unpatched CMS).',
      detection:
        'Monitor web server access logs for anomalous character sequences, unusual outbound sockets, or spikes in 500 error responses.',
      mitigation:
        'Deploy Web Application Firewall (WAF), enforce strict input validation, patch perimeter services within 24h of zero-day disclosures.',
    },
    {
      id: 't1059',
      name: 'Command and Scripting Interpreter',
      tactic: 'Execution',
      mitreId: 'T1059',
      severity: 'High',
      description:
        'Adversaries may abuse command and script interpreters (PowerShell, Bash, Python, Windows cmd) to execute arbitrary commands.',
      detection:
        'Enable PowerShell Script Block Logging (EID 4104), audit Linux execve syscalls with auditd/sysmon-for-linux.',
      mitigation:
        'Constrained Language Mode in PowerShell, AppLocker / Software Restriction Policies, disable unnecessary shell binaries for web service accounts.',
    },
    {
      id: 't1078',
      name: 'Valid Accounts Abuse',
      tactic: 'Defense Evasion / Persistence',
      mitreId: 'T1078',
      severity: 'High',
      description:
        'Adversaries may steal and obtain legitimate credentials of existing accounts to bypass defenses without triggering intrusion alerts.',
      detection:
        'Unusual geo-velocity logins (e.g., login from UK and US within 10 minutes), impossible travel, off-hours administrative access.',
      mitigation:
        'Enforce FIDO2 / WebAuthn Hardware MFA, implement Just-In-Time (JIT) privileged access management, rotate service account credentials.',
    },
    {
      id: 't1003',
      name: 'OS Credential Dumping (LSASS / Shadow)',
      tactic: 'Credential Access',
      mitreId: 'T1003',
      severity: 'Critical',
      description:
        'Adversaries may dump credentials from the LSASS memory process (Mimikatz) or /etc/shadow on Linux to obtain hashed or plaintext passwords.',
      detection:
        'Sysmon Event ID 10 (ProcessAccess to lsass.exe with PROCESS_VM_READ permissions).',
      mitigation:
        'Enable Windows Credential Guard (Virtualization-Based Security), restrict SeDebugPrivilege, enforce strict file permissions on /etc/shadow (chmod 600).',
    },
    {
      id: 't1021',
      name: 'Remote Services & Lateral Movement',
      tactic: 'Lateral Movement',
      mitreId: 'T1021',
      severity: 'High',
      description:
        'Adversaries may use legitimate remote services like SMB/Windows Admin Shares, RDP, SSH, or WinRM to move laterally within internal networks.',
      detection:
        'Monitor Event ID 4624 (Logon Type 3 or 10), track unusual inter-workstation SMB/RDP connections.',
      mitigation:
        'Micro-segmentation, block workstation-to-workstation SMB (TCP 445), implement Jump Hosts with session recording for all administrative jumps.',
    },
    {
      id: 't1041',
      name: 'Exfiltration Over C2 Channel',
      tactic: 'Exfiltration',
      mitreId: 'T1041',
      severity: 'Critical',
      description:
        'Adversaries may steal sensitive data by transmitting it over an established Command and Control (C2) channel or encrypted DNS/HTTPS tunnels.',
      detection:
        'DLP alerts for bulk binary transfers, outbound high-volume TLS flows to unregistered domain reputations, DNS tunneling entropy analysis.',
      mitigation:
        'TLS inspection proxies, strict egress filtering, behavioral network baseline anomaly detection.',
    },
  ];

  const tactics = ['All', 'Initial Access', 'Execution', 'Credential Access', 'Lateral Movement', 'Exfiltration'];

  const filtered =
    selectedTactic === 'All'
      ? threatItems
      : threatItems.filter((i) => i.tactic === selectedTactic);

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#050505]">
      {/* Header bar */}
      <div className="border-b border-[#1a1a1a] bg-[#0c0c0c] px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Grid className="h-5 w-5 text-[#00ff41]" />
            <h2 className="font-mono text-base font-bold text-neutral-100 tracking-wider">
              TACTICAL THREAT MATRIX (MITRE ATT&amp;CK &amp; OWASP)
            </h2>
          </div>
          <p className="font-mono text-xs text-neutral-400 mt-0.5">
            Adversary tactics, technique detection signatures, and defensive countermeasures.
          </p>
        </div>

        {/* Tactic filter */}
        <div className="flex flex-wrap items-center gap-1.5 bg-[#080808] border border-[#1a1a1a] p-1 rounded-lg">
          {tactics.map((tac) => (
            <button
              key={tac}
              onClick={() => setSelectedTactic(tac)}
              className={`px-2.5 py-1 rounded font-mono text-xs transition-colors ${
                selectedTactic === tac
                  ? 'bg-[#00ff41]/20 text-[#00ff41] font-bold border border-[#00ff41]/40'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              {tac}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        {/* Techniques list */}
        <div className="lg:col-span-6 border-b lg:border-b-0 lg:border-r border-[#1a1a1a] p-4 overflow-y-auto space-y-3 bg-[#070707]">
          {filtered.map((item) => (
            <div
              key={item.id}
              onClick={() => setActiveItem(item)}
              className={`p-3.5 rounded-lg border font-mono cursor-pointer transition-all ${
                activeItem?.id === item.id
                  ? 'border-[#00ff41] bg-[#00ff41]/10 shadow-[0_0_15px_rgba(0,255,65,0.15)]'
                  : 'border-[#1a1a1a] bg-[#0c0c0c] hover:border-[#333] hover:bg-[#0e0e0e]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] bg-[#141414] border border-[#222] px-1.5 py-0.5 rounded text-[#00ff41] font-bold">
                    {item.mitreId}
                  </span>
                  <span className="text-xs font-bold text-neutral-100">
                    {item.name}
                  </span>
                </div>
                <span
                  className={`text-[9px] px-1.5 py-0.2 rounded border uppercase font-bold shrink-0 ${
                    item.severity === 'Critical'
                      ? 'border-red-500/50 bg-red-950/40 text-red-400'
                      : 'border-amber-500/50 bg-amber-950/40 text-amber-400'
                  }`}
                >
                  {item.severity}
                </span>
              </div>

              <p className="text-[11px] text-neutral-400 mt-2 line-clamp-2">
                {item.description}
              </p>

              <div className="mt-2.5 flex items-center justify-between text-[10px] text-neutral-500">
                <span>TACTIC: <span className="text-neutral-300">{item.tactic}</span></span>
                <span className="text-[#00ff41] flex items-center gap-0.5">
                  View Signatures &rarr;
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Detailed mitigation & detection */}
        <div className="lg:col-span-6 p-6 overflow-y-auto bg-[#050505] font-mono text-xs">
          {activeItem ? (
            <div className="space-y-4">
              <div className="border-b border-[#1a1a1a] pb-3">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[#00ff41]/20 border border-[#00ff41]/40 px-2 py-0.5 text-xs text-[#00ff41] font-bold">
                    {activeItem.mitreId}
                  </span>
                  <h3 className="text-sm font-bold text-neutral-100">
                    {activeItem.name}
                  </h3>
                </div>
                <div className="text-neutral-400 text-xs mt-1">
                  Primary Kill Chain Tactic: <strong className="text-white">{activeItem.tactic}</strong>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-neutral-400 font-bold uppercase text-[11px]">
                  Adversary Mechanism &amp; Impact
                </div>
                <p className="text-neutral-300 bg-[#0c0c0c] border border-[#1a1a1a] p-3 rounded leading-relaxed text-xs">
                  {activeItem.description}
                </p>
              </div>

              <div className="space-y-2">
                <div className="text-amber-400 font-bold uppercase text-[11px] flex items-center gap-1.5">
                  <Eye className="h-3.5 w-3.5" />
                  <span>Blue Team Detection &amp; SIEM Signatures</span>
                </div>
                <p className="text-neutral-300 bg-[#0c0c0c] border border-[#1a1a1a] p-3 rounded leading-relaxed text-xs">
                  {activeItem.detection}
                </p>
              </div>

              <div className="space-y-2">
                <div className="text-[#00ff41] font-bold uppercase text-[11px] flex items-center gap-1.5">
                  <Shield className="h-3.5 w-3.5" />
                  <span>Defensive Hardening &amp; Remediation</span>
                </div>
                <p className="text-neutral-300 bg-[#0c0c0c] border border-[#1a1a1a] p-3 rounded leading-relaxed text-xs">
                  {activeItem.mitigation}
                </p>
              </div>

              <div className="pt-3 border-t border-[#1a1a1a] flex justify-end">
                <button
                  onClick={() =>
                    onSendToChat(
                      `Provide a deep tactical breakdown of MITRE technique ${activeItem.mitreId} (${activeItem.name}) in tactic "${activeItem.tactic}". Include concrete defensive Sigma rules and red-team evasion detection points.`
                    )
                  }
                  className="flex items-center gap-2 rounded bg-[#00ff41]/20 border border-[#00ff41] px-4 py-2 font-bold text-[#00ff41] hover:bg-[#00ff41]/30 transition-colors shadow-[0_0_10px_rgba(0,255,65,0.2)]"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Brief with Predator AI</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 text-neutral-500">
              <Grid className="h-12 w-12 text-neutral-600 mb-3" />
              <div className="text-neutral-300 font-bold text-sm">
                Select a Technique
              </div>
              <p className="text-xs text-neutral-500 mt-1 max-w-sm">
                Click any technique on the left to view detection rules, SIEM queries, and defensive hardening.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
