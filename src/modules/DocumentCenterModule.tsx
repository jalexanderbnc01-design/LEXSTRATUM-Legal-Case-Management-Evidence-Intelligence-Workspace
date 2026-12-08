import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import type { DocumentTemplate, LexStratumDatabase } from '../types/lexstratum';
import { buildDocxBlob, buildPrintableHtml, compileDocumentTemplate } from '../utils/documentCompiler';

interface DocumentCenterModuleProps {
  db: LexStratumDatabase;
  onCompileDocument: (template: DocumentTemplate) => void;
  onRequestApproveDocument: (template: DocumentTemplate, targetStatus: 'Final' | 'Submitted') => void;
  onRecordExport?: (format: 'DOCX' | 'HTML' | 'Markdown', filename: string) => void;
}

export const DocumentCenterModule: React.FC<DocumentCenterModuleProps> = ({
  db,
  onCompileDocument,
  onRequestApproveDocument,
  onRecordExport,
}) => {
  const [domainFilter, setDomainFilter] = useState<'ALL' | 'Housing' | 'Employment'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    db.documentTemplates[0]?.id || 'TPL-01'
  );

  const domainTemplates = db.documentTemplates.filter((t) => {
    const inferredDomain = t.domain || (t.code.startsWith('EMP-') ? 'Employment' : 'Housing');
    return domainFilter === 'ALL' || inferredDomain === domainFilter;
  });

  const categories = Array.from(new Set(domainTemplates.map((t) => t.category)));
  const filteredTemplates = domainTemplates.filter(
    (t) => categoryFilter === 'ALL' || t.category === categoryFilter
  );

  const selectedTemplate =
    db.documentTemplates.find((t) => t.id === selectedTemplateId) ||
    filteredTemplates[0] ||
    db.documentTemplates[0];
  const compiled = compileDocumentTemplate(selectedTemplate, db);

  const housingCount = db.documentTemplates.filter(
    (t) => (t.domain || (t.code.startsWith('EMP-') ? 'Employment' : 'Housing')) === 'Housing'
  ).length;
  const employmentCount = db.documentTemplates.filter(
    (t) => (t.domain || (t.code.startsWith('EMP-') ? 'Employment' : 'Housing')) === 'Employment'
  ).length;

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePrintPdf = () => {
    onCompileDocument(selectedTemplate);
    window.print();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#E5E7EB]">
            Document Generation Center ({db.documentTemplates.length} Controlled Templates)
          </h1>
          <p className="text-xs text-[#9CA3AF]">
            Auto-populates Housing & Employment records, flags [NYV] gaps, tracks Needs Revision alerts, and exports PDF, DOCX, HTML, & Markdown
          </p>
        </div>
        <span className="font-mono text-xs px-2.5 py-1 rounded bg-[#222427] border border-[#292C30] text-[#E5E7EB]">
          {db.documentTemplates.filter((t) => t.needsRevision).length} Needs Revision
        </span>
      </div>

      {/* Domain Switcher (All 52 / Housing 22 / Employment 30) */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <button
          type="button"
          onClick={() => {
            setDomainFilter('ALL');
            setCategoryFilter('ALL');
          }}
          className={`px-3 py-1.5 rounded border cursor-pointer ${
            domainFilter === 'ALL'
              ? 'bg-[#3B82F6] border-[#3B82F6] text-white font-medium'
              : 'bg-[#222427] border-[#292C30] text-[#9CA3AF] hover:text-[#E5E7EB]'
          }`}
        >
          All Templates ({db.documentTemplates.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setDomainFilter('Housing');
            setCategoryFilter('ALL');
          }}
          className={`px-3 py-1.5 rounded border cursor-pointer ${
            domainFilter === 'Housing'
              ? 'bg-[#3B82F6] border-[#3B82F6] text-white font-medium'
              : 'bg-[#222427] border-[#292C30] text-[#9CA3AF] hover:text-[#E5E7EB]'
          }`}
        >
          Housing Portfolio ({housingCount})
        </button>
        <button
          type="button"
          onClick={() => {
            setDomainFilter('Employment');
            setCategoryFilter('ALL');
          }}
          className={`px-3 py-1.5 rounded border cursor-pointer ${
            domainFilter === 'Employment'
              ? 'bg-[#3B82F6] border-[#3B82F6] text-white font-medium'
              : 'bg-[#222427] border-[#292C30] text-[#9CA3AF] hover:text-[#E5E7EB]'
          }`}
        >
          Employment & HR ({employmentCount})
        </button>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-1.5 bg-[#222427] border border-[#292C30] rounded-md p-2.5 text-xs">
        <button
          type="button"
          onClick={() => setCategoryFilter('ALL')}
          className={`px-2.5 py-1 rounded cursor-pointer ${
            categoryFilter === 'ALL'
              ? 'bg-[#292C30] text-[#E5E7EB] font-medium'
              : 'text-[#9CA3AF] hover:text-[#E5E7EB]'
          }`}
        >
          All Categories ({domainTemplates.length})
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-2.5 py-1 rounded cursor-pointer ${
              categoryFilter === cat
                ? 'bg-[#292C30] text-[#E5E7EB] font-medium'
                : 'text-[#9CA3AF] hover:text-[#E5E7EB]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Split Workspace: 52 Templates List + Live Compiler Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Template Selector Rail */}
        <div className="xl:col-span-5 bg-[#222427] border border-[#292C30] rounded-md overflow-hidden flex flex-col max-h-[680px]">
          <div className="px-4 py-3 border-b border-[#292C30] bg-[#1B1D20] text-xs font-medium text-[#9CA3AF]">
            Controlled Templates ({filteredTemplates.length})
          </div>
          <div className="overflow-y-auto divide-y divide-[#292C30]">
            {filteredTemplates.map((tpl) => {
              const isSelected = tpl.id === selectedTemplate.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setSelectedTemplateId(tpl.id)}
                  className={`w-full text-left p-3.5 transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#292C30]' : 'hover:bg-[#26292D]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono mb-1">
                    <span className="text-[#60A5FA] font-medium">{tpl.code}</span>
                    <div className="flex items-center gap-1.5">
                      {tpl.needsRevision && (
                        <span className="text-[#FBBF24] bg-[#D97706]/15 px-1.5 py-0.5 rounded">
                          NEEDS REVISION
                        </span>
                      )}
                      <span
                        className={
                          tpl.reviewStatus === 'Final' || tpl.reviewStatus === 'Submitted'
                            ? 'text-[#34D399]'
                            : 'text-[#9CA3AF]'
                        }
                      >
                        {tpl.reviewStatus}
                      </span>
                    </div>
                  </div>
                  <div className="text-xs font-medium text-[#E5E7EB] mb-1">{tpl.title}</div>
                  <div className="flex items-center justify-between text-[11px] text-[#9CA3AF]">
                    <span>{tpl.volumeRef}</span>
                    <span className="font-mono tabular-nums">{tpl.completionPct}%</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Document Compiler & Multi-Format Export Preview */}
        <div className="xl:col-span-7 bg-[#222427] border border-[#292C30] rounded-md flex flex-col max-h-[680px]">
          <div className="px-4 py-3 border-b border-[#292C30] bg-[#1B1D20] flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono text-[#60A5FA]">
                <FileText className="w-3.5 h-3.5" />
                <span>{selectedTemplate.code}</span>
                <span>·</span>
                <span>{selectedTemplate.revision}</span>
                <span>·</span>
                <span className="text-[#9CA3AF]">{selectedTemplate.confidentiality}</span>
              </div>
              <h2 className="text-sm font-semibold text-[#E5E7EB]">{selectedTemplate.title}</h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  const filename = `${selectedTemplate.code}_${selectedTemplate.revision.replace(/\s+/g, '')}.md`;
                  onCompileDocument(selectedTemplate);
                  downloadBlob(new Blob([compiled.markdown], { type: 'text/markdown' }), filename);
                  onRecordExport?.('Markdown', filename);
                }}
                className="px-2.5 py-1.5 rounded bg-[#292C30] hover:bg-[#343941] border border-[#3B4047] text-[#E5E7EB] flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                .MD
              </button>
              <button
                type="button"
                onClick={() => {
                  const filename = `${selectedTemplate.code}.docx`;
                  onCompileDocument(selectedTemplate);
                  downloadBlob(buildDocxBlob(selectedTemplate.title, compiled.markdown), filename);
                  onRecordExport?.('DOCX', filename);
                }}
                className="px-2.5 py-1.5 rounded bg-[#292C30] hover:bg-[#343941] border border-[#3B4047] text-[#60A5FA] font-medium flex items-center gap-1 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                .DOCX
              </button>
              <button
                type="button"
                onClick={() => {
                  const filename = `${selectedTemplate.code}.html`;
                  onCompileDocument(selectedTemplate);
                  downloadBlob(
                    new Blob([buildPrintableHtml(selectedTemplate.title, compiled.markdown)], { type: 'text/html' }),
                    filename
                  );
                  onRecordExport?.('HTML', filename);
                }}
                className="px-2.5 py-1.5 rounded bg-[#292C30] hover:bg-[#343941] border border-[#3B4047] text-[#E5E7EB] flex items-center gap-1 cursor-pointer"
              >
                <FileCode2 className="w-3.5 h-3.5" />
                .HTML
              </button>
              <button
                type="button"
                onClick={handlePrintPdf}
                className="px-2.5 py-1.5 rounded bg-[#292C30] hover:bg-[#343941] border border-[#3B4047] text-[#E5E7EB] flex items-center gap-1 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                PDF
              </button>
              <button
                type="button"
                onClick={() => onRequestApproveDocument(selectedTemplate, 'Final')}
                className="px-2.5 py-1.5 rounded bg-[#059669] hover:bg-[#047857] text-white font-medium flex items-center gap-1 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Approval Gate
              </button>
            </div>
          </div>

          {/* Highlighted [NYV] Missing Fields Banner */}
          <div className="px-4 py-2.5 border-b border-[#292C30] bg-[#17191C] text-xs">
            {compiled.missingNyvFields.length > 0 ? (
              <div className="flex items-start gap-2 text-[#FBBF24]">
                <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                <div>
                  <span className="font-medium">[NYV] Gaps Flagged Prior to External Reliance: </span>
                  <span className="text-[#D1D5DB]">{compiled.missingNyvFields.join(' · ')}</span>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-[#34D399]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>All required baseline document prerequisites verified.</span>
              </div>
            )}
          </div>

          {/* Rendered Document Markdown */}
          <div className="p-5 overflow-y-auto flex-1 bg-[#17191C]">
            <pre className="whitespace-pre-wrap font-mono text-xs text-[#E5E7EB] leading-relaxed">
              {compiled.markdown}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
