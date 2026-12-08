import React, { useState } from 'react';
import { Calendar, Plus } from 'lucide-react';
import type {
  EntityRefType,
  EvidentiaryTier,
  IncidentEvent,
  LexStratumDatabase,
} from '../types/lexstratum';
import { EntityLinkButton, TierTag } from '../components/TierBadge';

interface IncidentTimelineModuleProps {
  db: LexStratumDatabase;
  onSelectEntity: (type: EntityRefType, id: string) => void;
  onAddIncident: (event: IncidentEvent) => void;
}

export const IncidentTimelineModule: React.FC<IncidentTimelineModuleProps> = ({
  db,
  onSelectEntity,
  onAddIncident,
}) => {
  const [milestoneFilter, setMilestoneFilter] = useState('ALL');
  const [showAdd, setShowAdd] = useState(false);

  const [form, setForm] = useState({
    date: '',
    timeWindow: '',
    milestoneCode: '[MS-02]',
    category: 'Formal Request',
    description: '',
    location: 'RM-02 Living Area',
    personsInvolved: 'Jaime A. Hernandez',
    linkedDeficiencyId: 'DEF-001',
    linkedEvidenceId: 'EVD-TKT-001',
    tier: 'TENANT_ALLEGATION' as EvidentiaryTier,
  });

  const milestones = Array.from(new Set(db.incidents.map((i) => i.milestoneCode)));
  const filtered = db.incidents.filter(
    (i) => i.caseId === db.activeCaseId && (milestoneFilter === 'ALL' || i.milestoneCode === milestoneFilter)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#E5E7EB]">
            Incident Timeline & Milestone Chronology (AMIT-OH-COL-001)
          </h1>
          <p className="text-xs text-[#9CA3AF]">
            Master chronological sequence separating [VF] verified baseline dates from [NYV] dates awaiting primary record ingestion
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((s) => !s)}
          className="px-3 py-1.5 rounded bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Log Timeline Event
        </button>
      </div>

      {showAdd && (
        <section className="bg-[#222427] border border-[#3B82F6]/40 rounded-md p-4 space-y-3 text-xs">
          <h2 className="font-semibold text-[#E5E7EB]">Record New Chronological Incident Event</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-[#9CA3AF] mb-1">Verified Date</label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB] font-mono"
              />
            </div>
            <div>
              <label className="block text-[#9CA3AF] mb-1">Milestone Code</label>
              <select
                value={form.milestoneCode}
                onChange={(e) => setForm((f) => ({ ...f, milestoneCode: e.target.value }))}
                className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB] font-mono"
              >
                <option value="[MS-01]">[MS-01] Initial Tenancy / Defect</option>
                <option value="[MS-02]">[MS-02] Formal Request</option>
                <option value="[MS-03]">[MS-03] Mgmt Inspection</option>
                <option value="[MS-04]">[MS-04] Repair Attempt</option>
                <option value="[MS-05]">[MS-05] Operational Failure</option>
                <option value="[MS-06]">[MS-06] Statutory Notice</option>
                <option value="[MS-07]">[MS-07] Code Enforcement</option>
                <option value="[MS-08]">[MS-08] Resolution / Escrow</option>
              </select>
            </div>
            <div>
              <label className="block text-[#9CA3AF] mb-1">Linked Deficiency</label>
              <select
                value={form.linkedDeficiencyId}
                onChange={(e) => setForm((f) => ({ ...f, linkedDeficiencyId: e.target.value }))}
                className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB] font-mono"
              >
                <option value="">None</option>
                {db.deficiencies.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.id}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[#9CA3AF] mb-1">Evidentiary Tier</label>
              <select
                value={form.tier}
                onChange={(e) => setForm((f) => ({ ...f, tier: e.target.value as EvidentiaryTier }))}
                className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
              >
                <option value="VERIFIED_FACT">[VERIFIED FACT]</option>
                <option value="TENANT_ALLEGATION">[TENANT ALLEGATION]</option>
                <option value="REQUIRES_PROF_VERIFICATION">[REQUIRES PROF. VERIFICATION]</option>
                <option value="NYV">[NYV]</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <label className="block text-[#9CA3AF] mb-1">Factual Event Description</label>
              <input
                type="text"
                placeholder="Objective description of observed condition, portal entry, or correspondence..."
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
              />
            </div>
            <div>
              <label className="block text-[#9CA3AF] mb-1">Location / Channel</label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-3 py-1.5 rounded bg-[#292C30] text-[#9CA3AF] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!form.description.trim()}
              onClick={() => {
                const nextId = `EVT-${String(db.incidents.length + 1).padStart(3, '0')}`;
                onAddIncident({
                  id: nextId,
                  caseId: db.activeCaseId,
                  date: form.date || '[NYV]',
                  timeWindow: form.timeWindow || 'Logged via Timeline',
                  milestoneCode: form.milestoneCode,
                  category: form.category,
                  description: form.description.trim(),
                  location: form.location.trim(),
                  personsInvolved: form.personsInvolved.trim(),
                  linkedDeficiencyIds: form.linkedDeficiencyId ? [form.linkedDeficiencyId] : [],
                  linkedEvidenceIds: form.linkedEvidenceId ? [form.linkedEvidenceId] : [],
                  tier: form.tier,
                });
                setShowAdd(false);
                setForm((f) => ({ ...f, description: '' }));
              }}
              className="px-3 py-1.5 rounded bg-[#059669] hover:bg-[#047857] disabled:opacity-40 text-white font-medium cursor-pointer"
            >
              Add Chronology Entry
            </button>
          </div>
        </section>
      )}

      {/* Milestone Filter */}
      <div className="flex flex-wrap gap-1.5 bg-[#222427] border border-[#292C30] rounded-md p-2.5 text-xs">
        <button
          type="button"
          onClick={() => setMilestoneFilter('ALL')}
          className={`px-2.5 py-1 rounded cursor-pointer ${
            milestoneFilter === 'ALL'
              ? 'bg-[#3B82F6] text-white font-medium'
              : 'text-[#9CA3AF] hover:text-[#E5E7EB]'
          }`}
        >
          All Milestones ({db.incidents.length})
        </button>
        {milestones.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMilestoneFilter(m)}
            className={`px-2.5 py-1 rounded font-mono cursor-pointer ${
              milestoneFilter === m
                ? 'bg-[#3B82F6] text-white font-medium'
                : 'text-[#9CA3AF] hover:text-[#E5E7EB]'
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      {/* Timeline List */}
      <section className="space-y-3">
        {filtered.map((ev) => (
          <div
            key={ev.id}
            className="bg-[#222427] border border-[#292C30] rounded-md p-4 flex flex-col md:flex-row md:items-start justify-between gap-4"
          >
            <div className="space-y-1.5 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                <EntityLinkButton type="incident" id={ev.id} onSelect={onSelectEntity} />
                <span className="text-[#60A5FA]">{ev.milestoneCode}</span>
                <span className="text-[#9CA3AF]">·</span>
                <span className="flex items-center gap-1 text-[#E5E7EB]">
                  <Calendar className="w-3.5 h-3.5 text-[#9CA3AF]" />
                  {ev.date}
                </span>
                <span className="text-[#9CA3AF]">·</span>
                <span className="text-[#9CA3AF]">{ev.category}</span>
                <TierTag tier={ev.tier} compact />
              </div>
              <p className="text-sm text-[#E5E7EB] leading-relaxed">{ev.description}</p>
              <div className="text-xs text-[#9CA3AF]">
                Location: <span className="text-[#D1D5DB]">{ev.location}</span> · Parties:{' '}
                <span className="text-[#D1D5DB]">{ev.personsInvolved}</span>
              </div>
            </div>

            <div className="flex flex-wrap md:flex-col items-end gap-1.5 shrink-0">
              {ev.linkedDeficiencyIds.map((d) => (
                <EntityLinkButton
                  key={d}
                  type="deficiency"
                  id={d}
                  onSelect={onSelectEntity}
                  subtle
                />
              ))}
              {ev.linkedEvidenceIds.map((e) => (
                <EntityLinkButton
                  key={e}
                  type="evidence"
                  id={e}
                  onSelect={onSelectEntity}
                  subtle
                />
              ))}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
};
