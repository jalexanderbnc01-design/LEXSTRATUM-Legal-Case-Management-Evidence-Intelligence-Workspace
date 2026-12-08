import React, { useState } from 'react';
import {
  Camera,
  Cpu,
  Download,
  EyeOff,
  History,
  Link2,
  Lock,
  RotateCcw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import type {
  LexStratumDatabase,
  LocalAiRelayConfig,
  SlateConnectorConfig,
} from '../types/lexstratum';
import { generateSqliteSqlDump } from '../store/caseDatabase';

interface SettingsModuleProps {
  db: LexStratumDatabase;
  onImportDatabase: (imported: LexStratumDatabase) => void;
  onResetToBaseline: () => void;
  onToggleConnector: (connectorId: string) => void;
  onChangeConnectorSync: (connectorId: string, syncMode: SlateConnectorConfig['syncMode']) => void;
  onUpdateLocalRelay: (patch: Partial<LocalAiRelayConfig>) => void;
  onSaveSnapshot: (label: string) => void;
}

export const SettingsModule: React.FC<SettingsModuleProps> = ({
  db,
  onImportDatabase,
  onResetToBaseline,
  onToggleConnector,
  onChangeConnectorSync,
  onUpdateLocalRelay,
  onSaveSnapshot,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [snapshotLabel, setSnapshotLabel] = useState('');

  // Redaction Helper state
  const [rawRedactionInput, setRawRedactionInput] = useState('');
  const [redactedOutput, setRedactedOutput] = useState('');

  const downloadBlob = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    setImportSuccess(null);

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as LexStratumDatabase;
        if (!parsed.cases || !parsed.deficiencies || !parsed.evidenceFiles) {
          throw new Error('Invalid LEXSTRATUM backup structure.');
        }
        onImportDatabase(parsed);
        setImportSuccess(`Restored portfolio backup from ${file.name}.`);
      } catch (err: unknown) {
        setImportError(err instanceof Error ? err.message : 'Failed to parse JSON backup.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const runRedactionHelper = () => {
    let text = rawRedactionInput;
    // Mask SSN patterns
    text = text.replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[REDACTED-SSN]');
    // Mask phone numbers
    text = text.replace(/\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g, '[REDACTED-PHONE]');
    // Mask email addresses
    text = text.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[REDACTED-EMAIL]');
    // Mask 8+ digit account/routing numbers
    text = text.replace(/\b\d{8,17}\b/g, '[REDACTED-ACCT]');
    setRedactedOutput(text);
  };

  const hashedFilesCount = db.evidenceFiles.filter((e) => !e.sha256Hash.includes('[NYV')).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-[#E5E7EB]">
          Settings, Slate Ecosystem Connectors & Security Controls
        </h1>
        <p className="text-xs text-[#9CA3AF]">
          11 Slate integration adapters, Local AI Relay (Ollama / LM Studio), SHA-256 integrity audit, redaction helper, version snapshots, and append-only audit log
        </p>
      </div>

      {/* 11 Slate Ecosystem Connectors */}
      <section className="bg-[#222427] border border-[#292C30] rounded-md overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#292C30] bg-[#1B1D20] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Link2 className="w-4 h-4 text-[#3B82F6]" />
            <h2 className="text-sm font-semibold text-[#E5E7EB]">
              Slate Ecosystem Integration Connectors ({db.slateConnectors.length})
            </h2>
          </div>
          <span className="text-[11px] font-mono text-[#9CA3AF]">XELIME · E:\slate Bridge</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 p-4 text-xs">
          {db.slateConnectors.map((conn) => (
            <div
              key={conn.id}
              className="bg-[#17191C] border border-[#292C30] rounded p-3 flex flex-col justify-between gap-2.5"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-semibold text-[#E5E7EB]">{conn.name}</span>
                  <button
                    type="button"
                    onClick={() => onToggleConnector(conn.id)}
                    className={`px-2 py-0.5 rounded font-mono text-[10px] cursor-pointer ${
                      conn.enabled
                        ? 'bg-[#059669]/20 text-[#34D399] border border-[#059669]/40'
                        : 'bg-[#292C30] text-[#9CA3AF]'
                    }`}
                  >
                    {conn.enabled ? 'ENABLED' : 'STANDBY'}
                  </button>
                </div>
                <p className="text-[11px] text-[#9CA3AF] leading-snug">{conn.role}</p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#292C30]">
                <span className="text-[10px] font-mono text-[#60A5FA]">{conn.status}</span>
                <select
                  value={conn.syncMode}
                  onChange={(e) =>
                    onChangeConnectorSync(conn.id, e.target.value as SlateConnectorConfig['syncMode'])
                  }
                  className="bg-[#222427] border border-[#343941] rounded px-1.5 py-0.5 text-[11px] text-[#E5E7EB]"
                >
                  <option value="Manual">Manual</option>
                  <option value="Automatic Metadata">Automatic Metadata</option>
                  <option value="Bidirectional">Bidirectional</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Local AI Relay (Ollama / LM Studio) + Security Controls */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="bg-[#222427] border border-[#292C30] rounded-md p-5 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#06B6D4]" />
              <h2 className="text-sm font-semibold text-[#E5E7EB]">Local AI Relay (Ollama / LM Studio)</h2>
            </div>
            <button
              type="button"
              onClick={() => onUpdateLocalRelay({ enabled: !db.localAiRelay.enabled })}
              className={`px-2.5 py-1 rounded font-mono text-[11px] cursor-pointer ${
                db.localAiRelay.enabled
                  ? 'bg-[#059669]/20 text-[#34D399] border border-[#059669]/40'
                  : 'bg-[#17191C] text-[#9CA3AF] border border-[#343941]'
              }`}
            >
              {db.localAiRelay.enabled ? 'LOCAL RELAY ACTIVE' : 'CLOUD PROXY MODE'}
            </button>
          </div>
          <p className="text-[#9CA3AF]">
            Route sensitive `[CONF-PRIV]` analysis through a local OpenAI-compatible or Ollama endpoint on your machine, or use the default server-side Gemini proxy.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[#9CA3AF] mb-1">Provider Mode</label>
              <select
                value={db.localAiRelay.provider}
                onChange={(e) =>
                  onUpdateLocalRelay({ provider: e.target.value as LocalAiRelayConfig['provider'] })
                }
                className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
              >
                <option value="Gemini Cloud (Server Proxy)">Gemini Cloud (Server Proxy)</option>
                <option value="Ollama Local Relay">Ollama Local Relay</option>
                <option value="LM Studio Local Relay">LM Studio Local Relay</option>
              </select>
            </div>
            <div>
              <label className="block text-[#9CA3AF] mb-1">Model Identifier</label>
              <input
                type="text"
                value={db.localAiRelay.modelName}
                onChange={(e) => onUpdateLocalRelay({ modelName: e.target.value })}
                className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB] font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-[#9CA3AF] mb-1">Local Relay Endpoint URL</label>
            <input
              type="text"
              value={db.localAiRelay.endpointUrl}
              onChange={(e) => onUpdateLocalRelay({ endpointUrl: e.target.value })}
              placeholder="http://localhost:11434"
              className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB] font-mono"
            />
          </div>
        </div>

        {/* Security, Access Permissions & Version History */}
        <div className="bg-[#222427] border border-[#292C30] rounded-md p-5 space-y-3 text-xs">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#34D399]" />
            <h2 className="text-sm font-semibold text-[#E5E7EB]">
              Security Controls, Access Permissions & Version Snapshots
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-2.5 bg-[#17191C] border border-[#292C30] rounded p-3">
            <div>
              <span className="text-[#9CA3AF] block">SHA-256 Verified</span>
              <span className="font-mono text-[#34D399] font-semibold">
                {hashedFilesCount}/{db.evidenceFiles.length} slots
              </span>
            </div>
            <div>
              <span className="text-[#9CA3AF] block">[ORIG] Delete Guard</span>
              <span className="font-mono text-[#FBBF24] font-semibold">STRICT LOCKED</span>
            </div>
            <div>
              <span className="text-[#9CA3AF] block">Source Verification</span>
              <span className="font-mono text-[#60A5FA] font-semibold">
                {db.legalSources[0]?.verifiedDate || '2026-04-06'}
              </span>
            </div>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Snapshot label (e.g., Pre-Consultation Baseline)..."
              value={snapshotLabel}
              onChange={(e) => setSnapshotLabel(e.target.value)}
              className="flex-1 bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
            />
            <button
              type="button"
              onClick={() => {
                onSaveSnapshot(snapshotLabel.trim() || `Manual Snapshot (${new Date().toLocaleTimeString()})`);
                setSnapshotLabel('');
              }}
              className="px-3 py-1.5 rounded bg-[#3B82F6] hover:bg-[#2563EB] text-white font-medium flex items-center gap-1 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              Save Snapshot
            </button>
          </div>

          <div className="bg-[#17191C] border border-[#292C30] rounded divide-y divide-[#292C30] max-h-28 overflow-y-auto">
            {db.versionSnapshots.map((snap) => (
              <div key={snap.id} className="px-3 py-1.5 flex items-center justify-between text-[11px]">
                <span className="text-[#E5E7EB] font-medium">{snap.label}</span>
                <span className="font-mono text-[#9CA3AF]">
                  {snap.caseId} · {snap.readinessScore.toFixed(1)}% · {new Date(snap.timestamp).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Redaction Helper for [CONF-PRIV] / External Sharing */}
      <section className="bg-[#222427] border border-[#292C30] rounded-md p-5 space-y-3 text-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <EyeOff className="w-4 h-4 text-[#FBBF24]" />
            <h2 className="text-sm font-semibold text-[#E5E7EB]">
              PII & Sensitive Identifier Redaction Helper ([CONF-PRIV] Export Guard)
            </h2>
          </div>
          <button
            type="button"
            onClick={runRedactionHelper}
            disabled={!rawRedactionInput.trim()}
            className="px-3 py-1.5 rounded bg-[#D97706] hover:bg-[#B45309] disabled:opacity-40 text-white font-medium cursor-pointer"
          >
            Redact SSN / Phone / Email / Account #
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <textarea
            rows={3}
            placeholder="Paste draft text or exhibit excerpt containing SSN, phone numbers, emails, or bank/account digits..."
            value={rawRedactionInput}
            onChange={(e) => setRawRedactionInput(e.target.value)}
            className="bg-[#17191C] border border-[#343941] rounded p-2.5 text-[#E5E7EB] font-mono"
          />
          <textarea
            rows={3}
            readOnly
            placeholder="Redacted preview appears here..."
            value={redactedOutput}
            className="bg-[#17191C] border border-[#292C30] rounded p-2.5 text-[#34D399] font-mono"
          />
        </div>
      </section>

      {/* Backup, Portability & Baseline Reset */}
      <section className="bg-[#222427] border border-[#292C30] rounded-md p-5 space-y-4 text-xs">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#34D399]" />
          <h2 className="text-sm font-semibold text-[#E5E7EB]">
            Slate OS Data Portability (E:\slate Compatible)
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              downloadBlob(
                JSON.stringify(db, null, 2),
                `LEXSTRATUM_Backup_${new Date().toISOString().slice(0, 10)}.json`,
                'application/json'
              )
            }
            className="px-3 py-1.5 rounded bg-[#292C30] hover:bg-[#343941] border border-[#3B4047] text-[#E5E7EB] flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#60A5FA]" />
            Export Full JSON Backup
          </button>

          <button
            type="button"
            onClick={() =>
              downloadBlob(
                generateSqliteSqlDump(db),
                `LEXSTRATUM_SQLite_${new Date().toISOString().slice(0, 10)}.sql`,
                'application/sql'
              )
            }
            className="px-3 py-1.5 rounded bg-[#292C30] hover:bg-[#343941] border border-[#3B4047] text-[#E5E7EB] flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#34D399]" />
            Export SQLite Relational Dump (.SQL)
          </button>

          <label className="px-3 py-1.5 rounded bg-[#292C30] hover:bg-[#343941] border border-[#3B4047] text-[#E5E7EB] flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5 text-[#FBBF24]" />
            <span>Import JSON Backup</span>
            <input type="file" accept=".json" onChange={handleImportJson} className="hidden" />
          </label>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-3 py-1.5 rounded bg-[#17191C] hover:bg-[#EF4444]/15 border border-[#292C30] text-[#EF4444] flex items-center gap-1.5 cursor-pointer ml-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset to Baseline Portfolios
            </button>
          ) : (
            <div className="flex items-center gap-2 ml-auto bg-[#17191C] border border-[#EF4444]/50 rounded px-3 py-1.5">
              <span className="text-[#FCA5A5]">Confirm baseline reset?</span>
              <button
                type="button"
                onClick={() => {
                  onResetToBaseline();
                  setConfirmReset(false);
                }}
                className="px-2 py-0.5 rounded bg-[#EF4444] text-white font-medium cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="text-[#9CA3AF] hover:text-[#E5E7EB] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {importError && <p className="text-[#FCA5A5]">{importError}</p>}
        {importSuccess && <p className="text-[#34D399]">{importSuccess}</p>}
      </section>

      {/* Append-Only Audit Log */}
      <section className="bg-[#222427] border border-[#292C30] rounded-md overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#292C30] bg-[#1B1D20] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#3B82F6]" />
            <h2 className="text-sm font-semibold text-[#E5E7EB]">
              Immutable Append-Only Governance Audit Log ({db.auditLogs.length})
            </h2>
          </div>
          <span className="text-[11px] font-mono text-[#9CA3AF]">Slate Regimen Enforcement</span>
        </div>

        <div className="overflow-x-auto max-h-[460px] overflow-y-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#292C30] bg-[#1B1D20] text-[#9CA3AF]">
                <th className="py-2.5 px-4 font-medium">Timestamp</th>
                <th className="py-2.5 px-4 font-medium">Governance Tier</th>
                <th className="py-2.5 px-4 font-medium">Action</th>
                <th className="py-2.5 px-4 font-medium">Target</th>
                <th className="py-2.5 px-4 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#292C30]">
              {db.auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-[#26292D] transition-colors">
                  <td className="py-2.5 px-4 font-mono text-[11px] text-[#9CA3AF] whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-[11px] whitespace-nowrap">
                    <span
                      className={
                        log.governanceTier === 'Restricted Blocked'
                          ? 'text-[#EF4444]'
                          : log.governanceTier === 'Approval Required' || log.governanceTier === 'Manual Review Required'
                          ? 'text-[#FBBF24]'
                          : 'text-[#34D399]'
                      }
                    >
                      {log.governanceTier}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 font-mono text-[#E5E7EB]">{log.action}</td>
                  <td className="py-2.5 px-4 font-mono text-[#60A5FA]">{log.targetEntityId}</td>
                  <td className="py-2.5 px-4 text-[#D1D5DB]">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
