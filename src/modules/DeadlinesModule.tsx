import React, { useState } from 'react';
import { AlertTriangle, CalendarClock, CheckCircle2, Clock, Plus } from 'lucide-react';
import type { DeadlineRecord, LexStratumDatabase } from '../types/lexstratum';

interface DeadlinesModuleProps {
  db: LexStratumDatabase;
  onAddDeadline: (dl: DeadlineRecord) => void;
  onToggleDeadlineStatus: (dlId: string) => void;
}

export const DeadlinesModule: React.FC<DeadlinesModuleProps> = ({
  db,
  onAddDeadline,
  onToggleDeadlineStatus,
}) => {
  const [title, setTitle] = useState('');
  const [statutoryBasis, setStatutoryBasis] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');

  const activeCaseDeadlines = db.deadlines.filter(
    (d) => d.caseId === db.activeCaseId || db.activeCaseId === 'AMLEP-OH-COL-001'
  );
  const calendarConnector = db.slateConnectors.find((c) => c.id === 'CON-CALENDAR');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#E5E7EB]">
            Statutory, Agency & Procedural Deadlines Tracker
          </h1>
          <p className="text-xs text-[#9CA3AF]">
            Tracks notice-to-remedy windows, agency filing cutoffs, and Slate Calendar synchronization alerts
          </p>
        </div>

        <div className="px-3 py-1.5 rounded bg-[#222427] border border-[#292C30] text-xs font-mono text-[#D1D5DB] flex items-center gap-2">
          <CalendarClock className="w-3.5 h-3.5 text-[#3B82F6]" />
          <span>Slate Calendar: {calendarConnector?.status || 'Standby'}</span>
        </div>
      </div>

      {/* Mandatory Deadline Verification Guardrail */}
      <div className="bg-[#222427] border border-[#D97706]/40 rounded-md px-4 py-2.5 text-xs flex items-start gap-2.5 text-[#D1D5DB]">
        <AlertTriangle className="w-4 h-4 text-[#FBBF24] shrink-0 mt-0.5" />
        <div>
          <span className="text-[#FBBF24] font-medium">[Verify Current Deadline]:</span> Statutory limitations and
          administrative filing windows depend on exact trigger dates, employer headcount, and jurisdiction. Confirm all
          deadlines directly with the receiving agency or licensed legal counsel.
        </div>
      </div>

      {/* Add Custom Deadline */}
      <section className="bg-[#222427] border border-[#292C30] rounded-md p-4 space-y-3 text-xs">
        <div className="font-semibold text-[#E5E7EB] flex items-center gap-1.5">
          <Plus className="w-3.5 h-3.5 text-[#3B82F6]" />
          Log Procedural or Statutory Deadline
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="text"
            placeholder="Deadline Title (e.g., EEOC Intake Cutoff)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
          />
          <input
            type="text"
            placeholder="Statutory / Policy Basis"
            value={statutoryBasis}
            onChange={(e) => setStatutoryBasis(e.target.value)}
            className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
          />
          <input
            type="text"
            placeholder="Due Date or [NYV — Trigger Pending]"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB] font-mono"
          />
          <button
            type="button"
            disabled={!title.trim()}
            onClick={() => {
              onAddDeadline({
                id: `DL-${String(db.deadlines.length + 1).padStart(3, '0')}`,
                caseId: db.activeCaseId,
                title: title.trim(),
                statutoryBasis: statutoryBasis.trim() || '[Verify Current Deadline]',
                dueDate: dueDate.trim() || '[NYV — Pending Trigger Date]',
                status: 'Pending Trigger',
                linkedEntityId: db.activeCaseId,
                notes: notes.trim() || '[Verify Current Deadline]',
              });
              setTitle('');
              setStatutoryBasis('');
              setDueDate('');
              setNotes('');
            }}
            className="px-3 py-1.5 rounded bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-40 text-white font-medium cursor-pointer"
          >
            Add Deadline
          </button>
        </div>
        <input
          type="text"
          placeholder="Notes / Trigger condition..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
        />
      </section>

      {/* Deadlines Table */}
      <section className="bg-[#222427] border border-[#292C30] rounded-md overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#292C30] bg-[#1B1D20] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#E5E7EB] flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#FBBF24]" />
            Tracked Deadlines ({activeCaseDeadlines.length})
          </h2>
          <span className="text-[11px] font-mono text-[#9CA3AF]">Case: {db.activeCaseId}</span>
        </div>

        <div className="divide-y divide-[#292C30]">
          {activeCaseDeadlines.map((dl) => (
            <div key={dl.id} className="p-4 flex flex-wrap items-start justify-between gap-4 text-xs">
              <div className="space-y-1 max-w-2xl">
                <div className="flex items-center gap-2 font-mono">
                  <span className="text-[#60A5FA] font-semibold">{dl.id}</span>
                  <span className="text-[#9CA3AF]">·</span>
                  <span className="text-[#D1D5DB]">{dl.statutoryBasis}</span>
                </div>
                <div className="text-sm font-medium text-[#E5E7EB]">{dl.title}</div>
                <p className="text-[#9CA3AF] leading-relaxed">{dl.notes}</p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                  <div className="font-mono text-[#FBBF24]">{dl.dueDate}</div>
                  <div className="text-[11px] text-[#9CA3AF]">{dl.status}</div>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleDeadlineStatus(dl.id)}
                  className="px-2.5 py-1.5 rounded bg-[#17191C] hover:bg-[#292C30] border border-[#343941] text-[#E5E7EB] flex items-center gap-1 cursor-pointer"
                >
                  <CheckCircle2
                    className={`w-3.5 h-3.5 ${dl.status === 'Completed' ? 'text-[#34D399]' : 'text-[#9CA3AF]'}`}
                  />
                  {dl.status === 'Completed' ? 'Completed' : 'Mark Complete'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
