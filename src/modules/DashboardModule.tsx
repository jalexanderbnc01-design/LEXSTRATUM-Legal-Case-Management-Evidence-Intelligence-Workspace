import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  Building2,
  CheckSquare,
  Clock,
  FileWarning,
  Scale,
  ShieldCheck,
  Square,
} from 'lucide-react';
import type { EntityRefType, LexStratumDatabase, NavModuleId } from '../types/lexstratum';
import { computeReadinessIndex, detectContradictions, isNyv } from '../utils/readinessIndex';
import { EntityLinkButton, TierTag } from '../components/TierBadge';

interface DashboardModuleProps {
  db: LexStratumDatabase;
  onNavigate: (module: NavModuleId) => void;
  onSelectEntity: (type: EntityRefType, id: string) => void;
  onToggleChecklistItem: (itemId: string) => void;
  onSwitchCase: (caseId: string) => void;
}

export const DashboardModule: React.FC<DashboardModuleProps> = ({
  db,
  onNavigate,
  onSelectEntity,
  onToggleChecklistItem,
  onSwitchCase,
}) => {
  const activeCase = db.cases.find((c) => c.id === db.activeCaseId) || db.cases[0];
  const isEmployment =
    activeCase.id === 'EMP-OH-COL-001' ||
    activeCase.templateCategory === 'Employment & HR' ||
    activeCase.templateCategory === 'Employment Law' ||
    activeCase.templateCategory === 'Human Resources' ||
    activeCase.templateCategory === 'Labor Law' ||
    activeCase.templateCategory === 'Workplace Safety' ||
    activeCase.templateCategory === 'Disability & Accommodations' ||
    activeCase.templateCategory === 'Discrimination & Retaliation';
  const readiness = computeReadinessIndex(db);
  const contradictions = detectContradictions(db);

  const openDefs = db.deficiencies.filter(
    (d) => d.caseId === activeCase.id && d.resolutionStatus !== 'Closed — Verified'
  );
  const p1Count = openDefs.filter((d) => d.severityTier === 'Priority 1').length;
  const p2Count = openDefs.filter((d) => d.severityTier === 'Priority 2').length;
  const p3Count = openDefs.filter((d) => d.severityTier === 'Priority 3').length;

  const verifiedDamages = db.financialDamages
    .filter((f) => f.caseId === activeCase.id && f.isReceiptedVerified)
    .reduce((sum, f) => sum + f.amount, 0);

  const unagreedCaps = db.correctiveActions.filter(
    (c) => c.caseId === activeCase.id && c.agreementStatus !== 'Management-Agreed [MGMT-AGREED]'
  );

  const hashedEvidence = db.evidenceFiles.filter(
    (e) => e.caseId === activeCase.id && !isNyv(e.sha256Hash)
  ).length;
  const totalEvidence = db.evidenceFiles.filter((e) => e.caseId === activeCase.id).length;

  const checklistCompleted = db.baselineChecklistItems.filter((i) => i.completed).length;

  return (
    <div className="space-y-6">
      {/* Active Case Cards (Housing Case + Employment Case + Custom Workspaces) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[#E5E7EB] uppercase tracking-wider">
            Active Case Workspaces ({db.cases.length})
          </span>
          <button
            type="button"
            onClick={() => onNavigate('all-cases')}
            className="text-[#60A5FA] hover:underline cursor-pointer"
          >
            Manage All Workspaces & Practice Areas
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {db.cases.map((c) => {
            const isSelected = c.id === activeCase.id;
            const isEmp =
              c.id === 'EMP-OH-COL-001' ||
              c.templateCategory === 'Employment & HR' ||
              c.templateCategory === 'Employment Law' ||
              c.templateCategory === 'Human Resources' ||
              c.templateCategory === 'Labor Law' ||
              c.templateCategory === 'Workplace Safety' ||
              c.templateCategory === 'Disability & Accommodations' ||
              c.templateCategory === 'Discrimination & Retaliation';
            return (
              <div
                key={c.id}
                className={`bg-[#222427] border rounded-md p-4 flex flex-col justify-between gap-3 transition-colors ${
                  isSelected ? 'border-[#3B82F6]' : 'border-[#292C30] hover:border-[#3B4047]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="text-[#60A5FA] font-semibold flex items-center gap-1.5">
                      {isEmp ? <Briefcase className="w-3.5 h-3.5" /> : <Building2 className="w-3.5 h-3.5" />}
                      {isEmp ? 'Employment Case' : 'Housing Case'} · {c.portfolioCode}
                    </span>
                    <span className={isSelected ? 'text-[#34D399]' : 'text-[#9CA3AF]'}>
                      {isSelected ? 'ACTIVE' : c.confidentialityTier}
                    </span>
                  </div>
                  <h2 className="text-sm font-semibold text-[#E5E7EB]">{c.title}</h2>
                  <p className="text-xs text-[#9CA3AF] line-clamp-2">{c.summary}</p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#292C30] text-xs">
                  <span className="font-mono text-[11px] text-[#9CA3AF]">
                    {c.jurisdiction} · {c.revision}
                  </span>
                  <div className="flex items-center gap-2">
                    {!isSelected && (
                      <button
                        type="button"
                        onClick={() => onSwitchCase(c.id)}
                        className="px-2.5 py-1 rounded bg-[#292C30] hover:bg-[#343941] text-[#E5E7EB] cursor-pointer"
                      >
                        Activate
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onSwitchCase(c.id);
                        onNavigate(isEmp ? 'employment' : 'housing');
                      }}
                      className="px-2.5 py-1 rounded bg-[#3B82F6]/20 hover:bg-[#3B82F6]/30 border border-[#3B82F6]/40 text-[#60A5FA] cursor-pointer"
                    >
                      Open Workspace
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Case Identity & Readiness Banner */}
      <section className="bg-[#222427] border border-[#292C30] rounded-md p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#9CA3AF]">
            <span className="text-[#E5E7EB] font-semibold">{activeCase.portfolioCode}</span>
            <span>·</span>
            <span>{activeCase.revision}</span>
            <span>·</span>
            <span>{activeCase.jurisdiction}, {activeCase.county}, {activeCase.state}</span>
            <span>·</span>
            <span className="text-[#FBBF24]">{activeCase.confidentialityTier}</span>
          </div>
          <h1 className="text-xl font-semibold text-[#E5E7EB] tracking-tight">{activeCase.title}</h1>
          <p className="text-xs text-[#9CA3AF] leading-relaxed">{activeCase.summary}</p>
        </div>

        <div className="bg-[#17191C] border border-[#292C30] rounded-md p-4 min-w-[260px] shrink-0">
          <div className="flex items-baseline justify-between gap-4 mb-1.5">
            <span className="text-xs font-medium text-[#9CA3AF]">Case Readiness Index</span>
            <span className="text-2xl font-mono font-bold text-[#E5E7EB] tabular-nums">
              {readiness.totalScore.toFixed(1)}%
            </span>
          </div>
          <div className="w-full h-1.5 bg-[#292C30] rounded overflow-hidden mb-2">
            <div
              className="h-full bg-[#3B82F6] transition-all"
              style={{ width: `${Math.min(100, readiness.totalScore)}%` }}
            />
          </div>
          <p className="text-[11px] text-[#9CA3AF] leading-snug">
            Internal documentation completeness metric only — NOT a legal win-rate prediction.
          </p>
        </div>
      </section>

      {/* Primary KPI Summary Strip */}
      {isEmployment ? (
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          <button
            type="button"
            onClick={() => onNavigate('employment')}
            className="text-left bg-[#222427] hover:bg-[#26292D] border border-[#292C30] rounded-md p-4 transition-colors cursor-pointer"
          >
            <div className="text-xs text-[#9CA3AF] mb-1">Workplace Incidents (17-Field)</div>
            <div className="text-2xl font-mono font-semibold text-[#E5E7EB] tabular-nums mb-1.5">
              {db.workplaceIncidents.length}
            </div>
            <div className="text-[11px] text-[#9CA3AF]">HR, safety, compensation & conduct log</div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('employment')}
            className="text-left bg-[#222427] hover:bg-[#26292D] border border-[#292C30] rounded-md p-4 transition-colors cursor-pointer"
          >
            <div className="text-xs text-[#9CA3AF] mb-1">Employment Docs Analyzed</div>
            <div className="text-2xl font-mono font-semibold text-[#60A5FA] tabular-nums mb-1.5">
              {db.employmentDocAnalyses.length}
            </div>
            <div className="text-[11px] text-[#9CA3AF]">Cited by document, page & section</div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('agencies')}
            className="text-left bg-[#222427] hover:bg-[#26292D] border border-[#292C30] rounded-md p-4 transition-colors cursor-pointer"
          >
            <div className="text-xs text-[#9CA3AF] mb-1">Oversight Agencies Indexed</div>
            <div className="text-2xl font-mono font-semibold text-[#FBBF24] tabular-nums mb-1.5">
              {db.governmentAgencies.length}
            </div>
            <div className="text-[11px] text-[#9CA3AF]">EEOC, OSHA, DOL, NLRB, OCRC & courts</div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('evidence-center')}
            className="text-left bg-[#222427] hover:bg-[#26292D] border border-[#292C30] rounded-md p-4 transition-colors cursor-pointer"
          >
            <div className="text-xs text-[#9CA3AF] mb-1">SHA-256 Hashed Evidence</div>
            <div className="text-2xl font-mono font-semibold text-[#E5E7EB] tabular-nums mb-1.5">
              {hashedEvidence}/{totalEvidence}
            </div>
            <div className="text-[11px] text-[#9CA3AF]">
              {Math.max(0, totalEvidence - hashedEvidence)} slots [NYV — Pending Upload]
            </div>
          </button>
        </section>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          <button
            type="button"
            onClick={() => onNavigate('property-assessment')}
            className="text-left bg-[#222427] hover:bg-[#26292D] border border-[#292C30] rounded-md p-4 transition-colors cursor-pointer"
          >
            <div className="text-xs text-[#9CA3AF] mb-1">Open Deficiencies (MDR)</div>
            <div className="text-2xl font-mono font-semibold text-[#E5E7EB] tabular-nums mb-1.5">
              {openDefs.length}
            </div>
            <div className="text-[11px] font-mono text-[#D1D5DB] flex items-center gap-2">
              <span className="text-[#FBBF24]">P1: {p1Count}</span>
              <span>·</span>
              <span className="text-[#60A5FA]">P2: {p2Count}</span>
              <span>·</span>
              <span className="text-[#22D3EE]">P3: {p3Count}</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('financial-assessment')}
            className="text-left bg-[#222427] hover:bg-[#26292D] border border-[#292C30] rounded-md p-4 transition-colors cursor-pointer"
          >
            <div className="text-xs text-[#9CA3AF] mb-1">Verified Damages (FDER)</div>
            <div className="text-2xl font-mono font-semibold text-[#34D399] tabular-nums mb-1.5">
              ${verifiedDamages.toFixed(2)}
            </div>
            <div className="text-[11px] text-[#9CA3AF]">
              {verifiedDamages === 0
                ? 'Baseline $0.00 — receipt proof required'
                : 'Receipt-backed [VER-EXP] items'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('action-center')}
            className="text-left bg-[#222427] hover:bg-[#26292D] border border-[#292C30] rounded-md p-4 transition-colors cursor-pointer"
          >
            <div className="text-xs text-[#9CA3AF] mb-1">Unagreed CAP Actions</div>
            <div className="text-2xl font-mono font-semibold text-[#FBBF24] tabular-nums mb-1.5">
              {unagreedCaps.length}
            </div>
            <div className="text-[11px] text-[#9CA3AF]">
              [TENANT-REQ] awaiting [MGMT-AGREED]
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('evidence-center')}
            className="text-left bg-[#222427] hover:bg-[#26292D] border border-[#292C30] rounded-md p-4 transition-colors cursor-pointer"
          >
            <div className="text-xs text-[#9CA3AF] mb-1">SHA-256 Hashed Evidence</div>
            <div className="text-2xl font-mono font-semibold text-[#E5E7EB] tabular-nums mb-1.5">
              {hashedEvidence}/{totalEvidence}
            </div>
            <div className="text-[11px] text-[#9CA3AF]">
              {Math.max(0, totalEvidence - hashedEvidence)} slots [NYV — Pending Upload]
            </div>
          </button>
        </section>
      )}

      {/* Interactive Timeline Strip (Incident -> Notice -> Response) */}
      <section className="bg-[#222427] border border-[#292C30] rounded-md p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#3B82F6]" />
            <h2 className="text-sm font-semibold text-[#E5E7EB]">
              Interactive Case Sequence (Incident → Notice → Response)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(isEmployment ? 'employment' : 'incident-timeline')}
            className="text-xs text-[#60A5FA] hover:underline flex items-center gap-1 cursor-pointer"
          >
            Open Full Chronology <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="bg-[#17191C] border border-[#292C30] rounded p-3.5 space-y-2">
            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className="text-[#FBBF24]">1. INCIDENT LOGGED</span>
              <span className="text-[#9CA3AF]">
                {isEmployment
                  ? db.workplaceIncidents[0]?.dateTime || '[NYV]'
                  : db.incidents[0]?.date || '[NYV]'}
              </span>
            </div>
            <p className="text-[#E5E7EB] leading-snug">
              {isEmployment
                ? db.workplaceIncidents[0]?.description || 'No workplace incident logged yet.'
                : db.incidents[0]?.description || 'Initial residential deficiency logged.'}
            </p>
            <EntityLinkButton
              type={isEmployment ? 'workplace_incident' : 'incident'}
              id={
                isEmployment
                  ? db.workplaceIncidents[0]?.incidentId || 'WINC-001'
                  : db.incidents[0]?.id || 'INC-001'
              }
              onSelect={onSelectEntity}
              subtle
            />
          </div>

          <div className="bg-[#17191C] border border-[#292C30] rounded p-3.5 space-y-2">
            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className="text-[#60A5FA]">2. WRITTEN NOTICE</span>
              <span className="text-[#9CA3AF]">
                {db.communications.find((c) => c.caseId === activeCase.id)?.timestamp || '[NYV]'}
              </span>
            </div>
            <p className="text-[#E5E7EB] leading-snug">
              {db.communications.find((c) => c.caseId === activeCase.id)?.factualRecord ||
                'Formal written notice draft prepared pending Custodian approval and timestamped delivery.'}
            </p>
            {db.communications.find((c) => c.caseId === activeCase.id) && (
              <EntityLinkButton
                type="communication"
                id={db.communications.find((c) => c.caseId === activeCase.id)!.id}
                onSelect={onSelectEntity}
                subtle
              />
            )}
          </div>

          <div className="bg-[#17191C] border border-[#292C30] rounded p-3.5 space-y-2">
            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className="text-[#34D399]">3. COUNTERPARTY RESPONSE</span>
              <span className="text-[#9CA3AF]">
                {isEmployment
                  ? db.workplaceIncidents[0]?.resolutionStatus || '[NYV]'
                  : db.managementResponses[0]?.latencyDays || '[NYV]'}
              </span>
            </div>
            <p className="text-[#E5E7EB] leading-snug">
              {isEmployment
                ? db.workplaceIncidents[0]?.employerResponse || 'Pending HR / employer response.'
                : db.managementResponses[0]?.physicalActionTaken || 'Pending management remediation verification.'}
            </p>
            {!isEmployment && db.correctiveActions[0] && (
              <EntityLinkButton
                type="corrective_action"
                id={db.correctiveActions[0].id}
                onSelect={onSelectEntity}
                subtle
              />
            )}
          </div>
        </div>
      </section>

      {/* Readiness Breakdown + Primary Intake Checklist */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* 8-Category Readiness Breakdown */}
        <div className="xl:col-span-7 bg-[#222427] border border-[#292C30] rounded-md p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#E5E7EB]">
                Readiness Index Breakdown (8 Weighted Categories)
              </h2>
              <p className="text-xs text-[#9CA3AF]">
                Objective documentation completeness score across primary evidentiary domains
              </p>
            </div>
            <span className="font-mono text-xs text-[#60A5FA] tabular-nums">
              {readiness.totalScore.toFixed(1)} / 100 pts
            </span>
          </div>

          <div className="space-y-3">
            {readiness.categories.map((cat) => (
              <div key={cat.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#E5E7EB] font-medium">
                    {cat.label}{' '}
                    <span className="text-[#9CA3AF] font-mono">({cat.weight}%)</span>
                  </span>
                  <span className="font-mono text-[#D1D5DB] tabular-nums">
                    {cat.earned.toFixed(1)} / {cat.weight} pts
                  </span>
                </div>
                <div className="w-full h-1.5 bg-[#17191C] rounded overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      cat.pct >= 75 ? 'bg-[#059669]' : cat.pct >= 40 ? 'bg-[#3B82F6]' : 'bg-[#D97706]'
                    }`}
                    style={{ width: `${cat.pct}%` }}
                  />
                </div>
                <div className="text-[11px] text-[#9CA3AF]">{cat.detail}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Mandatory Pre-Filing Intake Checklist (SDI-OH-COL-001) */}
        <div className="xl:col-span-5 bg-[#222427] border border-[#292C30] rounded-md p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-[#E5E7EB]">
                  Primary Intake Checklist (SDI-OH-COL-001)
                </h2>
                <p className="text-xs text-[#9CA3AF]">
                  6 mandatory items required prior to external statutory filing
                </p>
              </div>
              <span className="font-mono text-xs text-[#FBBF24] tabular-nums">
                {checklistCompleted}/{db.baselineChecklistItems.length}
              </span>
            </div>

            <div className="divide-y divide-[#292C30] border border-[#292C30] rounded bg-[#17191C]">
              {db.baselineChecklistItems.map((item) => (
                <div
                  key={item.id}
                  className="p-3 flex items-start gap-2.5 hover:bg-[#1E2024] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onToggleChecklistItem(item.id)}
                    className="mt-0.5 text-[#9CA3AF] hover:text-[#E5E7EB] cursor-pointer shrink-0"
                    aria-label={`Toggle ${item.id}`}
                  >
                    {item.completed ? (
                      <CheckSquare className="w-4 h-4 text-[#34D399]" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0 space-y-1">
                    <p
                      className={`text-xs leading-snug ${
                        item.completed ? 'text-[#9CA3AF] line-through' : 'text-[#E5E7EB]'
                      }`}
                    >
                      {item.label}
                    </p>
                    <div className="flex items-center justify-between gap-2">
                      <EntityLinkButton
                        type="evidence"
                        id={item.evidenceSlot}
                        onSelect={onSelectEntity}
                        subtle
                      />
                      <span className="text-[10px] font-mono text-[#9CA3AF]">
                        {item.completed ? 'VERIFIED' : 'PENDING'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#292C30]">
            <button
              type="button"
              onClick={() => onNavigate('evidence-center')}
              className="text-xs text-[#60A5FA] hover:underline flex items-center gap-1 cursor-pointer"
            >
              Open Evidence Vault <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('document-center')}
              className="text-xs text-[#60A5FA] hover:underline flex items-center gap-1 cursor-pointer"
            >
              Document Center (52) <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Contradiction Alert Strip */}
      {contradictions.length > 0 && (
        <section className="bg-[#222427] border border-[#D97706]/40 rounded-md p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#FBBF24] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Active Evidentiary & Operational Contradictions ({contradictions.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('communication-center')}
              className="text-xs text-[#60A5FA] hover:underline cursor-pointer"
            >
              Review in Communication Center
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {contradictions.slice(0, 4).map((c) => (
              <div key={c.id} className="bg-[#17191C] border border-[#292C30] rounded p-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#E5E7EB]">{c.title}</span>
                  <span className="font-mono text-[11px] text-[#FBBF24]">{c.severity}</span>
                </div>
                <p className="text-xs text-[#9CA3AF] leading-relaxed">{c.description}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Assertion-to-Evidence Master Matrix (ASSERT-01 to ASSERT-08) */}
      <section className="bg-[#222427] border border-[#292C30] rounded-md overflow-hidden">
        <div className="px-5 py-4 border-b border-[#292C30] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-[#3B82F6]" />
            <div>
              <h2 className="text-sm font-semibold text-[#E5E7EB]">
                Assertion-to-Evidence Master Matrix (AMCS-OH-COL-001)
              </h2>
              <p className="text-xs text-[#9CA3AF]">
                Strict 4-tier evidentiary segregation preventing unverified assertions from entering counsel summaries
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-[#9CA3AF]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#34D399]" />
            <span>4-Tier Guardrail Enforced</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#292C30] bg-[#1B1D20] text-[#9CA3AF]">
                <th className="py-2.5 px-4 font-medium w-28">Assertion</th>
                <th className="py-2.5 px-4 font-medium">Statement</th>
                <th className="py-2.5 px-4 font-medium w-52">Evidentiary Tier</th>
                <th className="py-2.5 px-4 font-medium w-48">Supporting Slots</th>
                <th className="py-2.5 px-4 font-medium">Verification Status & Gap</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#292C30]">
              {db.assertions.map((row) => (
                <tr key={row.id} className="hover:bg-[#26292D] transition-colors">
                  <td className="py-3 px-4 font-mono text-[#E5E7EB] font-medium align-top">{row.id}</td>
                  <td className="py-3 px-4 text-[#E5E7EB] leading-relaxed align-top">{row.statement}</td>
                  <td className="py-3 px-4 align-top">
                    <TierTag tier={row.tier} compact />
                  </td>
                  <td className="py-3 px-4 font-mono text-[#9CA3AF] align-top">{row.supportingEvidence}</td>
                  <td className="py-3 px-4 align-top space-y-0.5">
                    <div className="text-[#D1D5DB] font-medium">{row.verificationStatus}</div>
                    <div className="text-[#9CA3AF] flex items-center gap-1">
                      <FileWarning className="w-3 h-3 text-[#D97706] shrink-0" />
                      <span>{row.corroborationGap}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
