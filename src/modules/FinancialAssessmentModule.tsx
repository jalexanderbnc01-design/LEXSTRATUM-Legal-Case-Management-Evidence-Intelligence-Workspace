import React, { useState } from 'react';
import { DollarSign, HeartPulse, Plus, UserCheck } from 'lucide-react';
import type {
  EntityRefType,
  FinancialDamage,
  LexStratumDatabase,
  PersonalImpact,
  WitnessStatement,
} from '../types/lexstratum';
import { isNyv } from '../utils/readinessIndex';
import { EntityLinkButton, TierTag } from '../components/TierBadge';

interface FinancialAssessmentModuleProps {
  db: LexStratumDatabase;
  onSelectEntity: (type: EntityRefType, id: string) => void;
  onAddOrVerifyExpense: (expense: FinancialDamage) => void;
  onAddPersonalImpact: (impact: PersonalImpact) => void;
  onSaveWitnessStatement: (stmt: WitnessStatement) => void;
}

const EXPENSE_CATEGORIES = [
  ['CAT-01', 'Damaged Personal Property'],
  ['CAT-02', 'Temporary Lodging'],
  ['CAT-03', 'Utility Surge Costs'],
  ['CAT-04', 'Medical Expenses'],
  ['CAT-05', 'Professional Inspections'],
  ['CAT-06', 'Equipment Purchases'],
  ['CAT-07', 'Emergency Repairs'],
  ['CAT-08', 'Alternative Living Costs'],
  ['CAT-09', 'Cleaning & Sanitation'],
  ['CAT-10', 'Miscellaneous Verified Costs'],
] as const;

export const FinancialAssessmentModule: React.FC<FinancialAssessmentModuleProps> = ({
  db,
  onSelectEntity,
  onAddOrVerifyExpense,
  onAddPersonalImpact,
  onSaveWitnessStatement,
}) => {
  const [activeTab, setActiveTab] = useState<'fder' | 'qolir' | 'witness'>('fder');
  const [showAddExp, setShowAddExp] = useState(false);

  const [expForm, setExpForm] = useState({
    categoryCode: 'CAT-06',
    categoryName: 'Equipment Purchases',
    incurredDate: '',
    description: '',
    vendorEntity: '',
    amount: '',
    receiptEvidenceId: 'EVD-RCT-001',
    linkedDeficiencyId: 'DEF-001',
  });

  const [impactForm, setImpactForm] = useState({
    domainCode: 'QOL-004 (Room Access)',
    spaceImpacted: 'Living Area (RM-02)',
    activityAffected: 'Daily Living Use',
    natureOfInterference: '',
    frequencyDuration: '',
    severityLevel: 'SEV-3' as PersonalImpact['severityLevel'],
    linkedDeficiencyId: 'DEF-001',
  });

  const baseWit = db.witnessStatements[0];
  const [witForm, setWitForm] = useState({
    witnessName: baseWit?.witnessName.includes('[Blank') ? '' : baseWit?.witnessName || '',
    relationship: '',
    observationDate: '',
    locationObserved: '',
    narrative: '',
    corroboratingMedia: '',
  });

  const totalVerified = db.financialDamages
    .filter((f) => f.isReceiptedVerified)
    .reduce((s, f) => s + f.amount, 0);

  const selectedReceiptEvd = db.evidenceFiles.find((e) => e.id === expForm.receiptEvidenceId);
  const receiptSlotHasFile = selectedReceiptEvd && !isNyv(selectedReceiptEvd.sha256Hash);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#E5E7EB]">
            Financial Damages, Quality of Living & Witness Center
          </h1>
          <p className="text-xs text-[#9CA3AF]">
            Baseline damages initialized at $0.00 verified; itemized receipts with SHA-256 verification required prior to [VER-EXP]
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#222427] border border-[#292C30] rounded text-xs">
          {(
            [
              ['fder', `Financial Damages ($${totalVerified.toFixed(2)})`],
              ['qolir', `Quality of Living (${db.personalImpacts.length})`],
              ['witness', `Witness Forms (${db.witnessStatements.length})`],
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

      {/* TAB 1: Financial Damages Register */}
      {activeTab === 'fder' && (
        <div className="space-y-4">
          <div className="bg-[#222427] border border-[#292C30] rounded-md p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <DollarSign className="w-5 h-5 text-[#34D399]" />
              <div>
                <div className="text-xs text-[#9CA3AF]">Audited Recoverable Out-of-Pocket Damages (FDER-OH-COL-001)</div>
                <div className="text-2xl font-mono font-bold text-[#34D399] tabular-nums">
                  ${totalVerified.toFixed(2)}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowAddExp((s) => !s)}
              className="px-3 py-1.5 rounded bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Log Expense Entry
            </button>
          </div>

          {showAddExp && (
            <section className="bg-[#222427] border border-[#3B82F6]/40 rounded-md p-4 space-y-3 text-xs">
              <h2 className="font-semibold text-[#E5E7EB]">Add Expense Entry (Receipt-Gated)</h2>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[#9CA3AF] mb-1">Category</label>
                  <select
                    value={expForm.categoryCode}
                    onChange={(e) => {
                      const found = EXPENSE_CATEGORIES.find((c) => c[0] === e.target.value);
                      setExpForm((f) => ({
                        ...f,
                        categoryCode: e.target.value,
                        categoryName: found ? found[1] : f.categoryName,
                      }));
                    }}
                    className="w-full bg-[#17191C] border border-[#343941] rounded px-2 py-1.5 text-[#E5E7EB]"
                  >
                    {EXPENSE_CATEGORIES.map(([code, label]) => (
                      <option key={code} value={code}>
                        {code}: {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[#9CA3AF] mb-1">Incurred Date</label>
                  <input
                    type="date"
                    value={expForm.incurredDate}
                    onChange={(e) => setExpForm((f) => ({ ...f, incurredDate: e.target.value }))}
                    className="w-full bg-[#17191C] border border-[#343941] rounded px-2 py-1.5 text-[#E5E7EB] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[#9CA3AF] mb-1">Exact Amount ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={expForm.amount}
                    onChange={(e) => setExpForm((f) => ({ ...f, amount: e.target.value }))}
                    className="w-full bg-[#17191C] border border-[#343941] rounded px-2 py-1.5 text-[#E5E7EB] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[#9CA3AF] mb-1">Receipt Evidence Slot</label>
                  <select
                    value={expForm.receiptEvidenceId}
                    onChange={(e) => setExpForm((f) => ({ ...f, receiptEvidenceId: e.target.value }))}
                    className="w-full bg-[#17191C] border border-[#343941] rounded px-2 py-1.5 text-[#E5E7EB] font-mono"
                  >
                    {db.evidenceFiles.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.id} ({isNyv(e.sha256Hash) ? 'NYV' : 'SHA-256 OK'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="Vendor / Merchant Name"
                  value={expForm.vendorEntity}
                  onChange={(e) => setExpForm((f) => ({ ...f, vendorEntity: e.target.value }))}
                  className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
                />
                <input
                  type="text"
                  placeholder="Itemized Description"
                  value={expForm.description}
                  onChange={(e) => setExpForm((f) => ({ ...f, description: e.target.value }))}
                  className="md:col-span-2 bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
                />
              </div>
              {!receiptSlotHasFile && (
                <p className="text-[11px] text-[#FBBF24]">
                  Note: Selected slot {expForm.receiptEvidenceId} has no uploaded SHA-256 receipt yet. Entry will save as [CAUS-UNVER] until receipt is uploaded in Evidence Center.
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddExp(false)}
                  className="px-3 py-1.5 rounded bg-[#292C30] text-[#9CA3AF] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!expForm.description.trim()}
                  onClick={() => {
                    const amt = Number(expForm.amount) || 0;
                    const verified = Boolean(receiptSlotHasFile && amt > 0);
                    const nextId = `EXP-${String(db.financialDamages.length + 1).padStart(3, '0')}`;
                    onAddOrVerifyExpense({
                      id: nextId,
                      caseId: db.activeCaseId,
                      categoryCode: expForm.categoryCode,
                      categoryName: expForm.categoryName,
                      incurredDate: expForm.incurredDate || '[NYV]',
                      description: expForm.description.trim(),
                      vendorEntity: expForm.vendorEntity.trim() || '[NYV]',
                      amount: amt,
                      receiptEvidenceId: expForm.receiptEvidenceId,
                      paymentProofId: verified ? expForm.receiptEvidenceId : '[NYV]',
                      linkedDeficiencyId: expForm.linkedDeficiencyId,
                      causationStatus: verified ? '[CAUS-DOC]' : '[CAUS-UNVER]',
                      reimbursementStatus: '[REIMB-NOT-REQ]',
                      isReceiptedVerified: verified,
                      tier: verified ? 'VERIFIED_FACT' : 'NYV',
                    });
                    setShowAddExp(false);
                    setExpForm((f) => ({ ...f, description: '', amount: '', vendorEntity: '' }));
                  }}
                  className="px-3 py-1.5 rounded bg-[#059669] hover:bg-[#047857] disabled:opacity-40 text-white font-medium cursor-pointer"
                >
                  Save Expense Record
                </button>
              </div>
            </section>
          )}

          <section className="bg-[#222427] border border-[#292C30] rounded-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#292C30] bg-[#1B1D20] text-[#9CA3AF]">
                    <th className="py-2.5 px-4 font-medium">ID</th>
                    <th className="py-2.5 px-4 font-medium">Category</th>
                    <th className="py-2.5 px-4 font-medium">Description</th>
                    <th className="py-2.5 px-4 font-medium">Receipt & Defect</th>
                    <th className="py-2.5 px-4 font-medium text-right">Amount</th>
                    <th className="py-2.5 px-4 font-medium">Verification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#292C30]">
                  {db.financialDamages.map((exp) => (
                    <tr key={exp.id} className="hover:bg-[#26292D] transition-colors">
                      <td className="py-3 px-4 font-mono">
                        <EntityLinkButton type="financial_damage" id={exp.id} onSelect={onSelectEntity} />
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-mono text-[#60A5FA]">{exp.categoryCode}</div>
                        <div className="text-[#9CA3AF]">{exp.categoryName}</div>
                      </td>
                      <td className="py-3 px-4 text-[#D1D5DB] max-w-md">{exp.description}</td>
                      <td className="py-3 px-4">
                        <div className="flex gap-1">
                          <EntityLinkButton type="evidence" id={exp.receiptEvidenceId} onSelect={onSelectEntity} subtle />
                          <EntityLinkButton type="deficiency" id={exp.linkedDeficiencyId} onSelect={onSelectEntity} subtle />
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-[#E5E7EB] tabular-nums">
                        ${exp.amount.toFixed(2)}
                      </td>
                      <td className="py-3 px-4">
                        <TierTag tier={exp.tier} compact />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: Quality of Living Impact Report */}
      {activeTab === 'qolir' && (
        <div className="space-y-4">
          <section className="bg-[#222427] border border-[#292C30] rounded-md p-4 space-y-3 text-xs">
            <div className="flex items-center gap-2">
              <HeartPulse className="w-4 h-4 text-[#D97706]" />
              <h2 className="text-sm font-semibold text-[#E5E7EB]">
                Log Functional Impact Observation (QOLIR-OH-COL-001)
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <input
                type="text"
                placeholder="Domain (e.g., QOL-001 Sleep)"
                value={impactForm.domainCode}
                onChange={(e) => setImpactForm((i) => ({ ...i, domainCode: e.target.value }))}
                className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
              />
              <input
                type="text"
                placeholder="Space Impacted"
                value={impactForm.spaceImpacted}
                onChange={(e) => setImpactForm((i) => ({ ...i, spaceImpacted: e.target.value }))}
                className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
              />
              <select
                value={impactForm.severityLevel}
                onChange={(e) =>
                  setImpactForm((i) => ({
                    ...i,
                    severityLevel: e.target.value as PersonalImpact['severityLevel'],
                  }))
                }
                className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB] font-mono"
              >
                <option value="SEV-1">SEV-1 Minor Annoyance</option>
                <option value="SEV-2">SEV-2 Moderate Disruption</option>
                <option value="SEV-3">SEV-3 Significant Impairment</option>
                <option value="SEV-4">SEV-4 Severe Non-Usability</option>
              </select>
              <select
                value={impactForm.linkedDeficiencyId}
                onChange={(e) => setImpactForm((i) => ({ ...i, linkedDeficiencyId: e.target.value }))}
                className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB] font-mono"
              >
                {db.deficiencies.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.id}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Functional living interference (no clinical diagnosis)..."
                value={impactForm.natureOfInterference}
                onChange={(e) => setImpactForm((i) => ({ ...i, natureOfInterference: e.target.value }))}
                className="flex-1 bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
              />
              <button
                type="button"
                disabled={!impactForm.natureOfInterference.trim()}
                onClick={() => {
                  const nextId = `IMP-${String(db.personalImpacts.length + 1).padStart(3, '0')}`;
                  onAddPersonalImpact({
                    id: nextId,
                    caseId: db.activeCaseId,
                    domainCode: impactForm.domainCode,
                    dateSpan: new Date().toISOString().slice(0, 10),
                    spaceImpacted: impactForm.spaceImpacted,
                    activityAffected: impactForm.activityAffected,
                    natureOfInterference: `[FUNC-EXP] ${impactForm.natureOfInterference.trim()}`,
                    frequencyDuration: impactForm.frequencyDuration || 'Logged contemporaneously',
                    severityLevel: impactForm.severityLevel,
                    linkedDeficiencyIds: [impactForm.linkedDeficiencyId],
                    evidenceRef: 'Contemporaneous Log',
                    tier: 'TENANT_ALLEGATION',
                  });
                  setImpactForm((i) => ({ ...i, natureOfInterference: '' }));
                }}
                className="px-3 py-1.5 rounded bg-[#059669] hover:bg-[#047857] disabled:opacity-40 text-white font-medium cursor-pointer"
              >
                Add Impact Entry
              </button>
            </div>
          </section>

          <div className="space-y-3">
            {db.personalImpacts.map((imp) => (
              <div key={imp.id} className="bg-[#222427] border border-[#292C30] rounded-md p-4 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono">
                    <span className="font-semibold text-[#60A5FA]">{imp.id}</span>
                    <span className="text-[#E5E7EB]">{imp.domainCode}</span>
                    <span className="text-[#FBBF24]">{imp.severityLevel}</span>
                  </div>
                  <TierTag tier={imp.tier} compact />
                </div>
                <p className="text-[#D1D5DB] text-sm">{imp.natureOfInterference}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[#9CA3AF]">
                  <span>
                    Space: {imp.spaceImpacted} · Duration: {imp.frequencyDuration}
                  </span>
                  <div className="flex gap-1">
                    {imp.linkedDeficiencyIds.map((d) => (
                      <EntityLinkButton key={d} type="deficiency" id={d} onSelect={onSelectEntity} subtle />
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: Witness Statement Form */}
      {activeTab === 'witness' && (
        <section className="bg-[#222427] border border-[#292C30] rounded-md p-5 space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#3B82F6]" />
              <h2 className="text-sm font-semibold text-[#E5E7EB]">
                Voluntary Witness Statement Builder (VWSF-OH-COL-001)
              </h2>
            </div>
            <span className="font-mono text-[#9CA3AF]">Neutral · Non-Coached Declaration</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              placeholder="Witness Full Name"
              value={witForm.witnessName}
              onChange={(e) => setWitForm((w) => ({ ...w, witnessName: e.target.value }))}
              className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
            />
            <input
              type="text"
              placeholder="Relationship (Neighbor, Guest, Contractor)"
              value={witForm.relationship}
              onChange={(e) => setWitForm((w) => ({ ...w, relationship: e.target.value }))}
              className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
            />
            <input
              type="date"
              value={witForm.observationDate}
              onChange={(e) => setWitForm((w) => ({ ...w, observationDate: e.target.value }))}
              className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB] font-mono"
            />
          </div>

          <textarea
            rows={4}
            placeholder="First-hand sensory observations in the witness's own words..."
            value={witForm.narrative}
            onChange={(e) => setWitForm((w) => ({ ...w, narrative: e.target.value }))}
            className="w-full bg-[#17191C] border border-[#343941] rounded p-3 text-[#E5E7EB]"
          />

          <div className="flex justify-end">
            <button
              type="button"
              disabled={!witForm.witnessName.trim() || !witForm.narrative.trim()}
              onClick={() => {
                onSaveWitnessStatement({
                  id: `WIT-${String(db.witnessStatements.length + 1).padStart(3, '0')}`,
                  caseId: db.activeCaseId,
                  witnessName: witForm.witnessName.trim(),
                  relationship: witForm.relationship.trim() || 'Independent Witness',
                  observationDate: witForm.observationDate || '[NYV]',
                  locationObserved: witForm.locationObserved || 'Subject Premises',
                  narrative: witForm.narrative.trim(),
                  corroboratingMedia: witForm.corroboratingMedia || '[NYV]',
                  status: 'Drafted',
                  evidenceId: 'EVD-LSE-001',
                  tier: 'TENANT_ALLEGATION',
                });
                setWitForm({
                  witnessName: '',
                  relationship: '',
                  observationDate: '',
                  locationObserved: '',
                  narrative: '',
                  corroboratingMedia: '',
                });
              }}
              className="px-3 py-1.5 rounded bg-[#059669] hover:bg-[#047857] disabled:opacity-40 text-white font-medium cursor-pointer"
            >
              Record Witness Statement
            </button>
          </div>

          <div className="space-y-2 pt-3 border-t border-[#292C30]">
            {db.witnessStatements.map((w) => (
              <div key={w.id} className="bg-[#17191C] border border-[#292C30] rounded p-3 space-y-1">
                <div className="flex items-center justify-between font-mono">
                  <span className="text-[#60A5FA] font-medium">
                    {w.id} · {w.witnessName}
                  </span>
                  <span className="text-[#9CA3AF]">{w.status}</span>
                </div>
                <p className="text-[#D1D5DB]">{w.narrative}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
