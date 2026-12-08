import React from 'react';
import { ShieldCheck, ShieldAlert, X, Check, Ban } from 'lucide-react';
import type { ApprovalRequest } from '../types/lexstratum';

interface ApprovalGateModalProps {
  requests: ApprovalRequest[];
  isOpen: boolean;
  onClose: () => void;
  onApprove: (requestId: string) => void;
  onReject: (requestId: string) => void;
}

export const ApprovalGateModal: React.FC<ApprovalGateModalProps> = ({
  requests,
  isOpen,
  onClose,
  onApprove,
  onReject,
}) => {
  if (!isOpen) return null;

  const pending = requests.filter((r) => r.status === 'Pending');
  const history = requests.filter((r) => r.status !== 'Pending').slice(0, 8);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" onClick={onClose}>
      <div
        className="w-full max-w-2xl bg-[#222427] border border-[#343941] rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#292C30] flex items-center justify-between bg-[#1B1D20]">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#D97706]" />
            <div>
              <h2 className="text-sm font-semibold text-[#E5E7EB]">Human-in-the-Loop Approval Gate</h2>
              <p className="text-xs text-[#9CA3AF]">
                Slate Regimen Governance · All verified fact, evidence metadata, and notice mutations require human sign-off
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded text-[#9CA3AF] hover:text-[#E5E7EB] hover:bg-[#292C30] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* Governance Policy Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="bg-[#17191C] border border-[#292C30] rounded p-2.5">
              <span className="text-[#34D399] font-medium block mb-0.5">Automatic</span>
              <span className="text-[#9CA3AF]">Analyze uploads, detect gaps, research statutes, draft templates</span>
            </div>
            <div className="bg-[#17191C] border border-[#292C30] rounded p-2.5">
              <span className="text-[#FBBF24] font-medium block mb-0.5">Approval Required</span>
              <span className="text-[#9CA3AF]">Modify verified facts, alter metadata, send HR/mgmt notices, submit complaints</span>
            </div>
            <div className="bg-[#17191C] border border-[#292C30] rounded p-2.5">
              <span className="text-[#EF4444] font-medium block mb-0.5">Restricted / Manual Review</span>
              <span className="text-[#9CA3AF]">Deleting [ORIG] evidence blocked; external legal filings require manual counsel review</span>
            </div>
          </div>

          {/* Pending Queue */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-medium text-[#9CA3AF] uppercase tracking-wider">
              Pending Human Approval ({pending.length})
            </h3>
            {pending.length === 0 ? (
              <div className="bg-[#17191C] border border-[#292C30] rounded p-4 text-xs text-[#9CA3AF] text-center">
                No pending mutations awaiting approval.
              </div>
            ) : (
              pending.map((req) => (
                <div key={req.id} className="bg-[#17191C] border border-[#D97706]/40 rounded p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="w-3.5 h-3.5 text-[#FBBF24]" />
                      <span className="font-mono font-medium text-[#E5E7EB]">{req.actionType}</span>
                      {req.actionType === 'MANUAL_LEGAL_FILING' && (
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#EF4444]/15 text-[#FCA5A5] border border-[#EF4444]/40">
                          MANUAL REVIEW REQUIRED
                        </span>
                      )}
                      <span className="text-[#9CA3AF]">·</span>
                      <span className="font-mono text-[#60A5FA]">{req.targetEntityId}</span>
                    </div>
                    <span className="text-[#9CA3AF] font-mono">{req.source}</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-[#222427] border border-[#292C30] rounded p-2.5">
                    <div>
                      <span className="text-[#9CA3AF] block mb-0.5">Previous ({req.proposedField})</span>
                      <span className="text-[#D1D5DB] font-mono break-all">{req.previousValue || '[Empty]'}</span>
                    </div>
                    <div>
                      <span className="text-[#34D399] block mb-0.5">Proposed Value</span>
                      <span className="text-[#E5E7EB] font-mono break-all">{req.proposedValue}</span>
                    </div>
                  </div>

                  <p className="text-xs text-[#9CA3AF]">
                    <span className="text-[#E5E7EB] font-medium">Rationale:</span> {req.rationale}
                  </p>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onReject(req.id)}
                      className="px-3 py-1.5 rounded text-xs font-medium bg-[#292C30] hover:bg-[#343941] text-[#E5E7EB] border border-[#3B4047] flex items-center gap-1 cursor-pointer"
                    >
                      <Ban className="w-3.5 h-3.5 text-[#EF4444]" />
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => onApprove(req.id)}
                      className="px-3 py-1.5 rounded text-xs font-medium bg-[#059669] hover:bg-[#047857] text-white flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      {req.actionType === 'MANUAL_LEGAL_FILING'
                        ? 'Mark Manual Review Complete & Log'
                        : 'Approve & Log to Audit'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {history.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-medium text-[#9CA3AF] uppercase tracking-wider">Recent Decisions</h3>
              <div className="bg-[#17191C] border border-[#292C30] rounded divide-y divide-[#292C30] text-xs">
                {history.map((h) => (
                  <div key={h.id} className="px-3 py-2 flex items-center justify-between gap-2">
                    <span className="font-mono text-[#D1D5DB]">
                      {h.targetEntityId} · {h.proposedField}
                    </span>
                    <span
                      className={`font-mono ${
                        h.status === 'Approved' ? 'text-[#34D399]' : 'text-[#EF4444]'
                      }`}
                    >
                      {h.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
