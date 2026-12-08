import React, { useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Building2,
  ClipboardList,
  Clock,
  DollarSign,
  FileSearch,
  FileText,
  HardHat,
  HeartHandshake,
  History,
  Lock,
  MessageSquare,
  Plus,
  Scale,
  ShieldAlert,
  UserCheck,
  UserX,
} from 'lucide-react';
import type {
  AccommodationRequestRecord,
  CompensationPayrollRecord,
  EmployerProfile,
  EmploymentDocType,
  EmploymentDocumentAnalysis,
  EmploymentSubViewId,
  EntityRefType,
  EvidentiaryTier,
  LegalDistinctionCategory,
  LexStratumDatabase,
  NavModuleId,
  WorkplaceIncidentRecord,
  WorkplaceSafetyRecord,
} from '../types/lexstratum';
import { EntityLinkButton, TierTag } from '../components/TierBadge';

const LEGAL_DISTINCTION_OPTIONS: LegalDistinctionCategory[] = [
  'Workplace conflict',
  'Management concern',
  'Ethical concern',
  'Policy discrepancy',
  'Contractual concern',
  'Regulatory concern',
  'Statutory concern',
  'Insufficient evidence',
  'Professional review required',
];

const EMPLOYMENT_DOC_TYPES: EmploymentDocType[] = [
  'Offer letter',
  'Employment contract',
  'Employee handbook',
  'Job description',
  'Pay stubs',
  'Performance reviews',
  'Written warnings',
  'Termination letter',
  'Severance agreement',
  'HR emails',
];

const SUB_VIEWS: Array<{ id: EmploymentSubViewId; label: string }> = [
  { id: 'employer-profiles', label: 'Employer Profiles' },
  { id: 'employment-history', label: 'Employment History' },
  { id: 'employment-agreements', label: 'Employment Agreements' },
  { id: 'job-descriptions', label: 'Job Descriptions' },
  { id: 'employee-handbooks', label: 'Employee Handbooks' },
  { id: 'workplace-policies', label: 'Workplace Policies' },
  { id: 'workplace-incident-register', label: 'Workplace Incident Register' },
  { id: 'hr-communication-center', label: 'HR Communication Center' },
  { id: 'performance-reviews', label: 'Performance Reviews' },
  { id: 'disciplinary-records', label: 'Disciplinary Records' },
  { id: 'compensation-payroll', label: 'Compensation & Payroll' },
  { id: 'working-hours-overtime', label: 'Working Hours & Overtime' },
  { id: 'workplace-safety', label: 'Workplace Safety' },
  { id: 'accommodation-requests', label: 'Accommodation Requests' },
  { id: 'discrimination-concerns', label: 'Discrimination Concerns' },
  { id: 'retaliation-concerns', label: 'Retaliation Concerns' },
  { id: 'termination-resignation', label: 'Termination & Resignation' },
  { id: 'employment-case-builder', label: 'Employment Case Builder' },
];

interface EmploymentWorkspaceModuleProps {
  db: LexStratumDatabase;
  initialSubView?: EmploymentSubViewId;
  onNavigate: (module: NavModuleId) => void;
  onSelectEntity: (type: EntityRefType, id: string) => void;
  onUpdateEmployer: (id: string, patch: Partial<EmployerProfile>) => void;
  onAddWorkplaceIncident: (inc: WorkplaceIncidentRecord) => void;
  onAddDocAnalysis: (analysis: EmploymentDocumentAnalysis) => void;
  onAddCompensationRecord: (rec: CompensationPayrollRecord) => void;
  onAddSafetyRecord: (rec: WorkplaceSafetyRecord) => void;
  onAddAccommodation: (rec: AccommodationRequestRecord) => void;
  onQueueHrCommunication: (subject: string, recipient: string, draftBody: string) => void;
}

export const EmploymentWorkspaceModule: React.FC<EmploymentWorkspaceModuleProps> = ({
  db,
  initialSubView = 'workplace-incident-register',
  onNavigate,
  onSelectEntity,
  onUpdateEmployer,
  onAddWorkplaceIncident,
  onAddDocAnalysis,
  onAddCompensationRecord,
  onAddSafetyRecord,
  onAddAccommodation,
  onQueueHrCommunication,
}) => {
  const [subView, setSubView] = useState<EmploymentSubViewId>(initialSubView);
  const employer = db.employerProfiles[0];

  // Employer editor
  const [editingEmployer, setEditingEmployer] = useState(false);
  const [empDraft, setEmpDraft] = useState(employer);

  // 17-Field Workplace Incident Form
  const [showAddIncident, setShowAddIncident] = useState(false);
  const [incForm, setIncForm] = useState({
    employer: employer?.legalEntityName || '[NYV]',
    dateTime: '',
    location: '',
    participants: '',
    incidentCategory: 'HR' as WorkplaceIncidentRecord['incidentCategory'],
    description: '',
    companyPolicy: '',
    legalReference: '[POTENTIAL LEGAL ISSUE — Pending Counsel Review]',
    witnesses: '[NYV]',
    evidence: '[NYV]',
    reportedToHr: 'No',
    employerResponse: '[NYV — None Logged]',
    personalImpact: '',
    financialImpact: '$0.00 Verified [NYV]',
    resolutionStatus: 'Open / Documenting' as WorkplaceIncidentRecord['resolutionStatus'],
    distinctionClassification: 'Workplace conflict' as LegalDistinctionCategory,
    tier: 'TENANT_ALLEGATION' as EvidentiaryTier,
  });

  // Employment Document Analyzer Form
  const [docForm, setDocForm] = useState({
    docType: 'Employment contract' as EmploymentDocType,
    documentTitle: '',
    pageRef: '',
    paragraphSectionRef: '',
    excerpt: '',
    classification: 'Contractual concern' as LegalDistinctionCategory,
    legalReference: '',
    counselQuestion: '',
  });

  // HR Communication Approval Gate Draft
  const [hrDraft, setHrDraft] = useState({ recipient: '', subject: '', body: '' });

  // Pay / Overtime Form
  const [payForm, setPayForm] = useState({
    payPeriod: '',
    scheduledHours: '',
    actualHoursWorked: '',
    overtimeHours: '',
    expectedGross: '',
    paidGross: '',
    notes: '',
  });

  // Safety Form
  const [safetyForm, setSafetyForm] = useState({
    hazardTitle: '',
    dateObserved: '',
    location: '',
    oshaReference: '29 U.S.C. § 654(a)(1)',
    reportedToManagement: '',
  });

  // Accommodation Form
  const [accForm, setAccForm] = useState({
    requestDate: '',
    limitationDomain: '',
    requestedAccommodation: '',
    medicalSupportStatus: '[REQUIRES PROF. VERIFICATION — Treating Clinician Note]',
    interactiveProcessNotes: '',
  });

  const renderDocAnalyzer = (defaultDocType?: EmploymentDocType) => {
    const filteredAnalyses = defaultDocType
      ? db.employmentDocAnalyses.filter((d) => d.docType === defaultDocType)
      : db.employmentDocAnalyses;

    return (
      <div className="space-y-4">
        <div className="bg-[#222427] border border-[#D97706]/40 rounded-md p-3.5 text-xs flex items-start gap-2.5">
          <Lock className="w-4 h-4 text-[#FBBF24] shrink-0 mt-0.5" />
          <div className="text-[#D1D5DB]">
            <span className="font-semibold text-[#FBBF24]">Confidentiality & Authorization Guardrail:</span>{' '}
            Retain only personal agreements, pay stubs, policies issued to you, and factual records. Every citation below binds to a specific document, page, and paragraph/section (or explicitly flags <code className="font-mono text-[#FBBF24]">[NYV]</code>).
          </div>
        </div>

        <section className="bg-[#222427] border border-[#292C30] rounded-md p-4 space-y-3 text-xs">
          <div className="flex items-center gap-2">
            <FileSearch className="w-4 h-4 text-[#3B82F6]" />
            <h3 className="text-sm font-semibold text-[#E5E7EB]">
              Employment Agreement & Document Analyzer (Exact Page / Section Citation)
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-[#9CA3AF] mb-1">Document Category</label>
              <select
                value={defaultDocType || docForm.docType}
                onChange={(e) => setDocForm((d) => ({ ...d, docType: e.target.value as EmploymentDocType }))}
                className="w-full bg-[#17191C] border border-[#343941] rounded px-2 py-1.5 text-[#E5E7EB]"
              >
                {EMPLOYMENT_DOC_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[#9CA3AF] mb-1">Document Title</label>
              <input
                type="text"
                placeholder="e.g., 2026 Employee Handbook"
                value={docForm.documentTitle}
                onChange={(e) => setDocForm((d) => ({ ...d, documentTitle: e.target.value }))}
                className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
              />
            </div>
            <div>
              <label className="block text-[#9CA3AF] mb-1">Exact Page #</label>
              <input
                type="text"
                placeholder="e.g., p. 14 (or [NYV])"
                value={docForm.pageRef}
                onChange={(e) => setDocForm((d) => ({ ...d, pageRef: e.target.value }))}
                className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB] font-mono"
              />
            </div>
            <div>
              <label className="block text-[#9CA3AF] mb-1">Paragraph / Section Ref</label>
              <input
                type="text"
                placeholder="e.g., Sec. 4.2, Para. 3"
                value={docForm.paragraphSectionRef}
                onChange={(e) => setDocForm((d) => ({ ...d, paragraphSectionRef: e.target.value }))}
                className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB] font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <label className="block text-[#9CA3AF] mb-1">Verbatim Clause / Document Excerpt</label>
              <textarea
                rows={2}
                placeholder="Paste verbatim language from Offer letter, Handbook, PIP, Severance agreement, or HR email..."
                value={docForm.excerpt}
                onChange={(e) => setDocForm((d) => ({ ...d, excerpt: e.target.value }))}
                className="w-full bg-[#17191C] border border-[#343941] rounded p-2 text-[#E5E7EB]"
              />
            </div>
            <div className="space-y-2">
              <div>
                <label className="block text-[#9CA3AF] mb-1">Legal Distinction Engine Classification</label>
                <select
                  value={docForm.classification}
                  onChange={(e) =>
                    setDocForm((d) => ({ ...d, classification: e.target.value as LegalDistinctionCategory }))
                  }
                  className="w-full bg-[#17191C] border border-[#343941] rounded px-2 py-1.5 text-[#E5E7EB]"
                >
                  {LEGAL_DISTINCTION_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                placeholder="Open Question for Counsel..."
                value={docForm.counselQuestion}
                onChange={(e) => setDocForm((d) => ({ ...d, counselQuestion: e.target.value }))}
                className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={!docForm.documentTitle.trim() || !docForm.excerpt.trim()}
              onClick={() => {
                onAddDocAnalysis({
                  id: `EDA-${String(db.employmentDocAnalyses.length + 1).padStart(3, '0')}`,
                  caseId: 'EMP-OH-COL-001',
                  docType: defaultDocType || docForm.docType,
                  documentTitle: docForm.documentTitle.trim(),
                  evidenceId: 'EVD-LSE-001',
                  pageRef: docForm.pageRef.trim() || '[NYV — Page #]',
                  paragraphSectionRef: docForm.paragraphSectionRef.trim() || '[NYV — Paragraph/Section]',
                  excerpt: docForm.excerpt.trim(),
                  classification: docForm.classification,
                  legalReference: docForm.legalReference.trim() || 'Pending Licensed Counsel Review',
                  counselQuestion: docForm.counselQuestion.trim() || 'Verify enforceability under Ohio & Federal law.',
                  authorizationReminder: 'Verified personal employee record intake.',
                  tier: docForm.pageRef.trim() ? 'VERIFIED_FACT' : 'POTENTIAL_LEGAL_ISSUE',
                });
                setDocForm((d) => ({ ...d, documentTitle: '', pageRef: '', paragraphSectionRef: '', excerpt: '', counselQuestion: '' }));
              }}
              className="px-3 py-1.5 rounded bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-40 text-white font-medium cursor-pointer"
            >
              Record Cited Document Finding
            </button>
          </div>
        </section>

        <div className="space-y-2.5">
          {(filteredAnalyses.length > 0 ? filteredAnalyses : db.employmentDocAnalyses).map((item) => (
            <div key={item.id} className="bg-[#222427] border border-[#292C30] rounded-md p-4 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 font-mono">
                  <span className="text-[#60A5FA] font-semibold">{item.id}</span>
                  <span className="text-[#E5E7EB]">{item.docType}</span>
                  <span className="text-[#9CA3AF]">· {item.pageRef}</span>
                  <span className="text-[#9CA3AF]">· {item.paragraphSectionRef}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[#17191C] border border-[#343941] text-[#FBBF24]">
                    {item.classification}
                  </span>
                  <TierTag tier={item.tier} compact />
                </div>
              </div>
              <div className="text-sm font-medium text-[#E5E7EB]">{item.documentTitle}</div>
              <p className="text-[#D1D5DB] bg-[#17191C] border border-[#292C30] rounded p-2.5">{item.excerpt}</p>
              <div className="text-[#9CA3AF]">
                <span className="text-[#60A5FA] font-medium">Open Counsel Question:</span> {item.counselQuestion}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Workspace Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[#60A5FA] mb-1">
            <Briefcase className="w-3.5 h-3.5" />
            <span>EMPLOYMENT & HR WORKSPACE · EMP-OH-COL-001 (18 SUB-VIEWS)</span>
          </div>
          <h1 className="text-lg font-semibold text-[#E5E7EB]">
            {SUB_VIEWS.find((v) => v.id === subView)?.label}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('agencies')}
          className="px-3 py-1.5 rounded bg-[#222427] hover:bg-[#292C30] border border-[#343941] text-xs text-[#E5E7EB] cursor-pointer"
        >
          Open EEOC / OSHA / DOL / OCRC Directory
        </button>
      </div>

      {/* 18 Sub-View Navigation Matrix */}
      <div className="bg-[#222427] border border-[#292C30] rounded-md p-2.5 flex flex-wrap gap-1.5 text-xs">
        {SUB_VIEWS.map((view) => (
          <button
            key={view.id}
            type="button"
            onClick={() => setSubView(view.id)}
            className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
              subView === view.id
                ? 'bg-[#3B82F6] text-white font-medium'
                : 'bg-[#17191C] text-[#9CA3AF] hover:text-[#E5E7EB] border border-[#292C30]'
            }`}
          >
            {view.label}
          </button>
        ))}
      </div>

      {/* SUB-VIEW 1: Employer Profiles */}
      {subView === 'employer-profiles' && employer && (
        <section className="bg-[#222427] border border-[#292C30] rounded-md p-5 space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#3B82F6]" />
              <h2 className="text-sm font-semibold text-[#E5E7EB]">Employer Profile ({employer.id})</h2>
              <TierTag tier={employer.tier} compact />
            </div>
            <button
              type="button"
              onClick={() => {
                if (editingEmployer) {
                  onUpdateEmployer(employer.id, {
                    ...empDraft,
                    tier: !empDraft.legalEntityName.includes('[NYV') ? 'VERIFIED_FACT' : 'NYV',
                  });
                  setEditingEmployer(false);
                } else {
                  setEmpDraft(employer);
                  setEditingEmployer(true);
                }
              }}
              className="px-3 py-1.5 rounded bg-[#292C30] hover:bg-[#343941] border border-[#3B4047] text-[#E5E7EB] cursor-pointer"
            >
              {editingEmployer ? 'Save Employer Profile' : 'Edit Employer [NYV] Fields'}
            </button>
          </div>

          <div className="bg-[#17191C] border border-[#D97706]/40 rounded p-3 text-[#FBBF24]">
            {employer.confidentialityNotice}
          </div>

          {editingEmployer ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(
                [
                  ['legalEntityName', 'Legal Employer Entity Name'],
                  ['workplaceAddress', 'Worksite Address'],
                  ['industry', 'Industry'],
                  ['employeeCountBand', 'Headcount Band (4+ OCRC / 15+ Title VII / 50+ FMLA)'],
                  ['hrContactName', 'HR Representative Name'],
                  ['hrContactEmail', 'HR Contact Email'],
                  ['supervisorName', 'Direct Supervisor'],
                  ['employmentStatus', 'Current Employment Status'],
                ] as const
              ).map(([k, label]) => (
                <div key={k}>
                  <label className="block text-[#9CA3AF] mb-1">{label}</label>
                  <input
                    type="text"
                    value={empDraft[k]}
                    onChange={(e) => setEmpDraft((prev) => ({ ...prev, [k]: e.target.value }))}
                    className="w-full bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
                  />
                </div>
              ))}
            </div>
          ) : (
            <dl className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                ['Legal Entity', employer.legalEntityName],
                ['Worksite Address', employer.workplaceAddress],
                ['Headcount Threshold', employer.employeeCountBand],
                ['HR Contact', `${employer.hrContactName} (${employer.hrContactEmail})`],
                ['Supervisor', employer.supervisorName],
                ['Employment Status', employer.employmentStatus],
              ].map(([k, v]) => (
                <div key={k} className="bg-[#17191C] border border-[#292C30] rounded p-3">
                  <dt className="text-[#9CA3AF] mb-1">{k}</dt>
                  <dd className={`font-mono ${v.includes('[NYV') ? 'text-[#FBBF24]' : 'text-[#E5E7EB]'}`}>{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      )}

      {/* SUB-VIEW 2: Employment History */}
      {subView === 'employment-history' && (
        <section className="bg-[#222427] border border-[#292C30] rounded-md p-5 space-y-3 text-xs">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#3B82F6]" />
            <h2 className="text-sm font-semibold text-[#E5E7EB]">Employment Tenure & Role History</h2>
          </div>
          {db.employmentHistory.map((h) => (
            <div key={h.id} className="bg-[#17191C] border border-[#292C30] rounded p-4 space-y-2">
              <div className="flex items-center justify-between font-mono">
                <span className="text-[#60A5FA] font-medium">{h.id} · {h.roleTitle}</span>
                <TierTag tier={h.tier} compact />
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-[#9CA3AF]">
                <div>Start: <span className="text-[#E5E7EB] font-mono">{h.startDate}</span></div>
                <div>End: <span className="text-[#E5E7EB] font-mono">{h.endDate}</span></div>
                <div>FLSA Class: <span className="text-[#E5E7EB]">{h.classification}</span></div>
                <div>Comp Basis: <span className="text-[#E5E7EB]">{h.compensationBasis}</span></div>
              </div>
              <p className="text-[#D1D5DB]">{h.keyMilestones}</p>
            </div>
          ))}
        </section>
      )}

      {/* SUB-VIEWS 3–6, 9–10, 17: Document Analyzer–Backed Sub-Views */}
      {subView === 'employment-agreements' && renderDocAnalyzer()}
      {subView === 'job-descriptions' && renderDocAnalyzer('Job description')}
      {subView === 'employee-handbooks' && renderDocAnalyzer('Employee handbook')}
      {subView === 'workplace-policies' && renderDocAnalyzer('Employee handbook')}
      {subView === 'performance-reviews' && renderDocAnalyzer('Performance reviews')}
      {subView === 'disciplinary-records' && renderDocAnalyzer('Written warnings')}
      {subView === 'termination-resignation' && renderDocAnalyzer('Termination letter')}

      {/* SUB-VIEW 7, 15, 16: Workplace Incident Register (Strict 17-Field Schema + Legal Distinction Engine) */}
      {(subView === 'workplace-incident-register' ||
        subView === 'discrimination-concerns' ||
        subView === 'retaliation-concerns') && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-[#9CA3AF]">
              17-field structured workplace incident engine with Legal Distinction Engine classification
            </div>
            <button
              type="button"
              onClick={() => setShowAddIncident((s) => !s)}
              className="px-3 py-1.5 rounded bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Log 17-Field Workplace Incident
            </button>
          </div>

          {showAddIncident && (
            <section className="bg-[#222427] border border-[#3B82F6]/40 rounded-md p-4 space-y-3 text-xs">
              <h3 className="font-semibold text-[#E5E7EB]">New Structured Workplace Incident Record (17 Fields)</h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <input
                  type="text"
                  placeholder="Employer Entity"
                  value={incForm.employer}
                  onChange={(e) => setIncForm((f) => ({ ...f, employer: e.target.value }))}
                  className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
                />
                <input
                  type="datetime-local"
                  value={incForm.dateTime}
                  onChange={(e) => setIncForm((f) => ({ ...f, dateTime: e.target.value }))}
                  className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB] font-mono"
                />
                <input
                  type="text"
                  placeholder="Location (Room / Slack / Email)"
                  value={incForm.location}
                  onChange={(e) => setIncForm((f) => ({ ...f, location: e.target.value }))}
                  className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
                />
                <select
                  value={incForm.incidentCategory}
                  onChange={(e) =>
                    setIncForm((f) => ({
                      ...f,
                      incidentCategory: e.target.value as WorkplaceIncidentRecord['incidentCategory'],
                    }))
                  }
                  className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
                >
                  <option value="HR">Category: HR</option>
                  <option value="safety">Category: safety</option>
                  <option value="compensation">Category: compensation</option>
                  <option value="conduct">Category: conduct</option>
                  <option value="other">Category: other</option>
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="Participants"
                  value={incForm.participants}
                  onChange={(e) => setIncForm((f) => ({ ...f, participants: e.target.value }))}
                  className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
                />
                <input
                  type="text"
                  placeholder="Company Policy Ref (Page/Section)"
                  value={incForm.companyPolicy}
                  onChange={(e) => setIncForm((f) => ({ ...f, companyPolicy: e.target.value }))}
                  className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
                />
                <select
                  value={incForm.distinctionClassification}
                  onChange={(e) =>
                    setIncForm((f) => ({
                      ...f,
                      distinctionClassification: e.target.value as LegalDistinctionCategory,
                    }))
                  }
                  className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#FBBF24]"
                >
                  {LEGAL_DISTINCTION_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      Distinction: {opt}
                    </option>
                  ))}
                </select>
              </div>

              <textarea
                rows={2}
                placeholder="Factual description (who, what, when, exact quotes if documented)..."
                value={incForm.description}
                onChange={(e) => setIncForm((f) => ({ ...f, description: e.target.value }))}
                className="w-full bg-[#17191C] border border-[#343941] rounded p-2.5 text-[#E5E7EB]"
              />

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <input
                  type="text"
                  placeholder="Witnesses"
                  value={incForm.witnesses}
                  onChange={(e) => setIncForm((f) => ({ ...f, witnesses: e.target.value }))}
                  className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
                />
                <input
                  type="text"
                  placeholder="Evidence IDs"
                  value={incForm.evidence}
                  onChange={(e) => setIncForm((f) => ({ ...f, evidence: e.target.value }))}
                  className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB] font-mono"
                />
                <input
                  type="text"
                  placeholder="Reported to HR? (Yes/Date or No)"
                  value={incForm.reportedToHr}
                  onChange={(e) => setIncForm((f) => ({ ...f, reportedToHr: e.target.value }))}
                  className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
                />
                <input
                  type="text"
                  placeholder="Employer Response"
                  value={incForm.employerResponse}
                  onChange={(e) => setIncForm((f) => ({ ...f, employerResponse: e.target.value }))}
                  className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="Personal Impact"
                  value={incForm.personalImpact}
                  onChange={(e) => setIncForm((f) => ({ ...f, personalImpact: e.target.value }))}
                  className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
                />
                <input
                  type="text"
                  placeholder="Financial Impact ($0.00 unless receipted)"
                  value={incForm.financialImpact}
                  onChange={(e) => setIncForm((f) => ({ ...f, financialImpact: e.target.value }))}
                  className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB] font-mono"
                />
                <input
                  type="text"
                  placeholder="Legal Reference (Statute / Flagged)"
                  value={incForm.legalReference}
                  onChange={(e) => setIncForm((f) => ({ ...f, legalReference: e.target.value }))}
                  className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddIncident(false)}
                  className="px-3 py-1.5 rounded bg-[#292C30] text-[#9CA3AF] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!incForm.description.trim()}
                  onClick={() => {
                    onAddWorkplaceIncident({
                      incidentId: `WINC-${String(db.workplaceIncidents.length + 1).padStart(3, '0')}`,
                      caseId: 'EMP-OH-COL-001',
                      employer: incForm.employer || '[NYV]',
                      dateTime: incForm.dateTime || '[NYV]',
                      location: incForm.location || '[NYV]',
                      participants: incForm.participants || '[NYV]',
                      incidentCategory: incForm.incidentCategory,
                      description: incForm.description.trim(),
                      companyPolicy: incForm.companyPolicy || '[NYV]',
                      legalReference: incForm.legalReference,
                      witnesses: incForm.witnesses,
                      evidence: incForm.evidence,
                      reportedToHr: incForm.reportedToHr,
                      employerResponse: incForm.employerResponse,
                      personalImpact: incForm.personalImpact || '[NYV]',
                      financialImpact: incForm.financialImpact,
                      resolutionStatus: incForm.resolutionStatus,
                      distinctionClassification: incForm.distinctionClassification,
                      tier: incForm.dateTime ? 'TENANT_ALLEGATION' : 'NYV',
                    });
                    setShowAddIncident(false);
                    setIncForm((f) => ({ ...f, description: '' }));
                  }}
                  className="px-3 py-1.5 rounded bg-[#059669] hover:bg-[#047857] disabled:opacity-40 text-white font-medium cursor-pointer"
                >
                  Save 17-Field Incident
                </button>
              </div>
            </section>
          )}

          {db.workplaceIncidents.map((wi) => (
            <div key={wi.incidentId} className="bg-[#222427] border border-[#292C30] rounded-md p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 font-mono">
                  <EntityLinkButton type="workplace_incident" id={wi.incidentId} onSelect={onSelectEntity} />
                  <span className="text-[#60A5FA] uppercase">{wi.incidentCategory}</span>
                  <span className="text-[#9CA3AF]">· {wi.dateTime}</span>
                  <span className="text-[#9CA3AF]">· {wi.location}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[#17191C] border border-[#343941] text-[#FBBF24]">
                    {wi.distinctionClassification}
                  </span>
                  <TierTag tier={wi.tier} compact />
                </div>
              </div>
              <p className="text-sm text-[#E5E7EB]">{wi.description}</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 bg-[#17191C] border border-[#292C30] rounded p-3 text-[11px]">
                <div><span className="text-[#9CA3AF]">Employer:</span> {wi.employer}</div>
                <div><span className="text-[#9CA3AF]">Participants:</span> {wi.participants}</div>
                <div><span className="text-[#9CA3AF]">Policy:</span> {wi.companyPolicy}</div>
                <div><span className="text-[#9CA3AF]">Legal Ref:</span> {wi.legalReference}</div>
                <div><span className="text-[#9CA3AF]">Witnesses:</span> {wi.witnesses}</div>
                <div><span className="text-[#9CA3AF]">Evidence:</span> {wi.evidence}</div>
                <div><span className="text-[#9CA3AF]">Reported to HR:</span> {wi.reportedToHr}</div>
                <div><span className="text-[#9CA3AF]">Employer Response:</span> {wi.employerResponse}</div>
                <div><span className="text-[#9CA3AF]">Personal Impact:</span> {wi.personalImpact}</div>
                <div><span className="text-[#9CA3AF]">Financial Impact:</span> {wi.financialImpact}</div>
                <div className="col-span-2"><span className="text-[#9CA3AF]">Resolution:</span> {wi.resolutionStatus}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SUB-VIEW 8: HR Communication Center (Approval-Gated Outbound) */}
      {subView === 'hr-communication-center' && (
        <section className="bg-[#222427] border border-[#292C30] rounded-md p-5 space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#3B82F6]" />
              <h2 className="text-sm font-semibold text-[#E5E7EB]">
                HR Communication Draft & Approval Gate (Requires Human Sign-Off)
              </h2>
            </div>
            <span className="font-mono text-[#FBBF24]">Approval Required Before Dispatch</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="HR Recipient Name / Email"
              value={hrDraft.recipient}
              onChange={(e) => setHrDraft((d) => ({ ...d, recipient: e.target.value }))}
              className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
            />
            <input
              type="text"
              placeholder="Subject Line"
              value={hrDraft.subject}
              onChange={(e) => setHrDraft((d) => ({ ...d, subject: e.target.value }))}
              className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
            />
          </div>
          <textarea
            rows={4}
            placeholder="Factual, objective HR inquiry or complaint draft..."
            value={hrDraft.body}
            onChange={(e) => setHrDraft((d) => ({ ...d, body: e.target.value }))}
            className="w-full bg-[#17191C] border border-[#343941] rounded p-3 text-[#E5E7EB]"
          />
          <div className="flex justify-end">
            <button
              type="button"
              disabled={!hrDraft.subject.trim() || !hrDraft.body.trim()}
              onClick={() => {
                onQueueHrCommunication(hrDraft.subject.trim(), hrDraft.recipient.trim() || 'HR Representative', hrDraft.body.trim());
                setHrDraft({ recipient: '', subject: '', body: '' });
              }}
              className="px-3 py-1.5 rounded bg-[#D97706] hover:bg-[#B45309] disabled:opacity-40 text-white font-medium cursor-pointer"
            >
              Queue Outbound HR Communication for Approval Gate
            </button>
          </div>
        </section>
      )}

      {/* SUB-VIEWS 11 & 12: Compensation & Overtime */}
      {(subView === 'compensation-payroll' || subView === 'working-hours-overtime') && (
        <div className="space-y-4">
          <section className="bg-[#222427] border border-[#292C30] rounded-md p-4 space-y-3 text-xs">
            <div className="flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-[#34D399]" />
              <h2 className="text-sm font-semibold text-[#E5E7EB]">
                Compensation, Hours & Overtime Ledger (Baseline $0.00 Until Pay Stubs Uploaded)
              </h2>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-6 gap-2.5">
              <input
                type="text"
                placeholder="Pay Period"
                value={payForm.payPeriod}
                onChange={(e) => setPayForm((p) => ({ ...p, payPeriod: e.target.value }))}
                className="bg-[#17191C] border border-[#343941] rounded px-2 py-1.5 text-[#E5E7EB]"
              />
              <input
                type="text"
                placeholder="Scheduled Hrs"
                value={payForm.scheduledHours}
                onChange={(e) => setPayForm((p) => ({ ...p, scheduledHours: e.target.value }))}
                className="bg-[#17191C] border border-[#343941] rounded px-2 py-1.5 text-[#E5E7EB] font-mono"
              />
              <input
                type="text"
                placeholder="Actual Hrs"
                value={payForm.actualHoursWorked}
                onChange={(e) => setPayForm((p) => ({ ...p, actualHoursWorked: e.target.value }))}
                className="bg-[#17191C] border border-[#343941] rounded px-2 py-1.5 text-[#E5E7EB] font-mono"
              />
              <input
                type="text"
                placeholder="OT Hrs (>40)"
                value={payForm.overtimeHours}
                onChange={(e) => setPayForm((p) => ({ ...p, overtimeHours: e.target.value }))}
                className="bg-[#17191C] border border-[#343941] rounded px-2 py-1.5 text-[#E5E7EB] font-mono"
              />
              <input
                type="number"
                placeholder="Expected ($)"
                value={payForm.expectedGross}
                onChange={(e) => setPayForm((p) => ({ ...p, expectedGross: e.target.value }))}
                className="bg-[#17191C] border border-[#343941] rounded px-2 py-1.5 text-[#E5E7EB] font-mono"
              />
              <input
                type="number"
                placeholder="Paid ($)"
                value={payForm.paidGross}
                onChange={(e) => setPayForm((p) => ({ ...p, paidGross: e.target.value }))}
                className="bg-[#17191C] border border-[#343941] rounded px-2 py-1.5 text-[#E5E7EB] font-mono"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                disabled={!payForm.payPeriod.trim()}
                onClick={() => {
                  const exp = Number(payForm.expectedGross) || 0;
                  const paid = Number(payForm.paidGross) || 0;
                  onAddCompensationRecord({
                    id: `PAY-${String(db.compensationRecords.length + 1).padStart(3, '0')}`,
                    caseId: 'EMP-OH-COL-001',
                    payPeriod: payForm.payPeriod.trim(),
                    scheduledHours: payForm.scheduledHours || '[NYV]',
                    actualHoursWorked: payForm.actualHoursWorked || '[NYV]',
                    overtimeHours: payForm.overtimeHours || '0',
                    expectedGross: exp,
                    paidGross: paid,
                    discrepancyAmount: Math.max(0, Number((exp - paid).toFixed(2))),
                    evidenceId: '[NYV — Link Pay Stub]',
                    notes: payForm.notes || 'Pending pay-stub SHA-256 verification',
                    tier: 'TENANT_ALLEGATION',
                  });
                  setPayForm({ payPeriod: '', scheduledHours: '', actualHoursWorked: '', overtimeHours: '', expectedGross: '', paidGross: '', notes: '' });
                }}
                className="px-3 py-1.5 rounded bg-[#059669] hover:bg-[#047857] disabled:opacity-40 text-white font-medium cursor-pointer"
              >
                Add Payroll Period
              </button>
            </div>
          </section>

          <section className="bg-[#222427] border border-[#292C30] rounded-md overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#292C30] bg-[#1B1D20] text-[#9CA3AF]">
                  <th className="py-2.5 px-4 font-medium">ID</th>
                  <th className="py-2.5 px-4 font-medium">Pay Period</th>
                  <th className="py-2.5 px-4 font-medium">Hours (Sched / Actual / OT)</th>
                  <th className="py-2.5 px-4 font-medium text-right">Discrepancy</th>
                  <th className="py-2.5 px-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#292C30]">
                {db.compensationRecords.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 px-4 font-mono text-[#60A5FA]">{r.id}</td>
                    <td className="py-2.5 px-4 text-[#E5E7EB]">{r.payPeriod}</td>
                    <td className="py-2.5 px-4 font-mono text-[#9CA3AF]">
                      {r.scheduledHours} / {r.actualHoursWorked} / {r.overtimeHours}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-[#34D399]">
                      ${r.discrepancyAmount.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-4"><TierTag tier={r.tier} compact /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}

      {/* SUB-VIEW 13: Workplace Safety */}
      {subView === 'workplace-safety' && (
        <section className="bg-[#222427] border border-[#292C30] rounded-md p-5 space-y-4 text-xs">
          <div className="flex items-center gap-2">
            <HardHat className="w-4 h-4 text-[#22D3EE]" />
            <h2 className="text-sm font-semibold text-[#E5E7EB]">
              Workplace Safety Observation Log (Gated by OSHA / Specialist Verification)
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
            <input
              type="text"
              placeholder="Observed Hazard Title"
              value={safetyForm.hazardTitle}
              onChange={(e) => setSafetyForm((s) => ({ ...s, hazardTitle: e.target.value }))}
              className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
            />
            <input
              type="date"
              value={safetyForm.dateObserved}
              onChange={(e) => setSafetyForm((s) => ({ ...s, dateObserved: e.target.value }))}
              className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB] font-mono"
            />
            <input
              type="text"
              placeholder="Worksite Location"
              value={safetyForm.location}
              onChange={(e) => setSafetyForm((s) => ({ ...s, location: e.target.value }))}
              className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
            />
            <button
              type="button"
              disabled={!safetyForm.hazardTitle.trim()}
              onClick={() => {
                onAddSafetyRecord({
                  id: `SAFE-${String(db.workplaceSafetyRecords.length + 1).padStart(3, '0')}`,
                  caseId: 'EMP-OH-COL-001',
                  hazardTitle: safetyForm.hazardTitle.trim(),
                  dateObserved: safetyForm.dateObserved || '[NYV]',
                  location: safetyForm.location || '[NYV]',
                  oshaReference: safetyForm.oshaReference,
                  reportedToManagement: safetyForm.reportedToManagement || 'Pending Report',
                  remediationStatus: 'Open — Requires Specialist Audit',
                  requiresSpecialistAudit: '[REQUIRES PROF. VERIFICATION] Industrial Hygienist / OSHA Consultation',
                  tier: 'REQUIRES_PROF_VERIFICATION',
                });
                setSafetyForm((s) => ({ ...s, hazardTitle: '', location: '' }));
              }}
              className="px-3 py-1.5 rounded bg-[#059669] hover:bg-[#047857] disabled:opacity-40 text-white font-medium cursor-pointer"
            >
              Log Safety Observation
            </button>
          </div>
          {db.workplaceSafetyRecords.map((s) => (
            <div key={s.id} className="bg-[#17191C] border border-[#292C30] rounded p-3 space-y-1">
              <div className="flex items-center justify-between font-mono">
                <span className="text-[#22D3EE] font-medium">{s.id} · {s.hazardTitle}</span>
                <TierTag tier={s.tier} compact />
              </div>
              <div className="text-[#9CA3AF]">
                Location: {s.location} · Date: {s.dateObserved} · Ref: {s.oshaReference}
              </div>
              <div className="text-[#FBBF24]">{s.requiresSpecialistAudit}</div>
            </div>
          ))}
        </section>
      )}

      {/* SUB-VIEW 14: Accommodation Requests */}
      {subView === 'accommodation-requests' && (
        <section className="bg-[#222427] border border-[#292C30] rounded-md p-5 space-y-4 text-xs">
          <div className="flex items-center gap-2">
            <HeartHandshake className="w-4 h-4 text-[#3B82F6]" />
            <h2 className="text-sm font-semibold text-[#E5E7EB]">
              ADA / O.R.C. § 4112.02 Interactive Process & Accommodation Requests
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            <input
              type="date"
              value={accForm.requestDate}
              onChange={(e) => setAccForm((a) => ({ ...a, requestDate: e.target.value }))}
              className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB] font-mono"
            />
            <input
              type="text"
              placeholder="Functional Limitation (Per Clinician Note)"
              value={accForm.limitationDomain}
              onChange={(e) => setAccForm((a) => ({ ...a, limitationDomain: e.target.value }))}
              className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
            />
            <input
              type="text"
              placeholder="Requested Reasonable Accommodation"
              value={accForm.requestedAccommodation}
              onChange={(e) => setAccForm((a) => ({ ...a, requestedAccommodation: e.target.value }))}
              className="bg-[#17191C] border border-[#343941] rounded px-2.5 py-1.5 text-[#E5E7EB]"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              disabled={!accForm.requestedAccommodation.trim()}
              onClick={() => {
                onAddAccommodation({
                  id: `ACC-${String(db.accommodationRequests.length + 1).padStart(3, '0')}`,
                  caseId: 'EMP-OH-COL-001',
                  requestDate: accForm.requestDate || '[NYV]',
                  limitationDomain: accForm.limitationDomain || '[NYV]',
                  requestedAccommodation: accForm.requestedAccommodation.trim(),
                  medicalSupportStatus: accForm.medicalSupportStatus,
                  interactiveProcessNotes: accForm.interactiveProcessNotes || 'Pending HR interactive meeting',
                  employerDecision: 'Pending Employer Response',
                  legalRef: 'ADA (42 U.S.C. § 12112) · O.R.C. § 4112.02',
                  tier: 'REQUIRES_PROF_VERIFICATION',
                });
                setAccForm((a) => ({ ...a, limitationDomain: '', requestedAccommodation: '' }));
              }}
              className="px-3 py-1.5 rounded bg-[#059669] hover:bg-[#047857] disabled:opacity-40 text-white font-medium cursor-pointer"
            >
              Log Accommodation Request
            </button>
          </div>
          {db.accommodationRequests.map((acc) => (
            <div key={acc.id} className="bg-[#17191C] border border-[#292C30] rounded p-3 space-y-1">
              <div className="flex items-center justify-between font-mono">
                <span className="text-[#60A5FA] font-medium">{acc.id} · {acc.requestDate}</span>
                <TierTag tier={acc.tier} compact />
              </div>
              <div className="text-[#E5E7EB]">Requested: {acc.requestedAccommodation}</div>
              <div className="text-[#9CA3AF]">Medical Support: {acc.medicalSupportStatus} · Status: {acc.employerDecision}</div>
            </div>
          ))}
        </section>
      )}

      {/* SUB-VIEW 18: Employment Case Builder */}
      {subView === 'employment-case-builder' && (
        <section className="bg-[#222427] border border-[#292C30] rounded-md p-5 space-y-4 text-xs">
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-[#3B82F6]" />
            <h2 className="text-sm font-semibold text-[#E5E7EB]">
              Employment Case & Attorney Consultation Packet Summary (EMP-028 / EMP-029 / EMP-030)
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="bg-[#17191C] border border-[#292C30] rounded p-3">
              <div className="text-[#9CA3AF]">Workplace Incidents</div>
              <div className="text-xl font-mono font-bold text-[#E5E7EB]">{db.workplaceIncidents.length}</div>
            </div>
            <div className="bg-[#17191C] border border-[#292C30] rounded p-3">
              <div className="text-[#9CA3AF]">Cited Agreement / Policy Analyses</div>
              <div className="text-xl font-mono font-bold text-[#E5E7EB]">{db.employmentDocAnalyses.length}</div>
            </div>
            <div className="bg-[#17191C] border border-[#292C30] rounded p-3">
              <div className="text-[#9CA3AF]">Employment Templates Ready</div>
              <div className="text-xl font-mono font-bold text-[#60A5FA]">30 (EMP-001..EMP-030)</div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('document-center')}
              className="px-3 py-1.5 rounded bg-[#3B82F6] hover:bg-[#2563EB] text-white font-medium cursor-pointer flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5" />
              Compile EMP-001 to EMP-030 Templates
            </button>
            <button
              type="button"
              onClick={() => onNavigate('agencies')}
              className="px-3 py-1.5 rounded bg-[#292C30] hover:bg-[#343941] border border-[#3B4047] text-[#E5E7EB] cursor-pointer flex items-center gap-1.5"
            >
              <ClipboardList className="w-3.5 h-3.5" />
              Compare Resolution Pathways & Agency Rules
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
