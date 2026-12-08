import React, { useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileWarning,
  GitBranch,
  Landmark,
  Scale,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type {
  ApprovalRequest,
  EntityRefType,
  GovernmentAgencyRecord,
  LexStratumDatabase,
  NavModuleId,
  ResolutionPathwayOption,
} from '../types/lexstratum';
import { isNyv } from '../utils/readinessIndex';

interface AgenciesAndSimulatorModuleProps {
  db: LexStratumDatabase;
  initialTab?: 'agencies' | 'simulator';
  onNavigate: (module: NavModuleId) => void;
  onQueueAgencyOrFiling: (params: {
    actionType: Extract<ApprovalRequest['actionType'], 'SUBMIT_COMPLAINT' | 'MANUAL_LEGAL_FILING'>;
    targetEntityType: EntityRefType;
    targetEntityId: string;
    proposedField: string;
    previousValue: string;
    proposedValue: string;
    rationale: string;
  }) => void;
}

export const AgenciesAndSimulatorModule: React.FC<AgenciesAndSimulatorModuleProps> = ({
  db,
  initialTab = 'agencies',
  onNavigate,
  onQueueAgencyOrFiling,
}) => {
  const [activeTab, setActiveTab] = useState<'agencies' | 'simulator'>(initialTab);
  const [levelFilter, setLevelFilter] = useState<string>('ALL');
  const [selectedAgencyId, setSelectedAgencyId] = useState<string>(
    db.governmentAgencies[0]?.id || 'AGY-EEOC'
  );
  const [selectedPathwayId, setSelectedPathwayId] = useState<string>(
    db.resolutionPathways[0]?.id || 'PATH-01'
  );

  const agencies = db.governmentAgencies.filter(
    (a) => levelFilter === 'ALL' || a.level === levelFilter
  );
  const selectedAgency: GovernmentAgencyRecord | undefined =
    db.governmentAgencies.find((a) => a.id === selectedAgencyId) || agencies[0];

  const selectedPathway: ResolutionPathwayOption | undefined =
    db.resolutionPathways.find((p) => p.id === selectedPathwayId) || db.resolutionPathways[0];

  const computeDynamicMissingEvidence = (checklist: string[]): Array<{ item: string; met: boolean }> => {
    const hashedSlots = db.evidenceFiles.filter((e) => !isNyv(e.sha256Hash));
    const leaseVerified = db.leases.some((l) => l.uploadStatus === 'Uploaded & Verified');
    const propVerified = db.properties.some((p) => !isNyv(p.streetAddress));
    const receiptVerified = db.financialDamages.some((f) => f.isReceiptedVerified);
    const inspCompleted = db.inspectionReports.some((i) => !isNyv(i.verifiedFindings));
    const employerVerified = db.employerProfiles.some((emp) => !isNyv(emp.legalEntityName));
    const payVerified = db.compensationRecords.some((c) => !isNyv(c.payPeriod) && c.paidGross > 0);
    const docComms = db.communications.some((c) => c.evidentiaryTag === '[DOC]' && !isNyv(c.timestamp));

    return checklist.map((item) => {
      const lower = item.toLowerCase();
      let met = false;
      if (lower.includes('lease')) met = leaseVerified;
      else if (lower.includes('address') || lower.includes('parcel')) met = propVerified;
      else if (lower.includes('receipt') || lower.includes('ledger') || lower.includes('damage'))
        met = receiptVerified;
      else if (lower.includes('inspection') || lower.includes('hazard') || lower.includes('medical'))
        met = inspCompleted;
      else if (lower.includes('employer') || lower.includes('headcount')) met = employerVerified;
      else if (lower.includes('pay stub') || lower.includes('timecard') || lower.includes('payroll'))
        met = payVerified;
      else if (lower.includes('written') || lower.includes('notice') || lower.includes('communication'))
        met = docComms;
      else met = hashedSlots.length >= 3;

      return { item, met };
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#E5E7EB]">
            Government Agency Directory & Legal Resolution Simulator
          </h1>
          <p className="text-xs text-[#9CA3AF]">
            Jurisdiction checks, filing prerequisites, dynamic missing-evidence audits, and 8-pathway dispute resolution comparison
          </p>
        </div>

        <div className="flex items-center gap-1 bg-[#222427] border border-[#292C30] rounded p-1 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('agencies')}
            className={`px-3 py-1.5 rounded font-medium flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'agencies' ? 'bg-[#3B82F6] text-white' : 'text-[#9CA3AF] hover:text-[#E5E7EB]'
            }`}
          >
            <Landmark className="w-3.5 h-3.5" />
            Agency Directory ({db.governmentAgencies.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('simulator')}
            className={`px-3 py-1.5 rounded font-medium flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'simulator' ? 'bg-[#3B82F6] text-white' : 'text-[#9CA3AF] hover:text-[#E5E7EB]'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            Resolution Simulator ({db.resolutionPathways.length})
          </button>
        </div>
      </div>

      {/* Evidentiary & Procedural Guardrail */}
      <div className="bg-[#222427] border border-[#D97706]/40 rounded-md px-4 py-2.5 text-xs flex items-start gap-2.5 text-[#D1D5DB]">
        <ShieldAlert className="w-4 h-4 text-[#FBBF24] shrink-0 mt-0.5" />
        <div>
          <span className="text-[#FBBF24] font-medium">Filing & Deadline Governance:</span> Agency complaints require
          Approval Gate confirmation and independent deadline verification <span className="font-mono">[Verify Current Deadline]</span>.
          Court filings require <span className="font-mono text-[#EF4444]">Manual Review Required</span> outside automated execution.
        </div>
      </div>

      {activeTab === 'agencies' ? (
        <div className="space-y-4">
          {/* Level Filter */}
          <div className="flex flex-wrap gap-1.5 bg-[#222427] border border-[#292C30] rounded-md p-2 text-xs">
            {['ALL', 'Federal', 'State (Ohio)', 'Municipal / Local', 'Court'].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`px-2.5 py-1 rounded cursor-pointer ${
                  levelFilter === lvl ? 'bg-[#3B82F6] text-white font-medium' : 'text-[#9CA3AF] hover:text-[#E5E7EB]'
                }`}
              >
                {lvl === 'ALL' ? `All Agencies & Courts (${db.governmentAgencies.length})` : lvl}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            {/* Left Agency List */}
            <div className="xl:col-span-5 bg-[#222427] border border-[#292C30] rounded-md overflow-hidden flex flex-col max-h-[680px]">
              <div className="px-4 py-3 border-b border-[#292C30] bg-[#1B1D20] text-xs font-medium text-[#9CA3AF]">
                Federal, Ohio & Columbus Directory ({agencies.length})
              </div>
              <div className="divide-y divide-[#292C30] overflow-y-auto">
                {agencies.map((ag) => {
                  const selected = ag.id === selectedAgency?.id;
                  return (
                    <button
                      key={ag.id}
                      type="button"
                      onClick={() => setSelectedAgencyId(ag.id)}
                      className={`w-full text-left p-3.5 transition-colors cursor-pointer ${
                        selected ? 'bg-[#292C30]' : 'hover:bg-[#26292D]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono mb-1">
                        <span className="text-[#60A5FA] font-semibold">{ag.code}</span>
                        <span className="text-[#9CA3AF]">{ag.level}</span>
                      </div>
                      <div className="text-xs font-medium text-[#E5E7EB] mb-1">{ag.name}</div>
                      <div className="text-[11px] text-[#9CA3AF] truncate">
                        {ag.practiceAreas.join(' · ')}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Pre-Filing Agency Checklist & Verification */}
            {selectedAgency && (
              <div className="xl:col-span-7 bg-[#222427] border border-[#292C30] rounded-md p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#292C30] pb-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-mono text-[#60A5FA] mb-1">
                      <Building2 className="w-3.5 h-3.5" />
                      <span>{selectedAgency.code}</span>
                      <span>·</span>
                      <span className="text-[#9CA3AF]">{selectedAgency.level}</span>
                      <span>·</span>
                      <span className="text-[#34D399]">Verified {selectedAgency.verifiedDate}</span>
                    </div>
                    <h2 className="text-base font-semibold text-[#E5E7EB]">{selectedAgency.name}</h2>
                  </div>

                  <a
                    href={selectedAgency.officialUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-1.5 rounded bg-[#17191C] border border-[#343941] text-xs text-[#60A5FA] hover:underline flex items-center gap-1"
                  >
                    Official Portal <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                {/* Mandatory 5-Part Agency Pre-Recommendation Check */}
                <div className="space-y-3 text-xs">
                  <div className="bg-[#17191C] border border-[#292C30] rounded p-3 space-y-1">
                    <span className="text-[11px] font-mono text-[#60A5FA] uppercase">1. Jurisdiction Check</span>
                    <p className="text-[#E5E7EB] leading-relaxed">{selectedAgency.jurisdictionCheck}</p>
                  </div>

                  <div className="bg-[#17191C] border border-[#292C30] rounded p-3 space-y-1">
                    <span className="text-[11px] font-mono text-[#60A5FA] uppercase">2. Eligibility Prerequisites</span>
                    <p className="text-[#E5E7EB] leading-relaxed">{selectedAgency.eligibilityPrerequisites}</p>
                  </div>

                  <div className="bg-[#17191C] border border-[#292C30] rounded p-3 space-y-1">
                    <span className="text-[11px] font-mono text-[#60A5FA] uppercase">3. Filing Requirements</span>
                    <p className="text-[#E5E7EB] leading-relaxed">{selectedAgency.filingRequirements}</p>
                  </div>

                  <div className="bg-[#17191C] border border-[#D97706]/35 rounded p-3 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono text-[#FBBF24] uppercase flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        4. Applicable Deadlines
                      </span>
                      <span className="text-[11px] font-mono text-[#FBBF24]">[Verify Current Deadline]</span>
                    </div>
                    <p className="text-[#E5E7EB] leading-relaxed">{selectedAgency.applicableDeadline}</p>
                  </div>

                  <div className="bg-[#17191C] border border-[#292C30] rounded p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono text-[#60A5FA] uppercase">
                        5. Dynamic Missing Evidence Check (Active Case)
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigate('evidence-center')}
                        className="text-[11px] text-[#60A5FA] hover:underline cursor-pointer"
                      >
                        Upload in Evidence Vault
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {computeDynamicMissingEvidence(selectedAgency.missingEvidenceChecklist).map((row) => (
                        <div key={row.item} className="flex items-center gap-2">
                          {row.met ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399] shrink-0" />
                          ) : (
                            <FileWarning className="w-3.5 h-3.5 text-[#FBBF24] shrink-0" />
                          )}
                          <span className={row.met ? 'text-[#D1D5DB]' : 'text-[#E5E7EB]'}>{row.item}</span>
                          <span className="ml-auto font-mono text-[10px] text-[#9CA3AF]">
                            {row.met ? 'RECORD LOGGED' : '[MISSING / NYV]'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Approval-Gated Submission / Manual Review Action */}
                <div className="pt-2 border-t border-[#292C30] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-[#9CA3AF]">
                    {selectedAgency.level === 'Court'
                      ? 'Restricted: Court filings require manual attorney/pro-se review.'
                      : 'Governance: Administrative complaints require human approval before external submission.'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onQueueAgencyOrFiling({
                        actionType: selectedAgency.level === 'Court' ? 'MANUAL_LEGAL_FILING' : 'SUBMIT_COMPLAINT',
                        targetEntityType: 'legal_requirement',
                        targetEntityId: selectedAgency.id,
                        proposedField: 'externalSubmissionPacket',
                        previousValue: 'Not Submitted [NYV]',
                        proposedValue: `Prepare & review submission packet for ${selectedAgency.code}`,
                        rationale: `${selectedAgency.code} (${selectedAgency.level}) external action gated for human verification & [Verify Current Deadline] sign-off.`,
                      })
                    }
                    className={`px-3 py-1.5 rounded font-medium flex items-center gap-1.5 cursor-pointer ${
                      selectedAgency.level === 'Court'
                        ? 'bg-[#D97706] hover:bg-[#B45309] text-white'
                        : 'bg-[#059669] hover:bg-[#047857] text-white'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {selectedAgency.level === 'Court'
                      ? 'Queue Manual Legal Filing Review'
                      : `Queue ${selectedAgency.code} Complaint Approval`}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Legal Resolution Simulator (8 Pathways) */
        <div className="space-y-5">
          {/* Selected Pathway Detailed Comparison Card */}
          {selectedPathway && (
            <section className="bg-[#222427] border border-[#292C30] rounded-md p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#292C30] pb-3">
                <div>
                  <div className="flex items-center gap-2 text-xs font-mono text-[#60A5FA] mb-1">
                    <Scale className="w-3.5 h-3.5" />
                    <span>{selectedPathway.id}</span>
                    <span>·</span>
                    <span>Escalation Tier: {selectedPathway.escalationLevel}</span>
                  </div>
                  <h2 className="text-base font-semibold text-[#E5E7EB]">{selectedPathway.name}</h2>
                </div>
                <span className="text-xs font-mono text-[#9CA3AF]">
                  Est. Direct Cost: <strong className="text-[#E5E7EB]">{selectedPathway.estimatedCosts}</strong>
                </span>
              </div>

              <p className="text-xs text-[#D1D5DB] leading-relaxed">{selectedPathway.notes}</p>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 text-xs">
                <div className="bg-[#17191C] border border-[#292C30] rounded p-3 space-y-1.5">
                  <span className="text-[11px] font-mono text-[#34D399] uppercase block">Required Documents</span>
                  <ul className="space-y-1 text-[#D1D5DB]">
                    {selectedPathway.requiredDocuments.map((doc) => (
                      <li key={doc}>• {doc}</li>
                    ))}
                  </ul>
                </div>

                <div className="bg-[#17191C] border border-[#292C30] rounded p-3 space-y-1.5">
                  <span className="text-[11px] font-mono text-[#EF4444] uppercase block">Associated Risks</span>
                  <ul className="space-y-1 text-[#D1D5DB]">
                    {selectedPathway.associatedRisks.map((risk) => (
                      <li key={risk}>• {risk}</li>
                    ))}
                  </ul>
                </div>

                <div className="bg-[#17191C] border border-[#292C30] rounded p-3 space-y-1.5">
                  <span className="text-[11px] font-mono text-[#FBBF24] uppercase block">Missing Evidence Status</span>
                  <div className="space-y-1">
                    {computeDynamicMissingEvidence(selectedPathway.requiredDocuments).map((r) => (
                      <div key={r.item} className="flex items-start gap-1.5">
                        <AlertTriangle
                          className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${r.met ? 'text-[#34D399]' : 'text-[#FBBF24]'}`}
                        />
                        <span className={r.met ? 'text-[#9CA3AF]' : 'text-[#E5E7EB]'}>
                          {r.item} ({r.met ? 'Ready' : 'Missing'})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-[#17191C] border border-[#292C30] rounded p-3 space-y-1.5">
                  <span className="text-[11px] font-mono text-[#60A5FA] uppercase block">Deadlines & Costs</span>
                  <p className="text-[#E5E7EB] leading-relaxed">{selectedPathway.applicableDeadlines}</p>
                  <p className="text-[#9CA3AF] pt-1 border-t border-[#292C30]">
                    Costs: {selectedPathway.estimatedCosts}
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* Side-by-Side 8-Pathway Matrix */}
          <section className="bg-[#222427] border border-[#292C30] rounded-md overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#292C30] bg-[#1B1D20] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#E5E7EB]">
                All 8 Dispute Resolution Pathways (Side-by-Side Comparison)
              </h2>
              <span className="text-[11px] font-mono text-[#9CA3AF]">No outcome predictions or win probabilities</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#292C30] bg-[#1B1D20] text-[#9CA3AF]">
                    <th className="py-2.5 px-4 font-medium">Pathway</th>
                    <th className="py-2.5 px-4 font-medium">Level</th>
                    <th className="py-2.5 px-4 font-medium">Required Documents</th>
                    <th className="py-2.5 px-4 font-medium">Associated Risks</th>
                    <th className="py-2.5 px-4 font-medium">Estimated Costs</th>
                    <th className="py-2.5 px-4 font-medium">Applicable Deadlines</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#292C30]">
                  {db.resolutionPathways.map((p) => {
                    const isSelected = p.id === selectedPathway?.id;
                    return (
                      <tr
                        key={p.id}
                        onClick={() => setSelectedPathwayId(p.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#292C30]' : 'hover:bg-[#26292D]'
                        }`}
                      >
                        <td className="py-3 px-4 font-medium text-[#E5E7EB] align-top whitespace-nowrap">
                          <span className="font-mono text-[#60A5FA] mr-1.5">{p.id}</span>
                          {p.name}
                        </td>
                        <td className="py-3 px-4 font-mono text-[#9CA3AF] align-top">{p.escalationLevel}</td>
                        <td className="py-3 px-4 text-[#D1D5DB] align-top">{p.requiredDocuments.join('; ')}</td>
                        <td className="py-3 px-4 text-[#D1D5DB] align-top">{p.associatedRisks.join('; ')}</td>
                        <td className="py-3 px-4 font-mono text-[#E5E7EB] align-top">{p.estimatedCosts}</td>
                        <td className="py-3 px-4 text-[#FBBF24] align-top">{p.applicableDeadlines}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
