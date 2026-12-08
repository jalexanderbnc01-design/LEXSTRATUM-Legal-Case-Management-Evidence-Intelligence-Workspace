import React, { useState } from 'react';
import { Building2, HelpCircle, Layers, Search, Users } from 'lucide-react';
import type { LexStratumDatabase, PropertyRecord, CaseParty } from '../types/lexstratum';
import { TierTag } from '../components/TierBadge';

interface CaseManagerModuleProps {
  db: LexStratumDatabase;
  onUpdateProperty: (patch: Partial<PropertyRecord>) => void;
  onUpdateParty: (partyId: string, patch: Partial<CaseParty>) => void;
}

export const CaseManagerModule: React.FC<CaseManagerModuleProps> = ({
  db,
  onUpdateProperty,
  onUpdateParty,
}) => {
  const activeCase = db.cases.find((c) => c.id === db.activeCaseId) || db.cases[0];
  const property = db.properties.find((p) => p.caseId === activeCase.id) || db.properties[0];
  const parties = db.parties.filter((p) => p.caseId === activeCase.id);

  const [volumeFilter, setVolumeFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [editingProp, setEditingProp] = useState(false);
  const [propForm, setPropForm] = useState({
    communityName: property.communityName,
    streetAddress: property.streetAddress,
    unitNumber: property.unitNumber,
    parcelId: property.parcelId,
    buildingClass: property.buildingClass,
    yearBuilt: property.yearBuilt,
    portalSystem: property.portalSystem,
  });

  const [editingPartyId, setEditingPartyId] = useState<string | null>(null);
  const [partyDraft, setPartyDraft] = useState({ name: '', organization: '', address: '', contact: '' });

  const volumes = Array.from(new Set(db.volumeSubDocuments.map((v) => v.volume)));
  const filteredSubDocs = db.volumeSubDocuments.filter((doc) => {
    const matchVol = volumeFilter === 'ALL' || doc.volume === volumeFilter;
    const q = searchTerm.toLowerCase();
    const matchText =
      !q ||
      doc.title.toLowerCase().includes(q) ||
      doc.consolidatedCode.toLowerCase().includes(q) ||
      doc.standaloneId.toLowerCase().includes(q);
    return matchVol && matchText;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#E5E7EB]">
            Case Manager · {activeCase.portfolioCode}
          </h1>
          <p className="text-xs text-[#9CA3AF]">
            Master Portfolio Hierarchy (8 Volumes / 27 Controlled Sub-Documents), Party Registry, and Subject Property Metadata
          </p>
        </div>
        <span className="font-mono text-xs px-2.5 py-1 rounded bg-[#222427] border border-[#292C30] text-[#D1D5DB]">
          {activeCase.status}
        </span>
      </div>

      {/* Subject Property & Parties Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Property Card */}
        <section className="xl:col-span-5 bg-[#222427] border border-[#292C30] rounded-md p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#3B82F6]" />
              <h2 className="text-sm font-semibold text-[#E5E7EB]">Subject Premises ({property.id})</h2>
            </div>
            <button
              type="button"
              onClick={() => {
                if (editingProp) {
                  onUpdateProperty({
                    ...propForm,
                    tier:
                      !propForm.streetAddress.includes('[NYV') && !propForm.parcelId.includes('[NYV')
                        ? 'VERIFIED_FACT'
                        : 'NYV',
                  });
                  setEditingProp(false);
                } else {
                  setPropForm({
                    communityName: property.communityName,
                    streetAddress: property.streetAddress,
                    unitNumber: property.unitNumber,
                    parcelId: property.parcelId,
                    buildingClass: property.buildingClass,
                    yearBuilt: property.yearBuilt,
                    portalSystem: property.portalSystem,
                  });
                  setEditingProp(true);
                }
              }}
              className="px-2.5 py-1 rounded text-xs font-medium bg-[#292C30] hover:bg-[#343941] text-[#E5E7EB] border border-[#3B4047] cursor-pointer"
            >
              {editingProp ? 'Save Property Record' : 'Edit [NYV] Fields'}
            </button>
          </div>

          <TierTag tier={property.tier} />

          {editingProp ? (
            <div className="space-y-2.5 text-xs">
              {(
                [
                  ['communityName', 'Apartment Community'],
                  ['streetAddress', 'Street Address'],
                  ['unitNumber', 'Unit Number'],
                  ['parcelId', 'Franklin County Parcel ID'],
                  ['buildingClass', 'Building Occupancy Class'],
                  ['yearBuilt', 'Year Built / Alteration'],
                  ['portalSystem', 'Resident Portal System'],
                ] as const
              ).map(([field, label]) => (
                <div key={field}>
                  <label className="block text-[#9CA3AF] mb-1">{label}</label>
                  <input
                    type="text"
                    value={propForm[field]}
                    onChange={(e) => setPropForm((prev) => ({ ...prev, [field]: e.target.value }))}
                    className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() => setEditingProp(false)}
                className="text-xs text-[#9CA3AF] hover:text-[#E5E7EB] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <dl className="divide-y divide-[#292C30] border border-[#292C30] rounded bg-[#17191C] text-xs">
              {[
                ['Community', property.communityName],
                ['Street Address', property.streetAddress],
                ['Unit #', property.unitNumber],
                ['County Parcel ID', property.parcelId],
                ['Building Class', property.buildingClass],
                ['Year Built', property.yearBuilt],
                ['Portal System', property.portalSystem],
              ].map(([k, v]) => (
                <div key={k} className="px-3 py-2 flex items-start justify-between gap-3">
                  <dt className="text-[#9CA3AF] shrink-0">{k}</dt>
                  <dd
                    className={`text-right font-mono ${
                      v.includes('[NYV') ? 'text-[#FBBF24]' : 'text-[#E5E7EB]'
                    }`}
                  >
                    {v}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </section>

        {/* Case Parties */}
        <section className="xl:col-span-7 bg-[#222427] border border-[#292C30] rounded-md p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#3B82F6]" />
            <h2 className="text-sm font-semibold text-[#E5E7EB]">
              Parties & Statutory Notice Recipients ({parties.length})
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {parties.map((party) => {
              const isEditing = editingPartyId === party.id;
              return (
                <div
                  key={party.id}
                  className="bg-[#17191C] border border-[#292C30] rounded p-3.5 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#E5E7EB]">{party.role}</span>
                    <TierTag tier={party.tier} compact />
                  </div>

                  {isEditing ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        placeholder="Name"
                        value={partyDraft.name}
                        onChange={(e) => setPartyDraft((p) => ({ ...p, name: e.target.value }))}
                        className="w-full bg-[#222427] border border-[#343941] rounded px-2 py-1 text-[#E5E7EB]"
                      />
                      <input
                        type="text"
                        placeholder="Organization"
                        value={partyDraft.organization}
                        onChange={(e) => setPartyDraft((p) => ({ ...p, organization: e.target.value }))}
                        className="w-full bg-[#222427] border border-[#343941] rounded px-2 py-1 text-[#E5E7EB]"
                      />
                      <input
                        type="text"
                        placeholder="Address"
                        value={partyDraft.address}
                        onChange={(e) => setPartyDraft((p) => ({ ...p, address: e.target.value }))}
                        className="w-full bg-[#222427] border border-[#343941] rounded px-2 py-1 text-[#E5E7EB]"
                      />
                      <input
                        type="text"
                        placeholder="Contact"
                        value={partyDraft.contact}
                        onChange={(e) => setPartyDraft((p) => ({ ...p, contact: e.target.value }))}
                        className="w-full bg-[#222427] border border-[#343941] rounded px-2 py-1 text-[#E5E7EB]"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateParty(party.id, {
                              ...partyDraft,
                              tier:
                                !partyDraft.name.includes('[NYV') && !partyDraft.address.includes('[NYV')
                                  ? 'VERIFIED_FACT'
                                  : party.tier,
                            });
                            setEditingPartyId(null);
                          }}
                          className="px-2.5 py-1 rounded bg-[#059669] text-white font-medium cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingPartyId(null)}
                          className="px-2.5 py-1 rounded bg-[#292C30] text-[#9CA3AF] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="text-[#D1D5DB] font-medium">{party.name}</div>
                      <div className="text-[#9CA3AF]">{party.organization}</div>
                      <div className="text-[#9CA3AF] font-mono text-[11px]">{party.address}</div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] font-mono text-[#9CA3AF] truncate">{party.contact}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPartyId(party.id);
                            setPartyDraft({
                              name: party.name,
                              organization: party.organization,
                              address: party.address,
                              contact: party.contact,
                            });
                          }}
                          className="text-[11px] text-[#60A5FA] hover:underline cursor-pointer shrink-0"
                        >
                          Update Party
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* 8-Volume / 27-Sub-Document Master Index */}
      <section className="bg-[#222427] border border-[#292C30] rounded-md overflow-hidden">
        <div className="px-5 py-4 border-b border-[#292C30] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#3B82F6]" />
            <div>
              <h2 className="text-sm font-semibold text-[#E5E7EB]">
                8-Volume / 27-Sub-Document Master Portfolio Index (MDI-OH-COL-001)
              </h2>
              <p className="text-xs text-[#9CA3AF]">
                Complete controlled hierarchy from Volume 01 (Administration) through Volume 08 (Resolution)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-2.5 top-2" />
              <input
                type="text"
                placeholder="Filter doc code or title..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-[#17191C] border border-[#343941] rounded pl-8 pr-3 py-1 text-xs text-[#E5E7EB]"
              />
            </div>
            <select
              value={volumeFilter}
              onChange={(e) => setVolumeFilter(e.target.value)}
              className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1 text-xs text-[#E5E7EB]"
            >
              <option value="ALL">All 8 Volumes ({db.volumeSubDocuments.length})</option>
              {volumes.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#292C30] bg-[#1B1D20] text-[#9CA3AF]">
                <th className="py-2.5 px-4 font-medium">Consolidated ID</th>
                <th className="py-2.5 px-4 font-medium">Standalone Doc ID</th>
                <th className="py-2.5 px-4 font-medium">Volume</th>
                <th className="py-2.5 px-4 font-medium">Title</th>
                <th className="py-2.5 px-4 font-medium">Status Classification</th>
                <th className="py-2.5 px-4 font-medium">Cross-Ref</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#292C30]">
              {filteredSubDocs.map((doc) => (
                <tr key={doc.consolidatedCode} className="hover:bg-[#26292D] transition-colors">
                  <td className="py-2.5 px-4 font-mono text-[#60A5FA]">{doc.consolidatedCode}</td>
                  <td className="py-2.5 px-4 font-mono text-[#E5E7EB]">{doc.standaloneId}</td>
                  <td className="py-2.5 px-4 text-[#9CA3AF]">{doc.volume}</td>
                  <td className="py-2.5 px-4 text-[#E5E7EB] font-medium">{doc.title}</td>
                  <td className="py-2.5 px-4">
                    <span
                      className={`font-mono text-[11px] ${
                        doc.statusClassification.includes('Verified')
                          ? 'text-[#34D399]'
                          : doc.statusClassification.includes('NYV')
                          ? 'text-[#FBBF24]'
                          : 'text-[#60A5FA]'
                      }`}
                    >
                      {doc.statusClassification}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-[#9CA3AF] font-mono">{doc.primaryCrossRef}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Counsel Review Questions */}
      <section className="bg-[#222427] border border-[#292C30] rounded-md p-5 space-y-3">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-[#3B82F6]" />
          <h2 className="text-sm font-semibold text-[#E5E7EB]">
            Privileged Consultation Questions for Licensed Ohio Counsel (AMCS-OH-COL-001)
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {db.counselQuestions.map((q) => (
            <div key={q.id} className="bg-[#17191C] border border-[#292C30] rounded p-3.5 space-y-1.5 text-xs">
              <div className="flex items-center justify-between font-mono">
                <span className="text-[#60A5FA] font-medium">{q.id} · {q.topic}</span>
                <span className="text-[#9CA3AF]">{q.statutoryRef}</span>
              </div>
              <p className="text-[#D1D5DB] leading-relaxed">{q.question}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
