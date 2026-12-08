import React, { useState } from 'react';
import {
  BookOpen,
  Briefcase,
  FolderPlus,
  Landmark,
  Layers,
  Plus,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { PRACTICE_AREA_CATALOG } from '../data/seedExtensions';
import type { CaseTemplateCategory, LexStratumDatabase, NavModuleId, PracticeAreaName } from '../types/lexstratum';

interface PracticeAreaWorkspaceModuleProps {
  db: LexStratumDatabase;
  focusPracticeArea?: PracticeAreaName | 'ALL';
  onNavigate: (module: NavModuleId) => void;
  onCreateCaseWorkspace: (params: {
    title: string;
    templateCategory: CaseTemplateCategory;
    jurisdiction: string;
    custodianName: string;
  }) => void;
  onSwitchCase: (caseId: string) => void;
}

export const PracticeAreaWorkspaceModule: React.FC<PracticeAreaWorkspaceModuleProps> = ({
  db,
  focusPracticeArea = 'ALL',
  onNavigate,
  onCreateCaseWorkspace,
  onSwitchCase,
}) => {
  const [selectedArea, setSelectedArea] = useState<PracticeAreaName | 'ALL'>(focusPracticeArea);
  const [newTitle, setNewTitle] = useState('');
  const [newJurisdiction, setNewJurisdiction] = useState('City of Columbus, Franklin County, Ohio');
  const [newCustodian, setNewCustodian] = useState('Jaime A. Hernandez');
  const [createCategory, setCreateCategory] = useState<PracticeAreaName>(
    focusPracticeArea === 'ALL' ? 'Contract Law' : focusPracticeArea
  );

  const areaDetails =
    selectedArea === 'ALL'
      ? null
      : PRACTICE_AREA_CATALOG.find((a) => a.name === selectedArea) || PRACTICE_AREA_CATALOG[0];

  const matchingCases = db.cases.filter((c) => {
    if (selectedArea === 'ALL') return true;
    return (
      c.practiceArea === selectedArea ||
      c.templateCategory === selectedArea ||
      (selectedArea === 'Tenant & Housing Law' && c.id === 'AMLEP-OH-COL-001') ||
      (selectedArea === 'Employment Law' && c.id === 'EMP-OH-COL-001')
    );
  });

  const matchingSources = db.legalSources.filter(
    (s) => selectedArea === 'ALL' || s.practiceAreas?.includes(selectedArea)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#E5E7EB]">
            {areaDetails ? `${areaDetails.name} Workspace` : 'Universal Practice Area Engine (13 Legal Domains + Extensions)'}
          </h1>
          <p className="text-xs text-[#9CA3AF]">
            Modular practice-area workspaces governed by LEXSTRATUM 4-tier evidentiary separation and human-in-the-loop controls
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('agencies')}
          className="px-3 py-1.5 rounded bg-[#222427] hover:bg-[#292C30] border border-[#343941] text-xs text-[#60A5FA] flex items-center gap-1.5 cursor-pointer"
        >
          <Landmark className="w-3.5 h-3.5" />
          Open Agency Directory & Simulator
        </button>
      </div>

      {/* Practice Area Selector Strip */}
      <div className="bg-[#222427] border border-[#292C30] rounded-md p-3 flex flex-wrap gap-1.5 text-xs">
        <button
          type="button"
          onClick={() => setSelectedArea('ALL')}
          className={`px-2.5 py-1 rounded cursor-pointer ${
            selectedArea === 'ALL' ? 'bg-[#3B82F6] text-white font-medium' : 'text-[#9CA3AF] hover:text-[#E5E7EB]'
          }`}
        >
          All Practice Areas ({PRACTICE_AREA_CATALOG.length})
        </button>
        {PRACTICE_AREA_CATALOG.map((area) => (
          <button
            key={area.name}
            type="button"
            onClick={() => {
              setSelectedArea(area.name);
              setCreateCategory(area.name);
            }}
            className={`px-2.5 py-1 rounded cursor-pointer ${
              selectedArea === area.name
                ? 'bg-[#3B82F6] text-white font-medium'
                : 'text-[#9CA3AF] hover:text-[#E5E7EB]'
            }`}
          >
            {area.name}
          </button>
        ))}
      </div>

      {/* Focused Practice Area Header */}
      {areaDetails && (
        <section className="bg-[#222427] border border-[#292C30] rounded-md p-5 grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
          <div className="space-y-1">
            <span className="font-mono text-[#60A5FA] uppercase">Scope & Evidentiary Focus</span>
            <h2 className="text-sm font-semibold text-[#E5E7EB]">{areaDetails.name}</h2>
            <p className="text-[#D1D5DB] leading-relaxed">{areaDetails.focus}</p>
          </div>
          <div className="space-y-1">
            <span className="font-mono text-[#34D399] uppercase">Baseline Statutory / Policy Authorities</span>
            <p className="text-[#E5E7EB] font-medium">{areaDetails.keyStatutes}</p>
            <p className="text-[#9CA3AF]">Verify current effective text in Legal Library prior to reliance.</p>
          </div>
          <div className="space-y-1">
            <span className="font-mono text-[#FBBF24] uppercase">Primary Oversight / Resolution Venues</span>
            <p className="text-[#E5E7EB] font-medium">{areaDetails.primaryAgencies}</p>
            <div className="pt-1 flex gap-2">
              {areaDetails.name === 'Tenant & Housing Law' && (
                <button
                  type="button"
                  onClick={() => onNavigate('housing')}
                  className="text-[#60A5FA] hover:underline cursor-pointer"
                >
                  Open Full Housing Module
                </button>
              )}
              {(areaDetails.navGroup === 'Employment' ||
                areaDetails.navGroup === 'Human Resources' ||
                areaDetails.navGroup === 'Labor') && (
                <button
                  type="button"
                  onClick={() => onNavigate('employment')}
                  className="text-[#60A5FA] hover:underline cursor-pointer"
                >
                  Open 18-View Employment Workspace
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Grid of Practice Area Cards (when ALL) + Active Cases + Quick Template Initializer */}
      {selectedArea === 'ALL' && (
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {PRACTICE_AREA_CATALOG.map((area) => {
            const count = db.cases.filter(
              (c) => c.practiceArea === area.name || c.templateCategory === area.name
            ).length;
            return (
              <div
                key={area.name}
                className="bg-[#222427] border border-[#292C30] rounded-md p-4 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-[#60A5FA]">{area.codePrefix}</span>
                    <span className="text-[#9CA3AF]">{count} active workspace(s)</span>
                  </div>
                  <h3 className="text-sm font-semibold text-[#E5E7EB]">{area.name}</h3>
                  <p className="text-xs text-[#9CA3AF] leading-relaxed">{area.focus}</p>
                </div>
                <div className="pt-2 border-t border-[#292C30] flex items-center justify-between text-[11px]">
                  <span className="text-[#D1D5DB] truncate max-w-[200px]">{area.keyStatutes}</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (area.name === 'Tenant & Housing Law') onNavigate('housing');
                      else if (area.name === 'Employment Law' || area.name === 'Workplace Safety' || area.name === 'Disability & Accommodations' || area.name === 'Discrimination & Retaliation')
                        onNavigate('employment');
                      else if (area.name === 'Human Resources') onNavigate('human-resources');
                      else if (area.name === 'Labor Law') onNavigate('labor');
                      else {
                        setSelectedArea(area.name);
                        setCreateCategory(area.name);
                      }
                    }}
                    className="text-[#60A5FA] hover:underline cursor-pointer shrink-0 font-medium"
                  >
                    Open Area
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Active Case Workspaces + Initialize New Workspace */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 bg-[#222427] border border-[#292C30] rounded-md p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#E5E7EB] flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-[#3B82F6]" />
              Matching Case Workspaces ({matchingCases.length})
            </h2>
            <span className="text-[11px] font-mono text-[#9CA3AF]">Isolated Evidentiary Vaults</span>
          </div>

          {matchingCases.length === 0 ? (
            <div className="bg-[#17191C] border border-[#292C30] rounded p-4 text-xs text-[#9CA3AF]">
              No case workspace created in {selectedArea} yet. Use the initializer on the right to launch a template-governed case file with clean [NYV] slots.
            </div>
          ) : (
            <div className="space-y-2.5">
              {matchingCases.map((c) => {
                const isActive = c.id === db.activeCaseId;
                return (
                  <div
                    key={c.id}
                    className={`bg-[#17191C] border rounded p-3.5 flex flex-wrap items-center justify-between gap-3 ${
                      isActive ? 'border-[#3B82F6]' : 'border-[#292C30]'
                    }`}
                  >
                    <div className="space-y-1 max-w-xl">
                      <div className="flex items-center gap-2 text-[11px] font-mono">
                        <span className="text-[#60A5FA] font-semibold">{c.portfolioCode}</span>
                        <span className="text-[#9CA3AF]">·</span>
                        <span className="text-[#D1D5DB]">{c.practiceArea || c.templateCategory}</span>
                        <span className="text-[#9CA3AF]">·</span>
                        <span className="text-[#FBBF24]">{c.confidentialityTier}</span>
                      </div>
                      <div className="text-xs font-medium text-[#E5E7EB]">{c.title}</div>
                      <p className="text-[11px] text-[#9CA3AF]">{c.summary}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSwitchCase(c.id)}
                      className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer ${
                        isActive
                          ? 'bg-[#059669]/20 text-[#34D399] border border-[#059669]/40'
                          : 'bg-[#292C30] hover:bg-[#343941] text-[#E5E7EB]'
                      }`}
                    >
                      {isActive ? 'Active Case' : 'Switch Active Case'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {matchingSources.length > 0 && (
            <div className="pt-3 border-t border-[#292C30] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#E5E7EB] flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-[#3B82F6]" />
                  Applicable Legal Authorities ({matchingSources.length})
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('legal-library')}
                  className="text-[#60A5FA] hover:underline cursor-pointer"
                >
                  Open Legal Library
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                {matchingSources.slice(0, 4).map((s) => (
                  <div key={s.id} className="bg-[#17191C] border border-[#292C30] rounded p-2.5">
                    <div className="font-mono text-[11px] text-[#60A5FA]">{s.citation}</div>
                    <div className="text-[#E5E7EB] font-medium truncate">{s.title}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Create New Practice-Area Workspace */}
        <div className="xl:col-span-5 bg-[#222427] border border-[#292C30] rounded-md p-5 space-y-3 text-xs">
          <div className="flex items-center gap-2">
            <FolderPlus className="w-4 h-4 text-[#059669]" />
            <h2 className="text-sm font-semibold text-[#E5E7EB]">
              Initialize Pluggable Practice-Area Case
            </h2>
          </div>
          <p className="text-[#9CA3AF]">
            Launches an isolated case vault with 4-tier evidentiary controls, [NYV] intake slots, and audit logging.
          </p>

          <div>
            <label className="block text-[#9CA3AF] mb-1">Practice Area Template</label>
            <select
              value={createCategory}
              onChange={(e) => setCreateCategory(e.target.value as PracticeAreaName)}
              className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
            >
              {PRACTICE_AREA_CATALOG.map((area) => (
                <option key={area.name} value={area.name}>
                  {area.name} ({area.codePrefix})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[#9CA3AF] mb-1">Case Title</label>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={`e.g., ${createCategory} — Dispute Matter`}
              className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
            />
          </div>

          <div>
            <label className="block text-[#9CA3AF] mb-1">Jurisdiction</label>
            <input
              type="text"
              value={newJurisdiction}
              onChange={(e) => setNewJurisdiction(e.target.value)}
              className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
            />
          </div>

          <div>
            <label className="block text-[#9CA3AF] mb-1">Custodian Name</label>
            <input
              type="text"
              value={newCustodian}
              onChange={(e) => setNewCustodian(e.target.value)}
              className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
            />
          </div>

          <button
            type="button"
            disabled={!newTitle.trim()}
            onClick={() => {
              onCreateCaseWorkspace({
                title: newTitle.trim(),
                templateCategory: createCategory,
                jurisdiction: newJurisdiction.trim() || 'Columbus, Ohio',
                custodianName: newCustodian.trim() || 'Jaime A. Hernandez',
              });
              setNewTitle('');
            }}
            className="w-full py-2 rounded bg-[#059669] hover:bg-[#047857] disabled:opacity-40 text-white font-medium flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Create Practice-Area Workspace
          </button>

          <div className="pt-2 border-t border-[#292C30] flex items-center gap-2 text-[11px] text-[#9CA3AF]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#34D399] shrink-0" />
            <span>Zero placeholder facts or synthetic damages are created in new workspaces.</span>
          </div>
        </div>
      </section>
    </div>
  );
};
