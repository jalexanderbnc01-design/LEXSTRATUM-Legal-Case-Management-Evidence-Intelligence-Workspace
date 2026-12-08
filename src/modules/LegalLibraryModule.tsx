import React, { useState } from 'react';
import { BookOpen, ExternalLink, Scale } from 'lucide-react';
import type { EntityRefType, LexStratumDatabase } from '../types/lexstratum';
import { EntityLinkButton, TierTag } from '../components/TierBadge';

interface LegalLibraryModuleProps {
  db: LexStratumDatabase;
  onSelectEntity: (type: EntityRefType, id: string) => void;
}

export const LegalLibraryModule: React.FC<LegalLibraryModuleProps> = ({ db, onSelectEntity }) => {
  const [selectedSourceId, setSelectedSourceId] = useState<string>(db.legalSources[0]?.id || '');

  const activeSource =
    db.legalSources.find((s) => s.id === selectedSourceId) || db.legalSources[0];
  const requirementsForSource = db.legalRequirements.filter((r) => r.sourceId === activeSource?.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#E5E7EB]">
            Legal Library — Verified Statutory & Municipal Codes (Columbus, OH)
          </h1>
          <p className="text-xs text-[#9CA3AF]">
            Official statutory text excerpts segregated from case-specific factual determinations pending counsel review
          </p>
        </div>
        <span className="font-mono text-xs px-2.5 py-1 rounded bg-[#222427] border border-[#292C30] text-[#34D399]">
          {db.legalSources.length} Verified Authorities
        </span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Statutory Sources List */}
        <div className="xl:col-span-5 space-y-2.5">
          {db.legalSources.map((src) => {
            const isSelected = src.id === activeSource?.id;
            return (
              <button
                key={src.id}
                type="button"
                onClick={() => setSelectedSourceId(src.id)}
                className={`w-full text-left p-4 rounded-md border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#292C30] border-[#3B82F6]'
                    : 'bg-[#222427] border-[#292C30] hover:bg-[#26292D]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-mono text-xs font-medium text-[#60A5FA]">{src.citation}</span>
                  <TierTag tier={src.tier} compact />
                </div>
                <div className="text-sm font-medium text-[#E5E7EB] mb-1">{src.title}</div>
                <div className="text-[11px] text-[#9CA3AF]">
                  {src.jurisdiction} · {src.authority}
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Source Detail & Linked Code Requirements */}
        {activeSource && (
          <div className="xl:col-span-7 bg-[#222427] border border-[#292C30] rounded-md p-5 space-y-5">
            <div className="space-y-2 border-b border-[#292C30] pb-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-mono text-xs text-[#60A5FA]">
                  <BookOpen className="w-4 h-4" />
                  <span>{activeSource.citation}</span>
                </div>
                <a
                  href={activeSource.officialUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-[#60A5FA] hover:underline flex items-center gap-1"
                >
                  Official Reference <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <h2 className="text-base font-semibold text-[#E5E7EB]">{activeSource.title}</h2>
              <p className="text-xs text-[#D1D5DB] leading-relaxed">{activeSource.summary}</p>
              <div className="bg-[#17191C] border border-[#292C30] rounded p-3 text-xs text-[#9CA3AF] leading-relaxed">
                <span className="text-[#E5E7EB] font-medium block mb-1">Verified Statutory Excerpt:</span>
                {activeSource.fullTextExcerpt}
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-[#3B82F6]" />
                <h3 className="text-xs font-semibold text-[#E5E7EB] uppercase tracking-wider">
                  Mapped Statutory Standards & Deficiency Linkages ({requirementsForSource.length})
                </h3>
              </div>

              {requirementsForSource.length === 0 ? (
                <div className="bg-[#17191C] border border-[#292C30] rounded p-4 text-xs text-[#9CA3AF]">
                  Referenced under acoustic & environmental nuisance enforcement (C.C.C. § 2329.11 → DEF-006 / INSP-ACS-007).
                </div>
              ) : (
                <div className="space-y-2.5">
                  {requirementsForSource.map((req) => (
                    <div
                      key={req.id}
                      className="bg-[#17191C] border border-[#292C30] rounded p-3.5 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-medium text-[#E5E7EB]">{req.codeSection}</span>
                        <TierTag tier={req.tier} compact />
                      </div>
                      <p className="text-[#D1D5DB]">{req.mandatedStandard}</p>
                      <div className="text-[11px] text-[#9CA3AF]">
                        <span className="text-[#E5E7EB]">Gating Prerequisite:</span> {req.gatingStatus}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] text-[#9CA3AF]">Linked Defects:</span>
                          {req.linkedDeficiencyIds.length > 0 ? (
                            req.linkedDeficiencyIds.map((defId) => (
                              <EntityLinkButton
                                key={defId}
                                type="deficiency"
                                id={defId}
                                onSelect={onSelectEntity}
                                subtle
                              />
                            ))
                          ) : (
                            <span className="text-[11px] font-mono text-[#9CA3AF]">Life-Safety Audit</span>
                          )}
                        </div>
                        <span className="text-[11px] font-mono text-[#22D3EE]">{req.requiredInspector}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
