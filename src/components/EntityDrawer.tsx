import React, { useState } from 'react';
import { X, Link2, AlertTriangle, ShieldAlert, CheckCircle2, FileEdit } from 'lucide-react';
import type { EntityRefType, EvidentiaryTier, LexStratumDatabase } from '../types/lexstratum';
import { EntityLinkButton, TierTag } from './TierBadge';

interface EntityDrawerProps {
  db: LexStratumDatabase;
  selected: { type: EntityRefType; id: string } | null;
  onClose: () => void;
  onSelectEntity: (type: EntityRefType, id: string) => void;
  onRequestMutation: (params: {
    actionType: 'UPDATE_VERIFIED_FACT' | 'UPDATE_EVIDENCE_META';
    targetEntityType: EntityRefType;
    targetEntityId: string;
    proposedField: string;
    previousValue: string;
    proposedValue: string;
    rationale: string;
  }) => void;
  onQuickUpdateDeficiency: (defId: string, patch: { dateFirstNoticed?: string; resolutionStatus?: 'Open / Unresolved' | 'In Progress' | 'Closed — Verified' | 'NYV'; fieldNotes?: string }) => void;
}

export const EntityDrawer: React.FC<EntityDrawerProps> = ({
  db,
  selected,
  onClose,
  onSelectEntity,
  onRequestMutation,
  onQuickUpdateDeficiency,
}) => {
  const [editDate, setEditDate] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editField, setEditField] = useState('description');
  const [editValue, setEditValue] = useState('');
  const [editRationale, setEditRationale] = useState('');

  if (!selected) return null;

  const { type, id } = selected;

  const def = type === 'deficiency' ? db.deficiencies.find((d) => d.id === id) : undefined;
  const evd = type === 'evidence' ? db.evidenceFiles.find((e) => e.id === id) : undefined;
  const tkt = type === 'ticket' ? db.maintenanceRequests.find((t) => t.id === id) : undefined;
  const comm = type === 'communication' ? db.communications.find((c) => c.id === id) : undefined;
  const insp = type === 'inspection' ? db.inspectionReports.find((i) => i.id === id) : undefined;
  const cap = type === 'corrective_action' ? db.correctiveActions.find((c) => c.id === id) : undefined;
  const req = type === 'legal_requirement' ? db.legalRequirements.find((r) => r.id === id) : undefined;
  const exp = type === 'financial_damage' ? db.financialDamages.find((f) => f.id === id) : undefined;
  const inc = type === 'incident' ? db.incidents.find((i) => i.id === id) : undefined;
  const winc = type === 'workplace_incident' ? db.workplaceIncidents.find((w) => w.incidentId === id) : undefined;

  // Compute bidirectional links
  const relatedDefs = db.deficiencies.filter(
    (d) =>
      (type === 'evidence' && d.linkedEvidenceIds.includes(id)) ||
      (type === 'ticket' && d.linkedTicketIds.includes(id)) ||
      (type === 'inspection' && d.linkedInspectionIds.includes(id)) ||
      (type === 'corrective_action' && d.linkedCapIds.includes(id)) ||
      (type === 'legal_requirement' && d.linkedLegalIds.includes(id)) ||
      (type === 'communication' && comm?.linkedDeficiencyIds.includes(d.id)) ||
      (type === 'financial_damage' && exp?.linkedDeficiencyId === d.id) ||
      (type === 'incident' && inc?.linkedDeficiencyIds.includes(d.id))
  );

  const relatedEvidence = db.evidenceFiles.filter(
    (e) =>
      (type === 'deficiency' && (e.linkedDeficiencyIds.includes(id) || def?.linkedEvidenceIds.includes(e.id))) ||
      (type === 'ticket' && tkt?.sourceEvidenceId === e.id) ||
      (type === 'communication' && comm?.evidenceId === e.id) ||
      (type === 'inspection' && insp?.evidenceId === e.id) ||
      (type === 'financial_damage' && exp?.receiptEvidenceId === e.id) ||
      (type === 'incident' && inc?.linkedEvidenceIds.includes(e.id))
  );

  const relatedTickets = db.maintenanceRequests.filter(
    (t) =>
      (type === 'deficiency' && (t.linkedDeficiencyId === id || def?.linkedTicketIds.includes(t.id))) ||
      (type === 'evidence' && t.sourceEvidenceId === id)
  );

  const relatedComms = db.communications.filter(
    (c) =>
      (type === 'deficiency' && c.linkedDeficiencyIds.includes(id)) ||
      (type === 'evidence' && c.evidenceId === id)
  );

  const relatedCaps = db.correctiveActions.filter(
    (c) =>
      (type === 'deficiency' && c.deficiencyId === id) ||
      (type === 'evidence' && relatedDefs.some((d) => d.id === c.deficiencyId))
  );

  const relatedInspections = db.inspectionReports.filter(
    (i) =>
      (type === 'deficiency' && (i.linkedDeficiencyIds.includes(id) || def?.linkedInspectionIds.includes(i.id))) ||
      (type === 'evidence' && i.evidenceId === id)
  );

  const relatedLegal = db.legalRequirements.filter(
    (r) => type === 'deficiency' && (r.linkedDeficiencyIds.includes(id) || def?.linkedLegalIds.includes(r.id))
  );

  const relatedFinancials = db.financialDamages.filter(
    (f) => (type === 'deficiency' && f.linkedDeficiencyId === id) || (type === 'evidence' && f.receiptEvidenceId === id)
  );

  const relatedImpacts = db.personalImpacts.filter(
    (imp) => type === 'deficiency' && imp.linkedDeficiencyIds.includes(id)
  );

  let title = id;
  let subtitle = type.replace('_', ' ').toUpperCase();
  let tier: EvidentiaryTier = 'NYV';
  let bodyText = '';

  if (def) {
    title = `${def.id} — ${def.location}`;
    subtitle = `${def.systemCategory} · ${def.severityTier}`;
    tier = def.tier;
    bodyText = def.description;
  } else if (evd) {
    title = `${evd.id} — ${evd.title}`;
    subtitle = `${evd.evidenceType} · ${evd.copyType} · ${evd.confidentiality}`;
    tier = evd.tier;
    bodyText = evd.description;
  } else if (tkt) {
    title = `${tkt.id} — ${tkt.channel}`;
    subtitle = `Status: ${tkt.portalStatus} · Logged: ${tkt.dateLogged}`;
    tier = tkt.tier;
    bodyText = tkt.reportedSummary;
  } else if (comm) {
    title = `${comm.id} — ${comm.medium}`;
    subtitle = `${comm.direction} · ${comm.evidentiaryTag} · ${comm.timestamp}`;
    tier = comm.tier;
    bodyText = comm.factualRecord;
  } else if (insp) {
    title = `${insp.trackCode} — ${insp.agencyOrTrade}`;
    subtitle = `Status: ${insp.resolutionStatus}`;
    tier = insp.tier;
    bodyText = insp.scopeSummary;
  } else if (cap) {
    title = `${cap.id} — ${cap.phaseTier}`;
    subtitle = `${cap.agreementStatus} · ${cap.closureStatus}`;
    tier = cap.tier;
    bodyText = cap.tenantRequestedScope;
  } else if (req) {
    title = `${req.codeSection}`;
    subtitle = `Applicability: ${req.applicability}`;
    tier = req.tier;
    bodyText = req.mandatedStandard;
  } else if (exp) {
    title = `${exp.id} — ${exp.categoryName}`;
    subtitle = `Amount: $${exp.amount.toFixed(2)} · ${exp.causationStatus}`;
    tier = exp.tier;
    bodyText = exp.description;
  } else if (inc) {
    title = `${inc.id} — ${inc.category}`;
    subtitle = `${inc.date} · ${inc.milestoneCode}`;
    tier = inc.tier;
    bodyText = inc.description;
  } else if (winc) {
    title = `${winc.incidentId} — ${winc.distinctionClassification}`;
    subtitle = `${winc.incidentCategory.toUpperCase()} · ${winc.dateTime} · ${winc.resolutionStatus}`;
    tier = winc.tier;
    bodyText = `${winc.description}\n\nPolicy: ${winc.companyPolicy} | Legal Ref: ${winc.legalReference} | HR Report: ${winc.reportedToHr} | Employer Response: ${winc.employerResponse}`;
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-[1px]" onClick={onClose}>
      <aside
        className="w-full max-w-lg bg-[#1E2024] border-l border-[#2E3238] h-full flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#292C30] flex items-start justify-between gap-4 bg-[#222427]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1.5">
              <TierTag tier={tier} />
              <span className="text-[11px] font-mono text-[#9CA3AF] truncate">{subtitle}</span>
            </div>
            <h2 className="text-base font-semibold text-[#E5E7EB] leading-snug">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded text-[#9CA3AF] hover:text-[#E5E7EB] hover:bg-[#292C30] transition-colors cursor-pointer"
            aria-label="Close entity inspector"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Primary description */}
          <section className="space-y-2">
            <h3 className="text-xs font-medium text-[#9CA3AF] uppercase tracking-wider">Primary Record</h3>
            <p className="text-sm text-[#E5E7EB] leading-relaxed bg-[#17191C] border border-[#292C30] rounded p-3">
              {bodyText || 'No narrative recorded.'}
            </p>
            {evd && (
              <div className="bg-[#17191C] border border-[#292C30] rounded p-3 space-y-1.5 text-xs font-mono">
                <div className="flex justify-between gap-2">
                  <span className="text-[#9CA3AF]">Filename:</span>
                  <span className="text-[#E5E7EB] truncate">{evd.originalFilename}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#9CA3AF]">SHA-256:</span>
                  <span className="text-[#34D399] truncate max-w-[260px]" title={evd.sha256Hash}>
                    {evd.sha256Hash}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#9CA3AF]">EXIF / Timestamp:</span>
                  <span className="text-[#E5E7EB] truncate">{evd.exifSummary || evd.captureTimestamp}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#9CA3AF]">Vault Path:</span>
                  <span className="text-[#9CA3AF] truncate">{evd.archivePath}</span>
                </div>
              </div>
            )}
            {cap && (
              <div className="bg-[#17191C] border border-[#292C30] rounded p-3 space-y-2 text-xs">
                <div>
                  <span className="text-[#9CA3AF] block">Diagnostic Prerequisite (Required Before Repair):</span>
                  <span className="text-[#22D3EE]">{cap.diagnosticPrerequisite}</span>
                </div>
                <div>
                  <span className="text-[#9CA3AF] block">[MGMT-AGREED] Written Commitment:</span>
                  <span className="text-[#FBBF24]">{cap.managementAgreedScope}</span>
                </div>
              </div>
            )}
          </section>

          {/* Bidirectional Graph Links */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Link2 className="w-3.5 h-3.5 text-[#3B82F6]" />
              <h3 className="text-xs font-medium text-[#9CA3AF] uppercase tracking-wider">
                Bidirectional Entity Graph
              </h3>
            </div>

            <div className="bg-[#17191C] border border-[#292C30] rounded divide-y divide-[#292C30] text-xs">
              {relatedDefs.length > 0 && (
                <div className="p-3 flex items-start justify-between gap-3">
                  <span className="text-[#9CA3AF] shrink-0">Deficiencies</span>
                  <div className="flex flex-wrap gap-1.5 justify-end">
                    {relatedDefs.map((d) => (
                      <EntityLinkButton key={d.id} type="deficiency" id={d.id} onSelect={onSelectEntity} />
                    ))}
                  </div>
                </div>
              )}
              {relatedEvidence.length > 0 && (
                <div className="p-3 flex items-start justify-between gap-3">
                  <span className="text-[#9CA3AF] shrink-0">Evidence Files</span>
                  <div className="flex flex-wrap gap-1.5 justify-end">
                    {relatedEvidence.map((e) => (
                      <EntityLinkButton key={e.id} type="evidence" id={e.id} onSelect={onSelectEntity} />
                    ))}
                  </div>
                </div>
              )}
              {relatedTickets.length > 0 && (
                <div className="p-3 flex items-start justify-between gap-3">
                  <span className="text-[#9CA3AF] shrink-0">Portal Tickets</span>
                  <div className="flex flex-wrap gap-1.5 justify-end">
                    {relatedTickets.map((t) => (
                      <EntityLinkButton key={t.id} type="ticket" id={t.id} onSelect={onSelectEntity} />
                    ))}
                  </div>
                </div>
              )}
              {relatedComms.length > 0 && (
                <div className="p-3 flex items-start justify-between gap-3">
                  <span className="text-[#9CA3AF] shrink-0">Communications</span>
                  <div className="flex flex-wrap gap-1.5 justify-end">
                    {relatedComms.map((c) => (
                      <EntityLinkButton key={c.id} type="communication" id={c.id} onSelect={onSelectEntity} />
                    ))}
                  </div>
                </div>
              )}
              {relatedCaps.length > 0 && (
                <div className="p-3 flex items-start justify-between gap-3">
                  <span className="text-[#9CA3AF] shrink-0">Corrective Actions</span>
                  <div className="flex flex-wrap gap-1.5 justify-end">
                    {relatedCaps.map((c) => (
                      <EntityLinkButton key={c.id} type="corrective_action" id={c.id} onSelect={onSelectEntity} />
                    ))}
                  </div>
                </div>
              )}
              {relatedInspections.length > 0 && (
                <div className="p-3 flex items-start justify-between gap-3">
                  <span className="text-[#9CA3AF] shrink-0">Inspection Tracks</span>
                  <div className="flex flex-wrap gap-1.5 justify-end">
                    {relatedInspections.map((i) => (
                      <EntityLinkButton key={i.id} type="inspection" id={i.id} onSelect={onSelectEntity} />
                    ))}
                  </div>
                </div>
              )}
              {relatedLegal.length > 0 && (
                <div className="p-3 flex items-start justify-between gap-3">
                  <span className="text-[#9CA3AF] shrink-0">Statutory Citations</span>
                  <div className="flex flex-wrap gap-1.5 justify-end">
                    {relatedLegal.map((r) => (
                      <EntityLinkButton key={r.id} type="legal_requirement" id={r.id} onSelect={onSelectEntity} />
                    ))}
                  </div>
                </div>
              )}
              {relatedFinancials.length > 0 && (
                <div className="p-3 flex items-start justify-between gap-3">
                  <span className="text-[#9CA3AF] shrink-0">Financial Damages</span>
                  <div className="flex flex-wrap gap-1.5 justify-end">
                    {relatedFinancials.map((f) => (
                      <EntityLinkButton key={f.id} type="financial_damage" id={f.id} onSelect={onSelectEntity} />
                    ))}
                  </div>
                </div>
              )}
              {relatedImpacts.length > 0 && (
                <div className="p-3 flex items-start justify-between gap-3">
                  <span className="text-[#9CA3AF] shrink-0">Quality of Living</span>
                  <div className="flex flex-wrap gap-1.5 justify-end">
                    {relatedImpacts.map((imp) => (
                      <span key={imp.id} className="font-mono text-[11px] text-[#E5E7EB]">
                        {imp.id} ({imp.severityLevel})
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Controlled Deficiency Update */}
          {def && (
            <section className="space-y-3 pt-2 border-t border-[#292C30]">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-medium text-[#9CA3AF] uppercase tracking-wider flex items-center gap-1.5">
                  <FileEdit className="w-3.5 h-3.5 text-[#D97706]" />
                  Update Deficiency Record
                </h3>
                <span className="text-[11px] text-[#9CA3AF]">Auto-flags affected docs</span>
              </div>
              <div className="bg-[#17191C] border border-[#292C30] rounded p-3 space-y-3 text-xs">
                <div>
                  <label className="block text-[#9CA3AF] mb-1">Verified Date First Noticed</label>
                  <input
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full bg-[#222427] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[#9CA3AF] mb-1">Field Assessment Notes</label>
                  <textarea
                    rows={2}
                    placeholder={def.fieldNotes || 'Enter non-invasive physical observation...'}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    className="w-full bg-[#222427] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onQuickUpdateDeficiency(def.id, {
                        ...(editDate ? { dateFirstNoticed: editDate } : {}),
                        ...(editNotes.trim() ? { fieldNotes: editNotes.trim() } : {}),
                      });
                      setEditDate('');
                      setEditNotes('');
                    }}
                    className="px-3 py-1.5 rounded bg-[#292C30] hover:bg-[#343941] text-[#E5E7EB] font-medium border border-[#3B4047] transition-colors cursor-pointer"
                  >
                    Save Observation & Flag Docs
                  </button>
                  <span className="text-[11px] text-[#9CA3AF]">Status: {def.resolutionStatus}</span>
                </div>
              </div>
            </section>
          )}

          {/* Approval-Gated Mutation for Verified Facts / Evidence Metadata */}
          {(def || evd) && (
            <section className="space-y-3 pt-2 border-t border-[#292C30]">
              <div className="flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-[#3B82F6]" />
                <h3 className="text-xs font-medium text-[#9CA3AF] uppercase tracking-wider">
                  Propose Approval-Gated Fact / Metadata Update
                </h3>
              </div>
              <div className="bg-[#17191C] border border-[#292C30] rounded p-3 space-y-2.5 text-xs">
                <div className="flex gap-2">
                  <select
                    value={editField}
                    onChange={(e) => setEditField(e.target.value)}
                    className="bg-[#222427] border border-[#343941] rounded px-2 py-1.5 text-[#E5E7EB] font-mono"
                  >
                    {def ? (
                      <>
                        <option value="description">description</option>
                        <option value="tier">evidentiary_tier</option>
                        <option value="resolutionStatus">resolutionStatus</option>
                      </>
                    ) : (
                      <>
                        <option value="title">title</option>
                        <option value="captureTimestamp">captureTimestamp</option>
                        <option value="confidentiality">confidentiality</option>
                      </>
                    )}
                  </select>
                  <input
                    type="text"
                    placeholder="New verified value..."
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    className="flex-1 bg-[#222427] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Evidentiary rationale (e.g., Matches BZS Report p.2)..."
                  value={editRationale}
                  onChange={(e) => setEditRationale(e.target.value)}
                  className="w-full bg-[#222427] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
                />
                <button
                  type="button"
                  disabled={!editValue.trim()}
                  onClick={() => {
                    onRequestMutation({
                      actionType: evd ? 'UPDATE_EVIDENCE_META' : 'UPDATE_VERIFIED_FACT',
                      targetEntityType: type,
                      targetEntityId: id,
                      proposedField: editField,
                      previousValue: def
                        ? String((def as unknown as Record<string, unknown>)[editField] ?? '')
                        : String((evd as unknown as Record<string, unknown>)?.[editField] ?? ''),
                      proposedValue: editValue.trim(),
                      rationale: editRationale.trim() || 'User-initiated governed edit',
                    });
                    setEditValue('');
                    setEditRationale('');
                  }}
                  className="w-full py-1.5 px-3 rounded bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-40 text-white font-medium transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Submit to Approval Gate
                </button>
                {evd?.isOriginalLocked && (
                  <p className="text-[11px] text-[#9CA3AF] flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3 text-[#D97706] shrink-0" />
                    Original [ORIG] evidence deletion is strictly restricted under Slate Regimen.
                  </p>
                )}
              </div>
            </section>
          )}
        </div>
      </aside>
    </div>
  );
};
