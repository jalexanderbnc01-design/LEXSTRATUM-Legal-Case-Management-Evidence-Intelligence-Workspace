import React, { useState } from 'react';
import { CheckSquare, ClipboardCheck, Clock, Square, Wrench } from 'lucide-react';
import type {
  CorrectiveAction,
  EntityRefType,
  InspectionReport,
  LexStratumDatabase,
} from '../types/lexstratum';
import { EntityLinkButton, TierTag } from '../components/TierBadge';

interface ActionCenterModuleProps {
  db: LexStratumDatabase;
  onSelectEntity: (type: EntityRefType, id: string) => void;
  onToggleCapGate: (
    capId: string,
    gate: keyof CorrectiveAction['gatekeepingSteps']
  ) => void;
  onLogMgmtAgreement: (capId: string, scopeText: string) => void;
  onAttemptCloseCap: (capId: string) => void;
  onUpdateInspection: (inspId: string, patch: Partial<InspectionReport>) => void;
}

export const ActionCenterModule: React.FC<ActionCenterModuleProps> = ({
  db,
  onSelectEntity,
  onToggleCapGate,
  onLogMgmtAgreement,
  onAttemptCloseCap,
  onUpdateInspection,
}) => {
  const [activeTab, setActiveTab] = useState<'cap' | 'inspections' | 'deadlines'>('cap');
  const [mgmtDrafts, setMgmtDrafts] = useState<Record<string, string>>({});
  const [editingInspId, setEditingInspId] = useState<string | null>(null);
  const [inspDraft, setInspDraft] = useState({
    inspectorName: '',
    credentialNumber: '',
    scheduledDate: '',
    verifiedFindings: '',
    resolutionStatus: 'Scheduled' as InspectionReport['resolutionStatus'],
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#E5E7EB]">
            Action Center — Corrective Action Plan, Inspections & Deadlines
          </h1>
          <p className="text-xs text-[#9CA3AF]">
            Diagnostic-first remediation enforcing [TENANT-REQ] vs. [MGMT-AGREED] separation and 4-step closure gatekeeping
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#222427] border border-[#292C30] rounded text-xs">
          {(
            [
              ['cap', `Corrective Action Plan (${db.correctiveActions.length})`],
              ['inspections', `Independent Inspections (${db.inspectionReports.length})`],
              ['deadlines', `Statutory Deadlines (${db.deadlines.length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`px-3 py-1.5 rounded cursor-pointer transition-colors ${
                activeTab === id
                  ? 'bg-[#292C30] text-[#E5E7EB] font-medium'
                  : 'text-[#9CA3AF] hover:text-[#E5E7EB]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: 3-Tier Corrective Action Plan */}
      {activeTab === 'cap' && (
        <div className="space-y-4">
          {db.correctiveActions.map((cap) => {
            const allGates =
              cap.gatekeepingSteps.tradeSignOff &&
              cap.gatekeepingSteps.instrumentedVerification &&
              cap.gatekeepingSteps.rootCauseAudit &&
              cap.gatekeepingSteps.ledgerSync;
            const hasMgmtAgreement = cap.agreementStatus === 'Management-Agreed [MGMT-AGREED]';

            return (
              <div
                key={cap.id}
                className="bg-[#222427] border border-[#292C30] rounded-md p-4 space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 font-mono">
                    <EntityLinkButton type="corrective_action" id={cap.id} onSelect={onSelectEntity} />
                    <EntityLinkButton type="deficiency" id={cap.deficiencyId} onSelect={onSelectEntity} subtle />
                    <span
                      className={`px-2 py-0.5 rounded font-medium ${
                        cap.phaseTier.includes('P1')
                          ? 'bg-[#D97706]/15 text-[#FBBF24]'
                          : cap.phaseTier.includes('P2')
                          ? 'bg-[#3B82F6]/15 text-[#60A5FA]'
                          : 'bg-[#06B6D4]/15 text-[#22D3EE]'
                      }`}
                    >
                      {cap.phaseTier}
                    </span>
                  </div>
                  <span
                    className={`font-mono font-medium ${
                      cap.closureStatus === 'Closed — Verified' ? 'text-[#34D399]' : 'text-[#FBBF24]'
                    }`}
                  >
                    {cap.closureStatus}
                  </span>
                </div>

                {/* Diagnostic Prerequisite */}
                <div className="bg-[#17191C] border border-[#292C30] rounded p-3 space-y-1">
                  <div className="text-[#22D3EE] font-medium flex items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5" />
                    Mandatory Diagnostic Prerequisite: {cap.requiredProfessional}
                  </div>
                  <p className="text-[#9CA3AF]">{cap.diagnosticPrerequisite}</p>
                </div>

                {/* Strict [TENANT-REQ] vs [MGMT-AGREED] Reconciliation */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="bg-[#17191C] border border-[#292C30] rounded p-3 space-y-1">
                    <div className="font-mono text-[#60A5FA] font-medium">[TENANT-REQ] Requested Scope</div>
                    <p className="text-[#D1D5DB]">{cap.tenantRequestedScope}</p>
                  </div>
                  <div className="bg-[#17191C] border border-[#292C30] rounded p-3 space-y-2">
                    <div className="font-mono text-[#FBBF24] font-medium">
                      [MGMT-AGREED] Written Commitment ({cap.agreementStatus})
                    </div>
                    <p className="text-[#D1D5DB]">{cap.managementAgreedScope}</p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Record written mgmt agreement ref..."
                        value={mgmtDrafts[cap.id] || ''}
                        onChange={(e) => setMgmtDrafts((p) => ({ ...p, [cap.id]: e.target.value }))}
                        className="flex-1 bg-[#222427] border border-[#343941] rounded px-2 py-1 text-[#E5E7EB]"
                      />
                      <button
                        type="button"
                        disabled={!mgmtDrafts[cap.id]?.trim()}
                        onClick={() => {
                          onLogMgmtAgreement(cap.id, mgmtDrafts[cap.id].trim());
                          setMgmtDrafts((p) => ({ ...p, [cap.id]: '' }));
                        }}
                        className="px-2.5 py-1 rounded bg-[#292C30] hover:bg-[#343941] disabled:opacity-40 text-[#E5E7EB] border border-[#3B4047] cursor-pointer"
                      >
                        Log Written Agreement
                      </button>
                    </div>
                  </div>
                </div>

                {/* 4-Step Post-Repair Gatekeeping Checklist */}
                <div className="pt-2 border-t border-[#292C30] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    {(
                      [
                        ['tradeSignOff', '1. Trade Sign-Off'],
                        ['instrumentedVerification', '2. Instrumented Test'],
                        ['rootCauseAudit', '3. Root-Cause Audit'],
                        ['ledgerSync', '4. Ledger & MDR Sync'],
                      ] as const
                    ).map(([key, label]) => {
                      const checked = cap.gatekeepingSteps[key];
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => onToggleCapGate(cap.id, key)}
                          className="flex items-center gap-1.5 text-[#D1D5DB] hover:text-[#E5E7EB] cursor-pointer"
                        >
                          {checked ? (
                            <CheckSquare className="w-3.5 h-3.5 text-[#34D399]" />
                          ) : (
                            <Square className="w-3.5 h-3.5 text-[#6B7280]" />
                          )}
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    disabled={!allGates || !hasMgmtAgreement || cap.closureStatus === 'Closed — Verified'}
                    onClick={() => onAttemptCloseCap(cap.id)}
                    className="px-3 py-1.5 rounded bg-[#059669] hover:bg-[#047857] disabled:opacity-35 text-white font-medium cursor-pointer"
                    title={
                      !allGates || !hasMgmtAgreement
                        ? 'Requires written [MGMT-AGREED] + all 4 verification gates'
                        : 'Mark Closed — Verified'
                    }
                  >
                    {cap.closureStatus === 'Closed — Verified'
                      ? 'Closed — Verified'
                      : 'Verify & Close Action'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: Independent Inspection Register (8 Tracks) */}
      {activeTab === 'inspections' && (
        <section className="space-y-3">
          {db.inspectionReports.map((insp) => {
            const isEditing = editingInspId === insp.id;
            return (
              <div key={insp.id} className="bg-[#222427] border border-[#292C30] rounded-md p-4 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono">
                    <ClipboardCheck className="w-4 h-4 text-[#22D3EE]" />
                    <EntityLinkButton type="inspection" id={insp.id} onSelect={onSelectEntity} />
                    <span className="text-[#E5E7EB] font-sans font-semibold">{insp.agencyOrTrade}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <TierTag tier={insp.tier} compact />
                    <span className="font-mono text-[#FBBF24]">{insp.resolutionStatus}</span>
                  </div>
                </div>

                <p className="text-[#9CA3AF]">{insp.scopeSummary}</p>

                {isEditing ? (
                  <div className="bg-[#17191C] border border-[#343941] rounded p-3 space-y-2">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                      <input
                        type="text"
                        placeholder="Inspector Name"
                        value={inspDraft.inspectorName}
                        onChange={(e) => setInspDraft((d) => ({ ...d, inspectorName: e.target.value }))}
                        className="bg-[#222427] border border-[#343941] rounded px-2 py-1 text-[#E5E7EB]"
                      />
                      <input
                        type="text"
                        placeholder="License / Credential #"
                        value={inspDraft.credentialNumber}
                        onChange={(e) => setInspDraft((d) => ({ ...d, credentialNumber: e.target.value }))}
                        className="bg-[#222427] border border-[#343941] rounded px-2 py-1 text-[#E5E7EB] font-mono"
                      />
                      <input
                        type="date"
                        value={inspDraft.scheduledDate}
                        onChange={(e) => setInspDraft((d) => ({ ...d, scheduledDate: e.target.value }))}
                        className="bg-[#222427] border border-[#343941] rounded px-2 py-1 text-[#E5E7EB] font-mono"
                      />
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Verified objective findings from official report..."
                      value={inspDraft.verifiedFindings}
                      onChange={(e) => setInspDraft((d) => ({ ...d, verifiedFindings: e.target.value }))}
                      className="w-full bg-[#222427] border border-[#343941] rounded px-2 py-1 text-[#E5E7EB]"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingInspId(null)}
                        className="px-2.5 py-1 rounded bg-[#292C30] text-[#9CA3AF] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const hasFindings = Boolean(
                            inspDraft.verifiedFindings.trim() && !inspDraft.verifiedFindings.includes('[NYV')
                          );
                          onUpdateInspection(insp.id, {
                            ...inspDraft,
                            resolutionStatus: hasFindings ? 'Open / Unremediated' : 'Scheduled',
                            tier: hasFindings ? 'VERIFIED_FACT' : 'REQUIRES_PROF_VERIFICATION',
                          });
                          setEditingInspId(null);
                        }}
                        className="px-2.5 py-1 rounded bg-[#059669] text-white font-medium cursor-pointer"
                      >
                        Save Inspection Record
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="font-mono text-[11px] text-[#D1D5DB]">
                      Inspector: {insp.inspectorName} · Cred: {insp.credentialNumber} · Findings:{' '}
                      <span className="text-[#9CA3AF]">{insp.verifiedFindings}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingInspId(insp.id);
                        setInspDraft({
                          inspectorName: insp.inspectorName,
                          credentialNumber: insp.credentialNumber,
                          scheduledDate: insp.scheduledDate.includes('[NYV') ? '' : insp.scheduledDate,
                          verifiedFindings: insp.verifiedFindings,
                          resolutionStatus: insp.resolutionStatus,
                        });
                      }}
                      className="text-[#60A5FA] hover:underline cursor-pointer"
                    >
                      Update Track / Findings
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}

      {/* TAB 3: Statutory Deadlines */}
      {activeTab === 'deadlines' && (
        <section className="space-y-3">
          {db.deadlines.map((dl) => (
            <div key={dl.id} className="bg-[#222427] border border-[#292C30] rounded-md p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#D97706]" />
                  <span className="font-mono font-semibold text-[#60A5FA]">{dl.id}</span>
                  <span className="text-sm font-semibold text-[#E5E7EB]">{dl.title}</span>
                </div>
                <p className="text-[#9CA3AF]">{dl.notes}</p>
              </div>
              <div className="text-right font-mono shrink-0 space-y-1">
                <div className="text-[#FBBF24]">{dl.status}</div>
                <div className="text-[#D1D5DB]">{dl.dueDate}</div>
                <div className="text-[11px] text-[#9CA3AF]">{dl.statutoryBasis}</div>
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
};
