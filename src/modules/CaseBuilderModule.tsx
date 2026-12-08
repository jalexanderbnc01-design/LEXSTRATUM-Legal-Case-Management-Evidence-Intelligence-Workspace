import React, { useState } from 'react';
import { Briefcase, CheckCircle2, Download, FileCode2, FolderPlus } from 'lucide-react';
import type { CaseTemplateCategory, LexStratumDatabase } from '../types/lexstratum';
import { CASE_TEMPLATE_CATALOG, generateSqliteSqlDump } from '../store/caseDatabase';
import { computeReadinessIndex } from '../utils/readinessIndex';
import { compileDocumentTemplate } from '../utils/documentCompiler';

interface CaseBuilderModuleProps {
  db: LexStratumDatabase;
  onCreateCaseWorkspace: (params: {
    title: string;
    templateCategory: CaseTemplateCategory;
    jurisdiction: string;
    custodianName: string;
  }) => void;
  onSwitchCase: (caseId: string) => void;
  onRecordExport: (format: 'JSON' | 'SQLite-SQL' | 'Markdown', filename: string) => void;
}

export const CaseBuilderModule: React.FC<CaseBuilderModuleProps> = ({
  db,
  onCreateCaseWorkspace,
  onSwitchCase,
  onRecordExport,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<CaseTemplateCategory>(
    'Tenant & Housing Law'
  );
  const [title, setTitle] = useState('');
  const [jurisdiction, setJurisdiction] = useState('Columbus, Franklin County, Ohio');
  const [custodianName, setCustodianName] = useState('Jaime A. Hernandez');

  const readiness = computeReadinessIndex(db);

  const downloadBlob = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportPacket = (format: 'JSON' | 'SQLite-SQL' | 'Markdown') => {
    const activeCase = db.cases.find((c) => c.id === db.activeCaseId) || db.cases[0];
    if (format === 'JSON') {
      const fn = `${activeCase.portfolioCode}_Packet_${new Date().toISOString().slice(0, 10)}.json`;
      downloadBlob(JSON.stringify(db, null, 2), fn, 'application/json');
      onRecordExport('JSON', fn);
    } else if (format === 'SQLite-SQL') {
      const fn = `${activeCase.portfolioCode}_SQLite_${new Date().toISOString().slice(0, 10)}.sql`;
      downloadBlob(generateSqliteSqlDump(db), fn, 'application/sql');
      onRecordExport('SQLite-SQL', fn);
    } else {
      const amcs = db.documentTemplates.find((t) => t.code === 'AMCS-OH-COL-001') || db.documentTemplates[0];
      const compiled = compileDocumentTemplate(amcs, db);
      const fn = `${activeCase.portfolioCode}_Counsel_Brief.md`;
      downloadBlob(compiled.markdown, fn, 'text/markdown');
      onRecordExport('Markdown', fn);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-[#E5E7EB]">
          Case Builder & Multi-Template Portfolio Studio
        </h1>
        <p className="text-xs text-[#9CA3AF]">
          Switch active case workspaces, export attorney consultation packets, or initialize a new evidence workspace across {CASE_TEMPLATE_CATALOG.length} legal categories
        </p>
      </div>

      {/* Attorney Consultation Packet Exporter */}
      <section className="bg-[#222427] border border-[#292C30] rounded-md p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#E5E7EB]">
              Attorney Consultation Packet Export ({db.activeCaseId})
            </h2>
            <p className="text-xs text-[#9CA3AF]">
              Current Readiness Index: <span className="font-mono text-[#60A5FA]">{readiness.totalScore.toFixed(1)}%</span> · Exports preserve full SHA-256 chain-of-custody & [NYV] disclosures
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => handleExportPacket('Markdown')}
              className="px-3 py-1.5 rounded bg-[#3B82F6] hover:bg-[#2563EB] text-white font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export Counsel Brief (.MD)
            </button>
            <button
              type="button"
              onClick={() => handleExportPacket('JSON')}
              className="px-3 py-1.5 rounded bg-[#292C30] hover:bg-[#343941] border border-[#3B4047] text-[#E5E7EB] flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Slate OS JSON
            </button>
            <button
              type="button"
              onClick={() => handleExportPacket('SQLite-SQL')}
              className="px-3 py-1.5 rounded bg-[#292C30] hover:bg-[#343941] border border-[#3B4047] text-[#E5E7EB] flex items-center gap-1.5 cursor-pointer"
            >
              <FileCode2 className="w-3.5 h-3.5" />
              SQLite Relational (.SQL)
            </button>
          </div>
        </div>
      </section>

      {/* Active Case Workspaces */}
      <section className="bg-[#222427] border border-[#292C30] rounded-md p-5 space-y-3">
        <h2 className="text-sm font-semibold text-[#E5E7EB] flex items-center gap-2">
          <Briefcase className="w-4 h-4 text-[#3B82F6]" />
          Available Case Workspaces ({db.cases.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {db.cases.map((c) => {
            const active = c.id === db.activeCaseId;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSwitchCase(c.id)}
                className={`text-left p-4 rounded border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#292C30] border-[#3B82F6]'
                    : 'bg-[#17191C] border-[#292C30] hover:bg-[#1E2024]'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-mono mb-1">
                  <span className="text-[#60A5FA] font-medium">{c.portfolioCode}</span>
                  {active && (
                    <span className="text-[#34D399] flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Active
                    </span>
                  )}
                </div>
                <div className="text-sm font-semibold text-[#E5E7EB] mb-1">{c.title}</div>
                <div className="text-xs text-[#9CA3AF]">
                  {c.templateCategory} · {c.jurisdiction}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 10 Legal Category Templates */}
      <section className="bg-[#222427] border border-[#292C30] rounded-md p-5 space-y-4">
        <div className="flex items-center gap-2">
          <FolderPlus className="w-4 h-4 text-[#3B82F6]" />
          <h2 className="text-sm font-semibold text-[#E5E7EB]">
            Create New Workspace from Legal Evidence Template ({CASE_TEMPLATE_CATALOG.length} Jurisdictional Categories)
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-2.5">
          {CASE_TEMPLATE_CATALOG.map((tpl) => {
            const selected = selectedCategory === tpl.category;
            return (
              <button
                key={tpl.category}
                type="button"
                onClick={() => setSelectedCategory(tpl.category)}
                className={`text-left p-3 rounded border text-xs transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#292C30] border-[#3B82F6]'
                    : 'bg-[#17191C] border-[#292C30] hover:bg-[#1E2024]'
                }`}
              >
                <div className="font-mono text-[11px] text-[#60A5FA] mb-1">{tpl.codePrefix}</div>
                <div className="font-semibold text-[#E5E7EB] mb-1">{tpl.category}</div>
                <div className="text-[11px] text-[#9CA3AF] line-clamp-2">{tpl.description}</div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-2 border-t border-[#292C30]">
          <div>
            <label className="block text-[#9CA3AF] mb-1">Workspace Title</label>
            <input
              type="text"
              placeholder={`${selectedCategory} Evidence Portfolio`}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
            />
          </div>
          <div>
            <label className="block text-[#9CA3AF] mb-1">Jurisdiction</label>
            <input
              type="text"
              value={jurisdiction}
              onChange={(e) => setJurisdiction(e.target.value)}
              className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
            />
          </div>
          <div>
            <label className="block text-[#9CA3AF] mb-1">Portfolio Custodian</label>
            <input
              type="text"
              value={custodianName}
              onChange={(e) => setCustodianName(e.target.value)}
              className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              onCreateCaseWorkspace({
                title: title.trim() || `${selectedCategory} Evidence Portfolio`,
                templateCategory: selectedCategory,
                jurisdiction: jurisdiction.trim() || 'City of Columbus, Ohio',
                custodianName: custodianName.trim() || 'Jaime A. Hernandez',
              });
              setTitle('');
            }}
            className="px-4 py-1.5 rounded bg-[#059669] hover:bg-[#047857] text-white text-xs font-medium cursor-pointer"
          >
            Initialize Workspace ({selectedCategory})
          </button>
        </div>
      </section>
    </div>
  );
};
