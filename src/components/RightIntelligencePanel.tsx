import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Bot,
  ChevronRight,
  Clock,
  FileWarning,
  Loader2,
  Scale,
  Send,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import type {
  AiAnalysisRecord,
  ApprovalRequest,
  EntityRefType,
  LexStratumDatabase,
  NavModuleId,
} from '../types/lexstratum';
import { detectContradictions, detectNyvGaps } from '../utils/readinessIndex';
import { EntityLinkButton } from './TierBadge';

export const AI_INTELLIGENCE_TOOLS = [
  'Employment Analyst',
  'HR Analyst',
  'Contract Analyst',
  'Legal Research Agent',
  'Wage Analyst',
  'Workplace Safety Analyst',
  'Accommodation Analyst',
  'Evidence Analyst',
  'Contradiction Analyst',
  'Employer Perspective Analyst',
  'Case Reviewer',
  'Legal Document Writer',
  'Deadline Monitor',
  'Resolution Planner',
  'Evidence Gap Detector',
  'Financial Analyzer',
  'Case Compiler',
] as const;

interface RightIntelligencePanelProps {
  db: LexStratumDatabase;
  activeModule: NavModuleId;
  onNavigate: (module: NavModuleId) => void;
  onSelectEntity: (type: EntityRefType, id: string) => void;
  onRecordAiAnalysis: (record: AiAnalysisRecord) => void;
  onProposeAiMutation: (mutation: {
    actionType: ApprovalRequest['actionType'];
    targetEntityId: string;
    proposedField: string;
    proposedValue: string;
    rationale: string;
  }) => void;
}

export const RightIntelligencePanel: React.FC<RightIntelligencePanelProps> = ({
  db,
  activeModule,
  onNavigate,
  onSelectEntity,
  onRecordAiAnalysis,
  onProposeAiMutation,
}) => {
  const [panelTab, setPanelTab] = useState<'context' | 'ai'>('context');
  const [selectedTool, setSelectedTool] = useState<string>('Evidence Gap Detector');
  const [promptInput, setPromptInput] = useState('');
  const [documentText, setDocumentText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const nyvGaps = detectNyvGaps(db);
  const contradictions = detectContradictions(db);
  const recentAnalyses = db.aiAnalyses.slice(0, 5);
  const deadlines = db.deadlines.filter(
    (d) => d.caseId === db.activeCaseId || db.activeCaseId === 'AMLEP-OH-COL-001'
  );
  const latestCounterarguments =
    recentAnalyses.find((a) => a.counterarguments && a.counterarguments.length > 0)?.counterarguments || [];

  const runTool = async (tool: string, customPrompt?: string) => {
    const query =
      (customPrompt ?? promptInput).trim() ||
      `Run ${tool} on active case ${db.activeCaseId} (${activeModule} context). Strictly classify findings by evidentiary tier, cite exact documents/pages or [NYV], and identify counterarguments.`;

    setIsLoading(true);
    setErrorMessage(null);
    setPanelTab('ai');

    try {
      const compactContext = {
        activeCase: db.cases.find((c) => c.id === db.activeCaseId),
        property: db.properties[0],
        lease: db.leases[0],
        deficiencies: db.deficiencies.map((d) => ({
          id: d.id,
          location: d.location,
          severity: d.severityTier,
          tier: d.tier,
          dateFirstNoticed: d.dateFirstNoticed,
          status: d.resolutionStatus,
        })),
        tickets: db.maintenanceRequests,
        communications: db.communications,
        employer: db.employerProfiles[0],
        workplaceIncidents: db.workplaceIncidents,
        employmentDocAnalyses: db.employmentDocAnalyses,
        compensationRecords: db.compensationRecords,
        safetyRecords: db.workplaceSafetyRecords,
        accommodations: db.accommodationRequests,
        evidenceSlots: db.evidenceFiles.map((e) => ({
          id: e.id,
          caseId: e.caseId,
          type: e.evidenceType,
          hashed: !e.sha256Hash.includes('[NYV'),
          tier: e.tier,
        })),
        deadlines,
      };

      const res = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolName: tool,
          prompt: query,
          caseContext: compactContext,
          documentText: documentText.trim() || undefined,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        model?: string;
        text?: string;
        functionCalls?: Array<{ name?: string; args?: Record<string, unknown> }>;
      };

      if (!res.ok) {
        throw new Error(data.error || `Server returned ${res.status}`);
      }

      let summary = data.text || '';
      let findings: AiAnalysisRecord['findings'] = [];
      let counterarguments: string[] = [];
      let counselQuestions: string[] = [];

      if (data.functionCalls && data.functionCalls.length > 0) {
        for (const fc of data.functionCalls) {
          if (fc.name === 'record_tool_analysis' && fc.args) {
            summary = String(fc.args.summary || summary);
            if (Array.isArray(fc.args.findings)) {
              findings = fc.args.findings as AiAnalysisRecord['findings'];
            }
            if (Array.isArray(fc.args.counterarguments)) {
              counterarguments = fc.args.counterarguments.map(String);
            }
            if (Array.isArray(fc.args.counselQuestions)) {
              counselQuestions = fc.args.counselQuestions.map(String);
            }
          } else if (fc.name === 'propose_case_mutation' && fc.args) {
            onProposeAiMutation({
              actionType:
                (fc.args.actionType as ApprovalRequest['actionType']) || 'UPDATE_VERIFIED_FACT',
              targetEntityId: String(fc.args.targetEntityId || 'DEF-001'),
              proposedField: String(fc.args.proposedField || 'notes'),
              proposedValue: String(fc.args.proposedValue || ''),
              rationale: String(fc.args.rationale || `Proposed by ${tool}`),
            });
          }
        }
      }

      onRecordAiAnalysis({
        id: `AI-${Date.now()}`,
        caseId: db.activeCaseId,
        toolName: tool,
        prompt: query,
        summary: summary || 'Analysis completed.',
        findings,
        counterarguments,
        counselQuestions,
        rawText: data.text,
        model: data.model || 'gemini-4-hydrogen',
        createdAt: new Date().toISOString(),
      });

      if (!customPrompt) setPromptInput('');
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to reach AI Legal Intelligence service.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <aside className="w-[360px] shrink-0 bg-[#1B1D20] border-l border-[#292C30] flex flex-col h-full overflow-hidden">
      {/* Segmented Inspector Mode Switch */}
      <div className="p-3 border-b border-[#292C30] bg-[#222427]">
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#17191C] rounded border border-[#292C30]">
          <button
            type="button"
            onClick={() => setPanelTab('context')}
            className={`py-1.5 px-2 rounded text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              panelTab === 'context'
                ? 'bg-[#292C30] text-[#E5E7EB]'
                : 'text-[#9CA3AF] hover:text-[#E5E7EB]'
            }`}
          >
            Case Intelligence
          </button>
          <button
            type="button"
            onClick={() => setPanelTab('ai')}
            className={`py-1.5 px-2 rounded text-xs font-medium transition-colors whitespace-nowrap flex items-center justify-center gap-1.5 cursor-pointer ${
              panelTab === 'ai'
                ? 'bg-[#292C30] text-[#E5E7EB]'
                : 'text-[#9CA3AF] hover:text-[#E5E7EB]'
            }`}
          >
            <Bot className="w-3.5 h-3.5 text-[#3B82F6]" />
            17 Legal Agents
          </button>
        </div>
      </div>

      {panelTab === 'context' ? (
        <div className="flex-1 overflow-y-auto p-3.5 space-y-5">
          {/* 1. Case Findings & Contradictions */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#E5E7EB] flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-[#D97706]" />
                Case Findings & Contradictions
              </h3>
              <span className="font-mono text-[11px] text-[#FBBF24] tabular-nums">{contradictions.length}</span>
            </div>
            <div className="space-y-1.5">
              {contradictions.slice(0, 3).map((c) => (
                <div key={c.id} className="bg-[#222427] border border-[#D97706]/35 rounded p-2.5 space-y-1.5">
                  <div className="text-xs font-medium text-[#FBBF24]">{c.title}</div>
                  <p className="text-[11px] text-[#D1D5DB] leading-relaxed">{c.description}</p>
                  <div className="flex flex-wrap gap-1">
                    {c.entityRefs.map((refId) => (
                      <EntityLinkButton
                        key={refId}
                        type={
                          refId.startsWith('TKT-')
                            ? 'ticket'
                            : refId.startsWith('DEF-')
                            ? 'deficiency'
                            : refId.startsWith('CAP-')
                            ? 'corrective_action'
                            : refId.startsWith('COMM-')
                            ? 'communication'
                            : 'evidence'
                        }
                        id={refId}
                        onSelect={onSelectEntity}
                        subtle
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 2. Legal References */}
          <section className="space-y-2 pt-2 border-t border-[#292C30]">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#E5E7EB] flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-[#3B82F6]" />
                Legal References
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('legal-library')}
                className="text-[11px] text-[#60A5FA] hover:underline cursor-pointer"
              >
                Open Library ({db.legalSources.length})
              </button>
            </div>
            <div className="space-y-1.5">
              {db.legalSources.slice(0, 4).map((src) => (
                <div key={src.id} className="bg-[#222427] border border-[#2E3238] rounded p-2.5">
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#60A5FA] mb-0.5">
                    <span>{src.citation}</span>
                    <span className="text-[#34D399]">VERIFIED</span>
                  </div>
                  <div className="text-xs text-[#E5E7EB] font-medium">{src.title}</div>
                </div>
              ))}
            </div>
          </section>

          {/* 3. Missing Evidence */}
          <section className="space-y-2 pt-2 border-t border-[#292C30]">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#E5E7EB] flex items-center gap-1.5">
                <FileWarning className="w-3.5 h-3.5 text-[#D97706]" />
                Missing Evidence ([NYV])
              </h3>
              <span className="font-mono text-[11px] text-[#9CA3AF] tabular-nums">{nyvGaps.length} open</span>
            </div>
            <div className="space-y-1.5">
              {nyvGaps.map((gap) => (
                <button
                  key={gap.id}
                  type="button"
                  onClick={() =>
                    onNavigate(
                      gap.module === 'Evidence Center'
                        ? 'evidence-center'
                        : gap.module === 'Employment'
                        ? 'employment'
                        : gap.module === 'Case Manager'
                        ? 'case-manager'
                        : gap.module === 'Action Center'
                        ? 'action-center'
                        : 'property-assessment'
                    )
                  }
                  className="w-full text-left bg-[#222427] hover:bg-[#292C30] border border-[#2E3238] rounded p-2.5 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span
                      className={`text-[10px] font-mono font-medium ${
                        gap.priority === 'Critical' ? 'text-[#FBBF24]' : 'text-[#9CA3AF]'
                      }`}
                    >
                      {gap.priority.toUpperCase()} · {gap.module}
                    </span>
                    <ChevronRight className="w-3 h-3 text-[#6B7280]" />
                  </div>
                  <p className="text-xs text-[#E5E7EB] leading-snug">{gap.label}</p>
                </button>
              ))}
            </div>
          </section>

          {/* 4. Counterarguments */}
          <section className="space-y-2 pt-2 border-t border-[#292C30]">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#E5E7EB] flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5 text-[#06B6D4]" />
                Counterarguments
              </h3>
              <button
                type="button"
                onClick={() =>
                  runTool(
                    'Employer Perspective Analyst',
                    'Evaluate likely employer/landlord defenses, documentation gaps, and neutral evidentiary counterarguments.'
                  )
                }
                className="text-[11px] text-[#60A5FA] hover:underline cursor-pointer"
              >
                Analyze Defenses
              </button>
            </div>
            {latestCounterarguments.length > 0 ? (
              <div className="bg-[#222427] border border-[#2E3238] rounded p-2.5 space-y-1 text-[11px] text-[#D1D5DB]">
                {latestCounterarguments.map((c, idx) => (
                  <p key={idx}>• {c}</p>
                ))}
              </div>
            ) : (
              <div className="bg-[#222427] border border-[#2E3238] rounded p-2.5 text-[11px] text-[#9CA3AF]">
                Run Employer Perspective Analyst or Defense check to map counterparty defenses before consultation.
              </div>
            )}
          </section>

          {/* 5. Suggested Actions */}
          <section className="space-y-2 pt-2 border-t border-[#292C30]">
            <h3 className="text-xs font-semibold text-[#E5E7EB]">Suggested Actions</h3>
            <div className="space-y-1.5 text-xs">
              <button
                type="button"
                onClick={() => onNavigate('evidence-center')}
                className="w-full text-left bg-[#222427] hover:bg-[#292C30] border border-[#2E3238] rounded p-2.5 text-[#D1D5DB] cursor-pointer"
              >
                1. Upload primary executed agreements & timestamped media to convert [NYV] slots to [VERIFIED FACT].
              </button>
              <button
                type="button"
                onClick={() => onNavigate('agencies')}
                className="w-full text-left bg-[#222427] hover:bg-[#292C30] border border-[#2E3238] rounded p-2.5 text-[#D1D5DB] cursor-pointer"
              >
                2. Compare pathways in Resolution Simulator & audit Agency prerequisites.
              </button>
              <button
                type="button"
                onClick={() =>
                  runTool('Evidence Gap Detector', 'Audit all [NYV] gaps and prioritize pre-consultation evidence.')
                }
                className="w-full text-left bg-[#222427] hover:bg-[#292C30] border border-[#3B82F6]/40 rounded p-2.5 text-[#60A5FA] cursor-pointer"
              >
                3. Run Evidence Gap Detector across active case.
              </button>
            </div>
          </section>

          {/* 6. Deadline Alerts */}
          <section className="space-y-2 pt-2 border-t border-[#292C30]">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#E5E7EB] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#FBBF24]" />
                Deadline Alerts
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('deadlines')}
                className="text-[11px] text-[#60A5FA] hover:underline cursor-pointer"
              >
                All Deadlines ({deadlines.length})
              </button>
            </div>
            <div className="space-y-1.5">
              {deadlines.slice(0, 3).map((dl) => (
                <div key={dl.id} className="bg-[#222427] border border-[#2E3238] rounded p-2 text-[11px]">
                  <div className="flex items-center justify-between font-mono text-[#FBBF24]">
                    <span>{dl.id}</span>
                    <span>{dl.dueDate}</span>
                  </div>
                  <div className="text-[#E5E7EB] font-medium truncate">{dl.title}</div>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* 17-Agent Tool Selector & Document Excerpt Analyzer */}
          <div className="p-3 border-b border-[#292C30] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#9CA3AF] flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5 text-[#3B82F6]" />
                17 Specialized Legal Agents
              </span>
              <span className="text-[11px] font-mono text-[#9CA3AF]">
                {db.localAiRelay.enabled ? db.localAiRelay.provider : 'Gemini Proxy'}
              </span>
            </div>
            <select
              value={selectedTool}
              onChange={(e) => setSelectedTool(e.target.value)}
              className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-xs text-[#E5E7EB]"
            >
              {AI_INTELLIGENCE_TOOLS.map((tool) => (
                <option key={tool} value={tool}>
                  {tool}
                </option>
              ))}
            </select>

            <textarea
              rows={2}
              value={documentText}
              onChange={(e) => setDocumentText(e.target.value)}
              placeholder="Optional: Paste agreement/handbook/notice excerpt for clause-by-clause citation..."
              className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[11px] text-[#E5E7EB] placeholder-[#6B7280]"
            />

            <div className="flex gap-2">
              <input
                type="text"
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !isLoading) {
                    runTool(selectedTool);
                  }
                }}
                placeholder="Ask Assistant..."
                className="flex-1 bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-xs text-[#E5E7EB] placeholder-[#6B7280]"
              />
              <button
                type="button"
                disabled={isLoading}
                onClick={() => runTool(selectedTool)}
                className="px-3 py-1.5 rounded bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-50 text-white text-xs font-medium flex items-center gap-1 cursor-pointer shrink-0"
              >
                {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                Run
              </button>
            </div>
            <p className="text-[11px] text-[#9CA3AF] leading-snug">
              Evidentiary guardrail: Separates Verified Facts, Allegations, Potential Legal Issues, & Specialist Review.
            </p>
          </div>

          {/* Results Stream */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {errorMessage && (
              <div className="bg-[#EF4444]/10 border border-[#EF4444]/40 rounded p-3 text-xs text-[#FCA5A5] space-y-1">
                <div className="font-medium flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  AI Service Notice
                </div>
                <p>{errorMessage}</p>
              </div>
            )}

            {recentAnalyses.length === 0 && !isLoading && !errorMessage ? (
              <div className="bg-[#222427] border border-[#292C30] rounded p-4 text-xs text-[#9CA3AF] space-y-2">
                <p className="text-[#E5E7EB] font-medium">Ready for Evidentiary Analysis</p>
                <p>
                  Select any of the 17 specialized legal agents above or paste a document excerpt to run structured, tier-classified analysis.
                </p>
              </div>
            ) : (
              recentAnalyses.map((item) => (
                <div key={item.id} className="bg-[#222427] border border-[#2E3238] rounded p-3 space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-[#60A5FA] font-medium">{item.toolName}</span>
                    <span className="text-[#9CA3AF]">{new Date(item.createdAt).toLocaleTimeString()}</span>
                  </div>
                  <p className="text-xs text-[#E5E7EB] leading-relaxed">{item.summary}</p>
                  {item.findings.length > 0 && (
                    <div className="space-y-1.5 pt-1 border-t border-[#292C30]">
                      {item.findings.map((f, idx) => (
                        <div key={idx} className="bg-[#17191C] border border-[#292C30] rounded p-2 text-[11px] space-y-1">
                          <div className="flex items-center justify-between gap-2 font-mono">
                            <span
                              className={
                                f.classification.includes('VERIFIED')
                                  ? 'text-[#34D399]'
                                  : f.classification.includes('ALLEGATION')
                                  ? 'text-[#FBBF24]'
                                  : f.classification.includes('LEGAL')
                                  ? 'text-[#60A5FA]'
                                  : 'text-[#22D3EE]'
                              }
                            >
                              {f.classification}
                            </span>
                            <span className="text-[#9CA3AF]">{f.entityRef}</span>
                          </div>
                          <p className="text-[#D1D5DB]">{f.statement}</p>
                          {f.recommendedAction && (
                            <p className="text-[#9CA3AF]">Next: {f.recommendedAction}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  {item.counterarguments && item.counterarguments.length > 0 && (
                    <div className="pt-1 border-t border-[#292C30] text-[11px] text-[#9CA3AF] space-y-1">
                      <span className="text-[#06B6D4] font-medium block">Counterarguments & Defenses:</span>
                      {item.counterarguments.map((c, idx) => (
                        <p key={idx}>• {c}</p>
                      ))}
                    </div>
                  )}
                  {item.counselQuestions && item.counselQuestions.length > 0 && (
                    <div className="pt-1 border-t border-[#292C30] text-[11px] text-[#9CA3AF] space-y-1">
                      <span className="text-[#60A5FA] font-medium block">Counsel Review Questions:</span>
                      {item.counselQuestions.map((q, idx) => (
                        <p key={idx}>• {q}</p>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </aside>
  );
};
