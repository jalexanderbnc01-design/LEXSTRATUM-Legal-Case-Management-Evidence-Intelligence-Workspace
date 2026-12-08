import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, MessageSquare, Plus, Ticket } from 'lucide-react';
import type {
  CommunicationRecord,
  EntityRefType,
  EvidentiaryTier,
  LexStratumDatabase,
  MaintenanceRequest,
} from '../types/lexstratum';
import { EntityLinkButton, TierTag } from '../components/TierBadge';

interface CommunicationCenterModuleProps {
  db: LexStratumDatabase;
  onSelectEntity: (type: EntityRefType, id: string) => void;
  onAddTicket: (tkt: MaintenanceRequest) => void;
  onAddCommunication: (comm: CommunicationRecord) => void;
  onConvertRecToDoc: (commId: string, confirmationRef: string) => void;
}

export const CommunicationCenterModule: React.FC<CommunicationCenterModuleProps> = ({
  db,
  onSelectEntity,
  onAddTicket,
  onAddCommunication,
  onConvertRecToDoc,
}) => {
  const [activeTab, setActiveTab] = useState<'comms' | 'tickets' | 'mra'>('comms');
  const [showAddComm, setShowAddComm] = useState(false);
  const [showAddTicket, setShowAddTicket] = useState(false);
  const [confirmDrafts, setConfirmDrafts] = useState<Record<string, string>>({});

  const [commForm, setCommForm] = useState({
    timestamp: '',
    direction: 'Tenant -> Mgmt' as 'Tenant -> Mgmt' | 'Mgmt -> Tenant',
    medium: 'Email',
    categoryCode: 'CAT-EML' as CommunicationRecord['categoryCode'],
    counterparty: '',
    factualRecord: '',
    writtenCommitment: 'None recorded',
    linkedDeficiencyId: 'DEF-001',
    evidentiaryTag: '[DOC]' as '[DOC]' | '[REC]',
    tier: 'VERIFIED_FACT' as EvidentiaryTier,
  });

  const [tktForm, setTktForm] = useState({
    dateLogged: '',
    channel: 'Online Resident Portal',
    linkedDeficiencyId: 'DEF-001',
    reportedSummary: '',
    portalStatus: 'Submitted / Open',
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#E5E7EB]">
            Communication & Maintenance SLA Center (MRR / MCR / MRA)
          </h1>
          <p className="text-xs text-[#9CA3AF]">
            Strictly separates verifiable primary records [DOC] from oral recollections [REC], and audits portal ticket closures
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#222427] border border-[#292C30] rounded text-xs">
          {(
            [
              ['comms', `Communications (${db.communications.length})`],
              ['tickets', `Portal Tickets (${db.maintenanceRequests.length})`],
              ['mra', `Response Audit (${db.managementResponses.length})`],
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

      {/* TAB 1: Management Communication Register */}
      {activeTab === 'comms' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowAddComm((s) => !s)}
              className="px-3 py-1.5 rounded bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Log Communication
            </button>
          </div>

          {showAddComm && (
            <section className="bg-[#222427] border border-[#3B82F6]/40 rounded-md p-4 space-y-3 text-xs">
              <h2 className="font-semibold text-[#E5E7EB]">Log Correspondence (MCR-OH-COL-001)</h2>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[#9CA3AF] mb-1">Timestamp</label>
                  <input
                    type="datetime-local"
                    value={commForm.timestamp}
                    onChange={(e) => setCommForm((c) => ({ ...c, timestamp: e.target.value }))}
                    className="w-full bg-[#17191C] border border-[#343941] rounded px-2 py-1.5 text-[#E5E7EB] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[#9CA3AF] mb-1">Direction</label>
                  <select
                    value={commForm.direction}
                    onChange={(e) =>
                      setCommForm((c) => ({
                        ...c,
                        direction: e.target.value as 'Tenant -> Mgmt' | 'Mgmt -> Tenant',
                      }))
                    }
                    className="w-full bg-[#17191C] border border-[#343941] rounded px-2 py-1.5 text-[#E5E7EB]"
                  >
                    <option>Tenant -&gt; Mgmt</option>
                    <option>Mgmt -&gt; Tenant</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#9CA3AF] mb-1">Evidentiary Format Tag</label>
                  <select
                    value={commForm.evidentiaryTag}
                    onChange={(e) =>
                      setCommForm((c) => ({
                        ...c,
                        evidentiaryTag: e.target.value as '[DOC]' | '[REC]',
                      }))
                    }
                    className="w-full bg-[#17191C] border border-[#343941] rounded px-2 py-1.5 text-[#E5E7EB] font-mono"
                  >
                    <option value="[DOC]">[DOC] Written / Portal Record</option>
                    <option value="[REC]">[REC] Oral Recollection (Needs 24h Confirm)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#9CA3AF] mb-1">Counterparty Name & Role</label>
                  <input
                    type="text"
                    placeholder="e.g., Jane Doe (Property Mgr)"
                    value={commForm.counterparty}
                    onChange={(e) => setCommForm((c) => ({ ...c, counterparty: e.target.value }))}
                    className="w-full bg-[#17191C] border border-[#343941] rounded px-2 py-1.5 text-[#E5E7EB]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#9CA3AF] mb-1">Factual Record</label>
                  <input
                    type="text"
                    placeholder="Exact factual summary..."
                    value={commForm.factualRecord}
                    onChange={(e) => setCommForm((c) => ({ ...c, factualRecord: e.target.value }))}
                    className="w-full bg-[#17191C] border border-[#343941] rounded px-2 py-1.5 text-[#E5E7EB]"
                  />
                </div>
                <div>
                  <label className="block text-[#9CA3AF] mb-1">Written Commitment (if any)</label>
                  <input
                    type="text"
                    value={commForm.writtenCommitment}
                    onChange={(e) => setCommForm((c) => ({ ...c, writtenCommitment: e.target.value }))}
                    className="w-full bg-[#17191C] border border-[#343941] rounded px-2 py-1.5 text-[#E5E7EB]"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddComm(false)}
                  className="px-3 py-1.5 rounded bg-[#292C30] text-[#9CA3AF] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!commForm.factualRecord.trim()}
                  onClick={() => {
                    const nextId = `COMM-${String(db.communications.length + 1).padStart(3, '0')}`;
                    onAddCommunication({
                      id: nextId,
                      caseId: db.activeCaseId,
                      timestamp: commForm.timestamp || '[NYV]',
                      direction: commForm.direction,
                      medium: commForm.evidentiaryTag === '[REC]' ? 'Voice / Telephone' : commForm.medium,
                      categoryCode: commForm.evidentiaryTag === '[REC]' ? 'CAT-TEL' : commForm.categoryCode,
                      counterparty: commForm.counterparty.trim() || '[NYV]',
                      factualRecord: commForm.factualRecord.trim(),
                      writtenCommitment: commForm.writtenCommitment.trim(),
                      promisedDate: '[NYV]',
                      linkedDeficiencyIds: [commForm.linkedDeficiencyId],
                      evidenceId: commForm.evidentiaryTag === '[REC]' ? 'EVD-AUD-001' : 'EVD-EML-001',
                      evidentiaryTag: commForm.evidentiaryTag,
                      tier: commForm.evidentiaryTag === '[DOC]' ? 'VERIFIED_FACT' : 'TENANT_ALLEGATION',
                    });
                    setShowAddComm(false);
                    setCommForm((c) => ({ ...c, factualRecord: '' }));
                  }}
                  className="px-3 py-1.5 rounded bg-[#059669] hover:bg-[#047857] disabled:opacity-40 text-white font-medium cursor-pointer"
                >
                  Save Communication
                </button>
              </div>
            </section>
          )}

          <div className="space-y-3">
            {db.communications.map((c) => (
              <div key={c.id} className="bg-[#222427] border border-[#292C30] rounded-md p-4 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 font-mono">
                    <EntityLinkButton type="communication" id={c.id} onSelect={onSelectEntity} />
                    <span
                      className={`px-1.5 py-0.5 rounded font-semibold ${
                        c.evidentiaryTag === '[REC]'
                          ? 'bg-[#D97706]/15 text-[#FBBF24]'
                          : 'bg-[#059669]/15 text-[#34D399]'
                      }`}
                    >
                      {c.evidentiaryTag}
                    </span>
                    <span className="text-[#E5E7EB]">{c.direction}</span>
                    <span className="text-[#9CA3AF]">· {c.medium}</span>
                    <span className="text-[#9CA3AF]">· {c.timestamp}</span>
                  </div>
                  <TierTag tier={c.tier} compact />
                </div>

                <div className="text-[#D1D5DB] text-sm">{c.factualRecord}</div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[#9CA3AF]">
                  <span>
                    Counterparty: <span className="text-[#E5E7EB]">{c.counterparty}</span> · Commitment:{' '}
                    <span className="text-[#E5E7EB]">{c.writtenCommitment}</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    {c.linkedDeficiencyIds.map((d) => (
                      <EntityLinkButton key={d} type="deficiency" id={d} onSelect={onSelectEntity} subtle />
                    ))}
                    <EntityLinkButton type="evidence" id={c.evidenceId} onSelect={onSelectEntity} subtle />
                  </div>
                </div>

                {c.evidentiaryTag === '[REC]' && (
                  <div className="pt-2 border-t border-[#292C30] flex flex-wrap items-center gap-2">
                    <MessageSquare className="w-3.5 h-3.5 text-[#FBBF24] shrink-0" />
                    <input
                      type="text"
                      placeholder="Enter written confirmation email/portal ref to convert [REC] -> [DOC]..."
                      value={confirmDrafts[c.id] || ''}
                      onChange={(e) => setConfirmDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))}
                      className="flex-1 min-w-[220px] bg-[#17191C] border border-[#343941] rounded px-2.5 py-1 text-[#E5E7EB]"
                    />
                    <button
                      type="button"
                      disabled={!confirmDrafts[c.id]?.trim()}
                      onClick={() => {
                        onConvertRecToDoc(c.id, confirmDrafts[c.id].trim());
                        setConfirmDrafts((prev) => ({ ...prev, [c.id]: '' }));
                      }}
                      className="px-2.5 py-1 rounded bg-[#059669] hover:bg-[#047857] disabled:opacity-40 text-white font-medium cursor-pointer"
                    >
                      Convert [REC] to [DOC]
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: Maintenance Request Register */}
      {activeTab === 'tickets' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowAddTicket((s) => !s)}
              className="px-3 py-1.5 rounded bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Log Portal Ticket
            </button>
          </div>

          {showAddTicket && (
            <section className="bg-[#222427] border border-[#3B82F6]/40 rounded-md p-4 space-y-3 text-xs">
              <h2 className="font-semibold text-[#E5E7EB]">Register Portal / Written Work Order</h2>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[#9CA3AF] mb-1">Date Logged</label>
                  <input
                    type="date"
                    value={tktForm.dateLogged}
                    onChange={(e) => setTktForm((t) => ({ ...t, dateLogged: e.target.value }))}
                    className="w-full bg-[#17191C] border border-[#343941] rounded px-2 py-1.5 text-[#E5E7EB] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[#9CA3AF] mb-1">Submission Channel</label>
                  <input
                    type="text"
                    value={tktForm.channel}
                    onChange={(e) => setTktForm((t) => ({ ...t, channel: e.target.value }))}
                    className="w-full bg-[#17191C] border border-[#343941] rounded px-2 py-1.5 text-[#E5E7EB]"
                  />
                </div>
                <div>
                  <label className="block text-[#9CA3AF] mb-1">Linked Deficiency</label>
                  <select
                    value={tktForm.linkedDeficiencyId}
                    onChange={(e) => setTktForm((t) => ({ ...t, linkedDeficiencyId: e.target.value }))}
                    className="w-full bg-[#17191C] border border-[#343941] rounded px-2 py-1.5 text-[#E5E7EB] font-mono"
                  >
                    {db.deficiencies.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.id}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[#9CA3AF] mb-1">Portal Status</label>
                  <input
                    type="text"
                    value={tktForm.portalStatus}
                    onChange={(e) => setTktForm((t) => ({ ...t, portalStatus: e.target.value }))}
                    className="w-full bg-[#17191C] border border-[#343941] rounded px-2 py-1.5 text-[#E5E7EB]"
                  />
                </div>
              </div>
              <input
                type="text"
                placeholder="Verbatim portal ticket description..."
                value={tktForm.reportedSummary}
                onChange={(e) => setTktForm((t) => ({ ...t, reportedSummary: e.target.value }))}
                className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddTicket(false)}
                  className="px-3 py-1.5 rounded bg-[#292C30] text-[#9CA3AF] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!tktForm.reportedSummary.trim()}
                  onClick={() => {
                    const nextId = `TKT-${String(db.maintenanceRequests.length + 1).padStart(3, '0')}`;
                    onAddTicket({
                      id: nextId,
                      caseId: db.activeCaseId,
                      dateLogged: tktForm.dateLogged || '[NYV]',
                      channel: tktForm.channel,
                      linkedDeficiencyId: tktForm.linkedDeficiencyId,
                      reportedSummary: tktForm.reportedSummary.trim(),
                      portalStatus: tktForm.portalStatus,
                      sourceEvidenceId: 'EVD-TKT-001',
                      tier: tktForm.dateLogged ? 'VERIFIED_FACT' : 'TENANT_ALLEGATION',
                    });
                    setShowAddTicket(false);
                    setTktForm((t) => ({ ...t, reportedSummary: '' }));
                  }}
                  className="px-3 py-1.5 rounded bg-[#059669] hover:bg-[#047857] disabled:opacity-40 text-white font-medium cursor-pointer"
                >
                  Add Ticket
                </button>
              </div>
            </section>
          )}

          <section className="bg-[#222427] border border-[#292C30] rounded-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#292C30] bg-[#1B1D20] text-[#9CA3AF]">
                    <th className="py-2.5 px-4 font-medium">Ticket ID</th>
                    <th className="py-2.5 px-4 font-medium">Date Logged</th>
                    <th className="py-2.5 px-4 font-medium">Channel</th>
                    <th className="py-2.5 px-4 font-medium">Reported Summary</th>
                    <th className="py-2.5 px-4 font-medium">Portal Status</th>
                    <th className="py-2.5 px-4 font-medium">Links</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#292C30]">
                  {db.maintenanceRequests.map((tkt) => (
                    <tr key={tkt.id} className="hover:bg-[#26292D] transition-colors">
                      <td className="py-3 px-4 font-mono">
                        <EntityLinkButton type="ticket" id={tkt.id} onSelect={onSelectEntity} />
                      </td>
                      <td className="py-3 px-4 font-mono text-[#E5E7EB]">{tkt.dateLogged}</td>
                      <td className="py-3 px-4 text-[#9CA3AF]">{tkt.channel}</td>
                      <td className="py-3 px-4 text-[#D1D5DB] max-w-md">{tkt.reportedSummary}</td>
                      <td className="py-3 px-4 font-mono">
                        <span
                          className={
                            tkt.portalStatus.includes('Closed') ? 'text-[#FBBF24]' : 'text-[#60A5FA]'
                          }
                        >
                          {tkt.portalStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex gap-1">
                          <EntityLinkButton
                            type="deficiency"
                            id={tkt.linkedDeficiencyId}
                            onSelect={onSelectEntity}
                            subtle
                          />
                          <EntityLinkButton
                            type="evidence"
                            id={tkt.sourceEvidenceId}
                            onSelect={onSelectEntity}
                            subtle
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: Management Response Assessment */}
      {activeTab === 'mra' && (
        <section className="bg-[#222427] border border-[#292C30] rounded-md overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#292C30] bg-[#1B1D20] flex items-center gap-2">
            <Ticket className="w-4 h-4 text-[#D97706]" />
            <h2 className="text-sm font-semibold text-[#E5E7EB]">
              Management Response & Premature Closure Audit (MRA-OH-COL-001)
            </h2>
          </div>
          <div className="divide-y divide-[#292C30]">
            {db.managementResponses.map((mra) => (
              <div key={mra.id} className="p-4 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono">
                    <span className="font-semibold text-[#60A5FA]">{mra.id}</span>
                    <EntityLinkButton type="deficiency" id={mra.deficiencyId} onSelect={onSelectEntity} subtle />
                    <EntityLinkButton type="evidence" id={mra.supportingEvidenceId} onSelect={onSelectEntity} subtle />
                  </div>
                  <span className="font-mono text-[#FBBF24]">{mra.latencyDays}</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-[#17191C] border border-[#292C30] rounded p-3">
                  <div>
                    <span className="text-[#9CA3AF] block mb-0.5">Physical Action Taken</span>
                    <span className="text-[#E5E7EB]">{mra.physicalActionTaken}</span>
                  </div>
                  <div>
                    <span className="text-[#9CA3AF] block mb-0.5">Root Cause Remediated?</span>
                    <span className="text-[#FBBF24] font-mono">{mra.rootCauseRemediated}</span>
                  </div>
                  <div>
                    <span className="text-[#9CA3AF] block mb-0.5">Premature Closure Indicator</span>
                    <span className="text-[#EF4444] flex items-center gap-1">
                      {mra.prematureClosureIndicator.startsWith('Yes') ? (
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399]" />
                      )}
                      {mra.prematureClosureIndicator}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
