import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Eye,
  FileCheck2,
  Lock,
  Plus,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  EntityRefType,
  EvidenceFile,
  EvidentiaryTier,
  LexStratumDatabase,
} from '../types/lexstratum';
import { extractFileMetadata } from '../utils/cryptoAndExif';
import { isNyv } from '../utils/readinessIndex';
import { EntityLinkButton, TierTag } from '../components/TierBadge';

interface EvidenceCenterModuleProps {
  db: LexStratumDatabase;
  onSelectEntity: (type: EntityRefType, id: string) => void;
  onUploadIntoSlot: (
    slotId: string,
    payload: {
      originalFilename: string;
      sha256Hash: string;
      fileSizeBytes: number;
      mimeType: string;
      exifVerified: boolean;
      exifSummary: string;
      captureTimestamp: string;
      dataUrl?: string;
    }
  ) => void;
  onCreateEvidenceSlot: (ev: EvidenceFile) => void;
  onAttemptDeleteEvidence: (evidenceId: string) => void;
}

export const EvidenceCenterModule: React.FC<EvidenceCenterModuleProps> = ({
  db,
  onSelectEntity,
  onUploadIntoSlot,
  onCreateEvidenceSlot,
  onAttemptDeleteEvidence,
}) => {
  const [filterType, setFilterType] = useState('ALL');
  const [previewEvidence, setPreviewEvidence] = useState<EvidenceFile | null>(null);
  const [uploadingSlotId, setUploadingSlotId] = useState<string | null>(null);
  const [showNewSlot, setShowNewSlot] = useState(false);

  const [newForm, setNewForm] = useState({
    id: `EVD-DRV-${String(db.evidenceFiles.length + 1).padStart(3, '0')}`,
    evidenceType: 'Photographs',
    title: '',
    description: '',
    copyType: '[DERIV]' as '[ORIG]' | '[DERIV]',
    parentEvidenceId: 'EVD-PHO-001',
    linkedDeficiencyId: 'DEF-001',
    tier: 'VERIFIED_FACT' as EvidentiaryTier,
    confidentiality: '[CONF-PUB]' as '[CONF-PUB]' | '[CONF-REST]' | '[CONF-PRIV]',
  });

  const evidenceTypes = Array.from(new Set(db.evidenceFiles.map((e) => e.evidenceType)));
  const filtered = db.evidenceFiles.filter(
    (e) => e.caseId === db.activeCaseId && (filterType === 'ALL' || e.evidenceType === filterType)
  );

  const hashedCount = db.evidenceFiles.filter(
    (e) => e.caseId === db.activeCaseId && !isNyv(e.sha256Hash)
  ).length;

  const handleFileChange = async (slotId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingSlotId(slotId);
    try {
      const { metadata, dataUrl } = await extractFileMetadata(file);
      onUploadIntoSlot(slotId, {
        originalFilename: file.name,
        sha256Hash: metadata.sha256Hash,
        fileSizeBytes: metadata.fileSizeBytes,
        mimeType: metadata.mimeType,
        exifVerified: metadata.exifVerified,
        exifSummary: metadata.exifSummary,
        captureTimestamp: metadata.captureTimestamp,
        dataUrl,
      });
    } finally {
      setUploadingSlotId(null);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#E5E7EB]">
            Evidence Center & Chain of Custody (MER-OH-COL-001)
          </h1>
          <p className="text-xs text-[#9CA3AF]">
            Client-side SHA-256 cryptographic hashing, EXIF header extraction, and [ORIG] read-only custody locking
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs px-2.5 py-1.5 rounded bg-[#222427] border border-[#292C30] text-[#34D399] tabular-nums">
            {hashedCount}/{db.evidenceFiles.length} SHA-256 Verified
          </span>
          <button
            type="button"
            onClick={() => setShowNewSlot((s) => !s)}
            className="px-3 py-1.5 rounded bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New Evidence / [DERIV] Slot
          </button>
        </div>
      </div>

      {/* Create New Evidence Slot Drawer */}
      {showNewSlot && (
        <section className="bg-[#222427] border border-[#3B82F6]/40 rounded-md p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-[#E5E7EB]">Register New Evidence or [DERIV] Working Copy Slot</h2>
            <button
              type="button"
              onClick={() => setShowNewSlot(false)}
              className="text-[#9CA3AF] hover:text-[#E5E7EB] cursor-pointer"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-[#9CA3AF] mb-1">Slot ID</label>
              <input
                type="text"
                value={newForm.id}
                onChange={(e) => setNewForm((f) => ({ ...f, id: e.target.value }))}
                className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB] font-mono"
              />
            </div>
            <div>
              <label className="block text-[#9CA3AF] mb-1">Category</label>
              <select
                value={newForm.evidenceType}
                onChange={(e) => setNewForm((f) => ({ ...f, evidenceType: e.target.value }))}
                className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
              >
                <option>Lease Documents</option>
                <option>Maintenance Tickets</option>
                <option>Emails</option>
                <option>Text Messages</option>
                <option>Audio Recordings</option>
                <option>Photographs</option>
                <option>Videos</option>
                <option>Inspection Reports</option>
                <option>Receipts</option>
                <option>Formal Notices</option>
              </select>
            </div>
            <div>
              <label className="block text-[#9CA3AF] mb-1">Custody Copy Type</label>
              <select
                value={newForm.copyType}
                onChange={(e) =>
                  setNewForm((f) => ({ ...f, copyType: e.target.value as '[ORIG]' | '[DERIV]' }))
                }
                className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB] font-mono"
              >
                <option value="[ORIG]">[ORIG] Read-Only Original</option>
                <option value="[DERIV]">[DERIV] Annotated Working Copy</option>
              </select>
            </div>
            <div>
              <label className="block text-[#9CA3AF] mb-1">Confidentiality</label>
              <select
                value={newForm.confidentiality}
                onChange={(e) =>
                  setNewForm((f) => ({
                    ...f,
                    confidentiality: e.target.value as '[CONF-PUB]' | '[CONF-REST]' | '[CONF-PRIV]',
                  }))
                }
                className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB] font-mono"
              >
                <option value="[CONF-PUB]">[CONF-PUB]</option>
                <option value="[CONF-REST]">[CONF-REST]</option>
                <option value="[CONF-PRIV]">[CONF-PRIV]</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <label className="block text-[#9CA3AF] mb-1">Evidence Title</label>
              <input
                type="text"
                placeholder="e.g., Annotated Photo Plate: Living Room Ceiling Scale Overlay"
                value={newForm.title}
                onChange={(e) => setNewForm((f) => ({ ...f, title: e.target.value }))}
                className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
              />
            </div>
            <div>
              <label className="block text-[#9CA3AF] mb-1">Linked Deficiency</label>
              <select
                value={newForm.linkedDeficiencyId}
                onChange={(e) => setNewForm((f) => ({ ...f, linkedDeficiencyId: e.target.value }))}
                className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB] font-mono"
              >
                {db.deficiencies.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.id} ({d.location})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={!newForm.title.trim()}
              onClick={() => {
                onCreateEvidenceSlot({
                  id: newForm.id.trim(),
                  caseId: db.activeCaseId,
                  evidenceType: newForm.evidenceType,
                  title: newForm.title.trim(),
                  description: newForm.description.trim() || 'Custodian-registered evidence slot.',
                  captureTimestamp: '[NYV]',
                  dateCollected: '[NYV]',
                  originalFilename: `[NYV — ${newForm.id}]`,
                  originalSource: 'Custodian Intake',
                  archivePath:
                    newForm.copyType === '[ORIG]'
                      ? '/01_ORIGINALS_READ_ONLY/'
                      : '/02_WORKING_DERIVATIVES/',
                  copyType: newForm.copyType,
                  parentEvidenceId:
                    newForm.copyType === '[DERIV]' ? newForm.parentEvidenceId : undefined,
                  sha256Hash: '[NYV — Pending File Upload]',
                  exifVerified: false,
                  linkedDeficiencyIds: [newForm.linkedDeficiencyId],
                  linkedIncidentIds: [],
                  linkedCommIds: [],
                  tier: 'NYV',
                  confidentiality: newForm.confidentiality,
                  isOriginalLocked: newForm.copyType === '[ORIG]',
                });
                setShowNewSlot(false);
                setNewForm((f) => ({
                  ...f,
                  id: `EVD-DRV-${String(db.evidenceFiles.length + 2).padStart(3, '0')}`,
                  title: '',
                  description: '',
                }));
              }}
              className="px-3 py-1.5 rounded bg-[#059669] hover:bg-[#047857] disabled:opacity-40 text-white font-medium cursor-pointer"
            >
              Register Evidence Slot
            </button>
          </div>
        </section>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#222427] border border-[#292C30] rounded-md px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFilterType('ALL')}
            className={`px-2.5 py-1 rounded cursor-pointer ${
              filterType === 'ALL'
                ? 'bg-[#3B82F6] text-white font-medium'
                : 'text-[#9CA3AF] hover:text-[#E5E7EB]'
            }`}
          >
            All ({db.evidenceFiles.length})
          </button>
          {evidenceTypes.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilterType(t)}
              className={`px-2.5 py-1 rounded cursor-pointer ${
                filterType === t
                  ? 'bg-[#3B82F6] text-white font-medium'
                  : 'text-[#9CA3AF] hover:text-[#E5E7EB]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="text-[11px] text-[#9CA3AF] flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5 text-[#D97706]" />
          <span>[ORIG] deletion restricted by Slate Regimen</span>
        </div>
      </div>

      {/* Evidence Register Table */}
      <section className="bg-[#222427] border border-[#292C30] rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#292C30] bg-[#1B1D20] text-[#9CA3AF]">
                <th className="py-2.5 px-4 font-medium">ID & Custody</th>
                <th className="py-2.5 px-4 font-medium">Title & Description</th>
                <th className="py-2.5 px-4 font-medium">SHA-256 & EXIF Metadata</th>
                <th className="py-2.5 px-4 font-medium">Linked Records</th>
                <th className="py-2.5 px-4 font-medium text-right">Intake & Vault Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#292C30]">
              {filtered.map((ev) => {
                const isHashed = !isNyv(ev.sha256Hash);
                return (
                  <tr key={ev.id} className="hover:bg-[#26292D] transition-colors">
                    <td className="py-3 px-4 align-top space-y-1.5 w-44">
                      <div className="flex items-center gap-1.5 font-mono">
                        <EntityLinkButton type="evidence" id={ev.id} onSelect={onSelectEntity} />
                        <span className="text-[11px] text-[#9CA3AF]">{ev.copyType}</span>
                      </div>
                      <TierTag tier={ev.tier} compact />
                      <div className="text-[11px] font-mono text-[#9CA3AF]">{ev.confidentiality}</div>
                    </td>

                    <td className="py-3 px-4 align-top space-y-1 max-w-md">
                      <div className="text-[#E5E7EB] font-medium">{ev.title}</div>
                      <div className="text-[#9CA3AF] leading-relaxed">{ev.description}</div>
                      <div className="text-[11px] font-mono text-[#6B7280]">{ev.archivePath}</div>
                    </td>

                    <td className="py-3 px-4 align-top space-y-1 font-mono text-[11px] max-w-xs">
                      <div className="flex items-center gap-1.5">
                        {isHashed ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399] shrink-0" />
                        ) : (
                          <ShieldAlert className="w-3.5 h-3.5 text-[#FBBF24] shrink-0" />
                        )}
                        <span className="text-[#E5E7EB] truncate">{ev.originalFilename}</span>
                      </div>
                      <div
                        className={`truncate ${isHashed ? 'text-[#34D399]' : 'text-[#9CA3AF]'}`}
                        title={ev.sha256Hash}
                      >
                        SHA-256: {ev.sha256Hash}
                      </div>
                      <div className="text-[#9CA3AF] truncate">
                        EXIF: {ev.exifVerified ? ev.exifSummary : ev.captureTimestamp}
                      </div>
                    </td>

                    <td className="py-3 px-4 align-top">
                      <div className="flex flex-wrap gap-1 max-w-[160px]">
                        {ev.linkedDeficiencyIds.map((defId) => (
                          <EntityLinkButton
                            key={defId}
                            type="deficiency"
                            id={defId}
                            onSelect={onSelectEntity}
                            subtle
                          />
                        ))}
                        {ev.linkedDeficiencyIds.length === 0 && (
                          <span className="text-[#9CA3AF] font-mono text-[11px]">Portfolio</span>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-4 align-top text-right space-y-2 w-48">
                      <div className="flex items-center justify-end gap-1.5">
                        <label className="px-2.5 py-1.5 rounded bg-[#292C30] hover:bg-[#343941] border border-[#3B4047] text-[#E5E7EB] font-medium inline-flex items-center gap-1.5 cursor-pointer">
                          <Upload className="w-3.5 h-3.5 text-[#60A5FA]" />
                          <span>{uploadingSlotId === ev.id ? 'Hashing...' : 'Upload & Hash'}</span>
                          <input
                            type="file"
                            className="hidden"
                            onChange={(e) => handleFileChange(ev.id, e)}
                          />
                        </label>
                        {ev.dataUrl && (
                          <button
                            type="button"
                            onClick={() => setPreviewEvidence(ev)}
                            className="p-1.5 rounded bg-[#292C30] hover:bg-[#343941] border border-[#3B4047] text-[#E5E7EB] cursor-pointer"
                            title="Preview uploaded file"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onAttemptDeleteEvidence(ev.id)}
                          className="p-1.5 rounded bg-[#17191C] hover:bg-[#EF4444]/15 border border-[#292C30] text-[#9CA3AF] hover:text-[#EF4444] cursor-pointer"
                          title={
                            ev.isOriginalLocked
                              ? 'Restricted: Cannot delete [ORIG] evidence'
                              : 'Remove derivative slot'
                          }
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {isHashed && (
                        <button
                          type="button"
                          onClick={() => navigator.clipboard?.writeText(ev.sha256Hash)}
                          className="text-[11px] font-mono text-[#60A5FA] hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Copy className="w-3 h-3" /> Copy SHA-256
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Preview Modal */}
      {previewEvidence && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setPreviewEvidence(null)}
        >
          <div
            className="bg-[#222427] border border-[#343941] rounded-lg max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-[#292C30] flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 font-mono">
                <FileCheck2 className="w-4 h-4 text-[#34D399]" />
                <span className="text-[#E5E7EB] font-medium">
                  {previewEvidence.id} · {previewEvidence.originalFilename}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewEvidence(null)}
                className="text-[#9CA3AF] hover:text-[#E5E7EB] cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="p-4 overflow-auto flex-1 bg-[#17191C] flex flex-col items-center justify-center">
              {previewEvidence.mimeType?.startsWith('image/') && previewEvidence.dataUrl ? (
                <img
                  src={previewEvidence.dataUrl}
                  alt={previewEvidence.title}
                  className="max-h-[60vh] object-contain rounded border border-[#292C30]"
                />
              ) : previewEvidence.mimeType === 'application/pdf' && previewEvidence.dataUrl ? (
                <iframe
                  src={previewEvidence.dataUrl}
                  title={previewEvidence.title}
                  className="w-full h-[60vh] rounded border border-[#292C30]"
                />
              ) : (
                <div className="text-xs font-mono text-[#9CA3AF] p-6 text-center space-y-2">
                  <p className="text-[#E5E7EB]">Binary / Archive File Verified via SHA-256</p>
                  <p className="break-all text-[#34D399]">{previewEvidence.sha256Hash}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
