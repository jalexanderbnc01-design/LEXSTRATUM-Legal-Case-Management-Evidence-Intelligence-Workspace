import React, { useState } from 'react';
import { FileCheck2, ShieldAlert } from 'lucide-react';
import type { EntityRefType, LeaseAgreement, LexStratumDatabase } from '../types/lexstratum';
import { EntityLinkButton, TierTag } from '../components/TierBadge';

interface ComplianceModuleProps {
  db: LexStratumDatabase;
  onSelectEntity: (type: EntityRefType, id: string) => void;
  onUpdateLease: (patch: Partial<LeaseAgreement>) => void;
}

export const ComplianceModule: React.FC<ComplianceModuleProps> = ({
  db,
  onSelectEntity,
  onUpdateLease,
}) => {
  const lease = db.leases.find((l) => l.caseId === db.activeCaseId) || db.leases[0];
  const [editingLease, setEditingLease] = useState(false);
  const [leaseDraft, setLeaseDraft] = useState({
    executionDate: lease.executionDate,
    commencementDate: lease.commencementDate,
    expirationDate: lease.expirationDate,
    monthlyRent: lease.monthlyRent,
    securityDeposit: lease.securityDeposit,
    noticeAddress: lease.noticeAddress,
    rentStanding: lease.rentStanding,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-[#E5E7EB]">
          Lease & Housing Code Compliance (LCAT-OH-COL-001 & HCCRA-OH-COL-001)
        </h1>
        <p className="text-xs text-[#9CA3AF]">
          Statutory enforceability audit against O.R.C. Chapter 5321 and evidence-gated Columbus Housing Code compliance matrix
        </p>
      </div>

      {/* Lease Metadata Summary */}
      <section className="bg-[#222427] border border-[#292C30] rounded-md p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-[#3B82F6]" />
            <h2 className="text-sm font-semibold text-[#E5E7EB]">
              Executed Lease & Rent Standing Verification ({lease.id})
            </h2>
            <TierTag tier={lease.tier} compact />
          </div>
          <div className="flex items-center gap-2">
            <EntityLinkButton type="evidence" id={lease.evidenceId} onSelect={onSelectEntity} />
            <button
              type="button"
              onClick={() => {
                if (editingLease) {
                  const verified =
                    !leaseDraft.executionDate.includes('[NYV') &&
                    !leaseDraft.monthlyRent.includes('[NYV');
                  onUpdateLease({
                    ...leaseDraft,
                    uploadStatus: verified ? 'Uploaded & Verified' : 'Pending Intake',
                    tier: verified ? 'VERIFIED_FACT' : 'NYV',
                  });
                  setEditingLease(false);
                } else {
                  setLeaseDraft({
                    executionDate: lease.executionDate,
                    commencementDate: lease.commencementDate,
                    expirationDate: lease.expirationDate,
                    monthlyRent: lease.monthlyRent,
                    securityDeposit: lease.securityDeposit,
                    noticeAddress: lease.noticeAddress,
                    rentStanding: lease.rentStanding,
                  });
                  setEditingLease(true);
                }
              }}
              className="px-2.5 py-1 rounded bg-[#292C30] hover:bg-[#343941] border border-[#3B4047] text-xs text-[#E5E7EB] cursor-pointer"
            >
              {editingLease ? 'Save Verified Lease Terms' : 'Enter Lease Terms'}
            </button>
          </div>
        </div>

        {editingLease ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            {(
              [
                ['executionDate', 'Execution Date'],
                ['commencementDate', 'Term Start'],
                ['expirationDate', 'Term Expiration'],
                ['monthlyRent', 'Monthly Rent ($)'],
                ['securityDeposit', 'Security Deposit ($)'],
                ['noticeAddress', 'Designated Notice Address (§ 5321.18)'],
                ['rentStanding', 'Current Rent Ledger Standing'],
              ] as const
            ).map(([k, label]) => (
              <div key={k} className={k === 'noticeAddress' || k === 'rentStanding' ? 'md:col-span-3' : ''}>
                <label className="block text-[#9CA3AF] mb-1">{label}</label>
                <input
                  type="text"
                  value={leaseDraft[k]}
                  onChange={(e) => setLeaseDraft((prev) => ({ ...prev, [k]: e.target.value }))}
                  className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB] font-mono"
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            {[
              ['Upload Status', lease.uploadStatus],
              ['Execution Date', lease.executionDate],
              ['Monthly Rent', lease.monthlyRent],
              ['Security Deposit', lease.securityDeposit],
            ].map(([k, v]) => (
              <div key={k} className="bg-[#17191C] border border-[#292C30] rounded p-3">
                <div className="text-[#9CA3AF] mb-1">{k}</div>
                <div className={`font-mono ${v.includes('[NYV') ? 'text-[#FBBF24]' : 'text-[#E5E7EB]'}`}>
                  {v}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Lease Clause Enforceability Table (LCAT-OH-COL-001) */}
      <section className="bg-[#222427] border border-[#292C30] rounded-md overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#292C30] bg-[#1B1D20]">
          <h2 className="text-sm font-semibold text-[#E5E7EB]">
            Lease Clause Mapping & O.R.C. § 5321.13 Anti-Waiver Review (LCAT-OH-COL-001)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#292C30] bg-[#1B1D20] text-[#9CA3AF]">
                <th className="py-2.5 px-4 font-medium">Clause ID</th>
                <th className="py-2.5 px-4 font-medium">Lease Language (Template / Verbatim)</th>
                <th className="py-2.5 px-4 font-medium">Statutory Counterpart</th>
                <th className="py-2.5 px-4 font-medium">Counsel Flag</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#292C30]">
              {db.leaseClauses.map((lc) => (
                <tr key={lc.id} className="hover:bg-[#26292D] transition-colors">
                  <td className="py-3 px-4 align-top font-mono">
                    <div className="text-[#60A5FA] font-medium">{lc.id}</div>
                    <div className="text-[#9CA3AF] text-[11px]">{lc.sectionRef}</div>
                  </td>
                  <td className="py-3 px-4 align-top max-w-md text-[#D1D5DB]">{lc.verbatimLanguage}</td>
                  <td className="py-3 px-4 align-top text-[#E5E7EB] font-mono text-[11px] max-w-xs">
                    {lc.statutoryCounterpart}
                  </td>
                  <td className="py-3 px-4 align-top space-y-1 max-w-xs">
                    <TierTag tier={lc.tier} compact />
                    <div className="text-[#9CA3AF]">{lc.enforceabilityNote}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Housing Code Compliance Evidence-Gated Concerns (HCCRA-OH-COL-001) */}
      <section className="bg-[#222427] border border-[#292C30] rounded-md overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#292C30] bg-[#1B1D20] flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-[#D97706]" />
          <h2 className="text-sm font-semibold text-[#E5E7EB]">
            Evidence-Gated Potential Code Concerns (PCC-001 to PCC-004 · HCCRA-OH-COL-001)
          </h2>
        </div>
        <div className="divide-y divide-[#292C30]">
          {db.complianceAssessments.map((ca) => (
            <div
              key={ca.id}
              className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-semibold text-[#60A5FA]">{ca.concernCode}</span>
                  <span className="text-[#9CA3AF]">·</span>
                  <span className="font-mono text-[#E5E7EB]">{ca.fieldLinkage}</span>
                  <TierTag tier={ca.tier} compact />
                </div>
                <div className="text-[#FBBF24]">{ca.gatingStatus}</div>
              </div>
              <div className="text-right font-mono text-[11px] text-[#22D3EE] shrink-0">
                {ca.determinationPathway}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
