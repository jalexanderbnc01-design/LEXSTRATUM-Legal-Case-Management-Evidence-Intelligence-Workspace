import React, { useEffect, useState } from 'react';
import {
  Activity,
  BookOpen,
  Briefcase,
  Building2,
  Clock,
  FileCheck2,
  FileText,
  FolderLock,
  HeartPulse,
  Landmark,
  Layers,
  LayoutDashboard,
  Lock,
  MessageSquare,
  PanelRightClose,
  PanelRightOpen,
  Scale,
  Settings as SettingsIcon,
  ShieldCheck,
  ShoppingBag,
  Users,
  X,
} from 'lucide-react';
import type {
  AccommodationRequestRecord,
  AiAnalysisRecord,
  ApprovalRequest,
  AuditLogEntry,
  CaseParty,
  CaseTemplateCategory,
  CommunicationRecord,
  CompensationPayrollRecord,
  CorrectiveAction,
  DeadlineRecord,
  Deficiency,
  DocumentTemplate,
  EmployerProfile,
  EmploymentDocumentAnalysis,
  EntityRefType,
  EvidenceFile,
  EvidentiaryTier,
  FinancialDamage,
  FloorPlanState,
  IncidentEvent,
  InspectionReport,
  LeaseAgreement,
  LexStratumDatabase,
  LocalAiRelayConfig,
  MaintenanceRequest,
  NavModuleId,
  PersonalImpact,
  PropertyRecord,
  RoomRecord,
  SlateConnectorConfig,
  WitnessStatement,
  WorkplaceIncidentRecord,
  WorkplaceSafetyRecord,
} from './types/lexstratum';
import {
  CASE_TEMPLATE_CATALOG,
  loadDatabase,
  resetDatabaseToSeed,
  saveDatabase,
} from './store/caseDatabase';
import { computeReadinessIndex } from './utils/readinessIndex';
import { compileDocumentTemplate } from './utils/documentCompiler';
import { EntityDrawer } from './components/EntityDrawer';
import { ApprovalGateModal } from './components/ApprovalGateModal';
import { RightIntelligencePanel } from './components/RightIntelligencePanel';
import { DashboardModule } from './modules/DashboardModule';
import { CaseManagerModule } from './modules/CaseManagerModule';
import { EvidenceCenterModule } from './modules/EvidenceCenterModule';
import { DocumentCenterModule } from './modules/DocumentCenterModule';
import { LegalLibraryModule } from './modules/LegalLibraryModule';
import { IncidentTimelineModule } from './modules/IncidentTimelineModule';
import { PropertyAssessmentModule } from './modules/PropertyAssessmentModule';
import { ComplianceModule } from './modules/ComplianceModule';
import { CommunicationCenterModule } from './modules/CommunicationCenterModule';
import { FinancialAssessmentModule } from './modules/FinancialAssessmentModule';
import { ActionCenterModule } from './modules/ActionCenterModule';
import { CaseBuilderModule } from './modules/CaseBuilderModule';
import { EmploymentWorkspaceModule } from './modules/EmploymentWorkspaceModule';
import { HousingWorkspaceModule } from './modules/HousingWorkspaceModule';
import { AgenciesAndSimulatorModule } from './modules/AgenciesAndSimulatorModule';
import { PracticeAreaWorkspaceModule } from './modules/PracticeAreaWorkspaceModule';
import { DeadlinesModule } from './modules/DeadlinesModule';
import { SettingsModule } from './modules/SettingsModule';

const NAV_GROUPS: Array<{
  title: string;
  items: Array<{ id: NavModuleId; label: string; icon: React.ComponentType<{ className?: string }> }>;
}> = [
  {
    title: 'Workspaces',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'all-cases', label: 'All Cases', icon: Briefcase },
    ],
  },
  {
    title: 'Practice Areas',
    items: [
      { id: 'housing', label: 'Housing', icon: Building2 },
      { id: 'employment', label: 'Employment', icon: Users },
      { id: 'human-resources', label: 'Human Resources', icon: FileCheck2 },
      { id: 'labor', label: 'Labor', icon: Clock },
      { id: 'contracts', label: 'Contracts', icon: Scale },
      { id: 'consumer', label: 'Consumer', icon: ShoppingBag },
      { id: 'personal-injury', label: 'Personal Injury', icon: HeartPulse },
      { id: 'business', label: 'Business', icon: Landmark },
      { id: 'practice-areas', label: 'All 13 Practice Areas', icon: Layers },
    ],
  },
  {
    title: 'Global Tools',
    items: [
      { id: 'evidence-center', label: 'Evidence', icon: FolderLock },
      { id: 'document-center', label: 'Documents (52)', icon: FileText },
      { id: 'legal-library', label: 'Legal Library', icon: BookOpen },
      { id: 'communication-center', label: 'Communications', icon: MessageSquare },
      { id: 'agencies', label: 'Agencies & Simulator', icon: Landmark },
      { id: 'deadlines', label: 'Deadlines', icon: Clock },
      { id: 'settings', label: 'Settings', icon: SettingsIcon },
    ],
  },
];

const AFFECTED_TEMPLATES_ON_DEFICIENCY_EDIT = new Set([
  'MDR-OH-COL-001',
  'APCA-OH-COL-001',
  'FWN-OH-COL-001',
  'CAP-OH-COL-001',
  'AMCS-OH-COL-001',
  'PER-OH-COL-001',
  'AECD-OH-COL-001',
]);

const AFFECTED_EMPLOYMENT_TEMPLATES_ON_INCIDENT_EDIT = new Set([
  'EMP-007',
  'EMP-008',
  'EMP-011',
  'EMP-019',
  'EMP-020',
  'EMP-021',
  'EMP-022',
  'EMP-028',
  'EMP-029',
  'EMP-030',
]);

export default function App() {
  const [db, setDb] = useState<LexStratumDatabase | null>(null);
  const [activeModule, setActiveModule] = useState<NavModuleId>('dashboard');
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [selectedEntity, setSelectedEntity] = useState<{ type: EntityRefType; id: string } | null>(null);
  const [approvalModalOpen, setApprovalModalOpen] = useState(false);
  const [noticeBanner, setNoticeBanner] = useState<{ tone: 'info' | 'warn' | 'success'; text: string } | null>(
    null
  );

  useEffect(() => {
    loadDatabase().then(setDb);
  }, []);

  const commitDb = (updater: (prev: LexStratumDatabase) => LexStratumDatabase) => {
    setDb((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      saveDatabase(next);
      return next;
    });
  };

  const makeAudit = (
    caseId: string,
    governanceTier: AuditLogEntry['governanceTier'],
    action: string,
    targetEntityId: string,
    details: string
  ): AuditLogEntry => ({
    id: `AUD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    caseId,
    timestamp: new Date().toISOString(),
    actor: 'Jaime A. Hernandez (Custodian)',
    governanceTier,
    action,
    targetEntityId,
    details,
  });

  if (!db) {
    return (
      <div className="min-h-screen bg-[#17191C] text-[#E5E7EB] flex items-center justify-center text-xs font-mono">
        Initializing LEXSTRATUM by XELIME (Slate Evidentiary Vault)...
      </div>
    );
  }

  const readiness = computeReadinessIndex(db);
  const pendingApprovals = db.approvalRequests.filter((r) => r.status === 'Pending');
  const hashedEvidenceCount = db.evidenceFiles.filter((e) => !e.sha256Hash.includes('[NYV')).length;

  // --- MUTATION HANDLERS ---

  const handleToggleChecklistItem = (itemId: string) => {
    commitDb((prev) => ({
      ...prev,
      baselineChecklistItems: prev.baselineChecklistItems.map((i) =>
        i.id === itemId ? { ...i, completed: !i.completed } : i
      ),
    }));
  };

  const handleUpdateProperty = (patch: Partial<PropertyRecord>) => {
    commitDb((prev) => ({
      ...prev,
      properties: prev.properties.map((p) =>
        p.caseId === prev.activeCaseId ? { ...p, ...patch } : p
      ),
      auditLogs: [
        makeAudit(
          prev.activeCaseId,
          'Automatic',
          'PROPERTY_METADATA_UPDATED',
          prev.properties[0]?.id || 'PROP-COL-001',
          'Updated subject premises intake metadata.'
        ),
        ...prev.auditLogs,
      ],
    }));
    setNoticeBanner({ tone: 'success', text: 'Subject property record updated and saved to vault.' });
  };

  const handleUpdateParty = (partyId: string, patch: Partial<CaseParty>) => {
    commitDb((prev) => ({
      ...prev,
      parties: prev.parties.map((p) => (p.id === partyId ? { ...p, ...patch } : p)),
      auditLogs: [
        makeAudit(prev.activeCaseId, 'Automatic', 'PARTY_UPDATED', partyId, 'Updated case party record.'),
        ...prev.auditLogs,
      ],
    }));
  };

  const handleUploadIntoSlot = (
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
  ) => {
    const today = new Date().toISOString().slice(0, 10);
    commitDb((prev) => ({
      ...prev,
      evidenceFiles: prev.evidenceFiles.map((e) =>
        e.id === slotId
          ? {
              ...e,
              ...payload,
              dateCollected: today,
              tier: 'VERIFIED_FACT',
            }
          : e
      ),
      leases:
        slotId === 'EVD-LSE-001'
          ? prev.leases.map((l) =>
              l.caseId === prev.activeCaseId ? { ...l, uploadStatus: 'Uploaded & Verified', tier: 'VERIFIED_FACT' } : l
            )
          : prev.leases,
      auditLogs: [
        makeAudit(
          prev.activeCaseId,
          'Automatic',
          'EVIDENCE_UPLOADED_AND_HASHED',
          slotId,
          `Ingested ${payload.originalFilename} (SHA-256: ${payload.sha256Hash.slice(0, 16)}...)`
        ),
        ...prev.auditLogs,
      ],
    }));
    setNoticeBanner({
      tone: 'success',
      text: `${slotId} ingested and verified with SHA-256 checksum (${payload.sha256Hash.slice(0, 12)}...).`,
    });
  };

  const handleCreateEvidenceSlot = (ev: EvidenceFile) => {
    commitDb((prev) => ({
      ...prev,
      evidenceFiles: [...prev.evidenceFiles, ev],
      auditLogs: [
        makeAudit(prev.activeCaseId, 'Automatic', 'EVIDENCE_SLOT_CREATED', ev.id, `Created ${ev.copyType} slot: ${ev.title}`),
        ...prev.auditLogs,
      ],
    }));
  };

  const handleAttemptDeleteEvidence = (evidenceId: string) => {
    const target = db.evidenceFiles.find((e) => e.id === evidenceId);
    if (!target) return;

    if (target.isOriginalLocked || target.copyType === '[ORIG]') {
      commitDb((prev) => ({
        ...prev,
        auditLogs: [
          makeAudit(
            prev.activeCaseId,
            'Restricted Blocked',
            'DELETE_ORIG_EVIDENCE_BLOCKED',
            evidenceId,
            'Slate Regimen Restricted Rule: Original [ORIG] evidence records cannot be permanently deleted.'
          ),
          ...prev.auditLogs,
        ],
      }));
      setNoticeBanner({
        tone: 'warn',
        text: `Restricted Action Blocked: Original [ORIG] evidence (${evidenceId}) cannot be deleted under Slate Regimen.`,
      });
      return;
    }

    commitDb((prev) => ({
      ...prev,
      evidenceFiles: prev.evidenceFiles.filter((e) => e.id !== evidenceId),
      auditLogs: [
        makeAudit(prev.activeCaseId, 'Automatic', 'DERIV_SLOT_REMOVED', evidenceId, 'Removed [DERIV] working copy slot.'),
        ...prev.auditLogs,
      ],
    }));
  };

  const handleQuickUpdateDeficiency = (
    defId: string,
    patch: { dateFirstNoticed?: string; resolutionStatus?: Deficiency['resolutionStatus']; fieldNotes?: string }
  ) => {
    commitDb((prev) => ({
      ...prev,
      deficiencies: prev.deficiencies.map((d) => (d.id === defId ? { ...d, ...patch } : d)),
      documentTemplates: prev.documentTemplates.map((t) =>
        AFFECTED_TEMPLATES_ON_DEFICIENCY_EDIT.has(t.code) ? { ...t, needsRevision: true } : t
      ),
      generatedDocuments: prev.generatedDocuments.map((g) => ({ ...g, needsRevision: true })),
      auditLogs: [
        makeAudit(
          prev.activeCaseId,
          'Automatic',
          'DEFICIENCY_UPDATED_DOCS_FLAGGED',
          defId,
          'Updated deficiency observation; auto-flagged affected controlled documents as Needs Revision.'
        ),
        ...prev.auditLogs,
      ],
    }));
    setNoticeBanner({
      tone: 'info',
      text: `${defId} updated. Affected templates (MDR, APCA, FWN, CAP, AMCS) flagged as Needs Revision.`,
    });
  };

  const handleRequestMutation = (params: {
    actionType: ApprovalRequest['actionType'];
    targetEntityType: EntityRefType;
    targetEntityId: string;
    proposedField: string;
    previousValue: string;
    proposedValue: string;
    rationale: string;
    source?: ApprovalRequest['source'];
  }) => {
    const req: ApprovalRequest = {
      id: `APR-${Date.now()}`,
      caseId: db.activeCaseId,
      actionType: params.actionType,
      source: params.source || 'Manual User Edit',
      targetEntityType: params.targetEntityType,
      targetEntityId: params.targetEntityId,
      proposedField: params.proposedField,
      previousValue: params.previousValue,
      proposedValue: params.proposedValue,
      rationale: params.rationale,
      status: 'Pending',
      requestedAt: new Date().toISOString(),
    };
    commitDb((prev) => ({
      ...prev,
      approvalRequests: [req, ...prev.approvalRequests],
      auditLogs: [
        makeAudit(
          prev.activeCaseId,
          params.actionType === 'MANUAL_LEGAL_FILING' ? 'Manual Review Required' : 'Approval Required',
          'APPROVAL_GATE_QUEUED',
          params.targetEntityId,
          `Queued ${params.actionType} (${params.proposedField}) for human review.`
        ),
        ...prev.auditLogs,
      ],
    }));
    setApprovalModalOpen(true);
  };

  const handleApproveRequest = (requestId: string) => {
    commitDb((prev) => {
      const req = prev.approvalRequests.find((r) => r.id === requestId);
      if (!req) return prev;

      let nextDeficiencies = prev.deficiencies;
      let nextEvidence = prev.evidenceFiles;
      let nextTemplates = prev.documentTemplates;
      let nextComms = prev.communications;

      if (req.targetEntityType === 'deficiency') {
        nextDeficiencies = prev.deficiencies.map((d) =>
          d.id === req.targetEntityId
            ? {
                ...d,
                ...(req.proposedField === 'description' ? { description: req.proposedValue } : {}),
                ...(req.proposedField === 'tier' ? { tier: req.proposedValue as EvidentiaryTier } : {}),
                ...(req.proposedField === 'resolutionStatus'
                  ? { resolutionStatus: req.proposedValue as Deficiency['resolutionStatus'] }
                  : {}),
              }
            : d
        );
        nextTemplates = prev.documentTemplates.map((t) =>
          AFFECTED_TEMPLATES_ON_DEFICIENCY_EDIT.has(t.code) ? { ...t, needsRevision: true } : t
        );
      } else if (req.targetEntityType === 'evidence') {
        nextEvidence = prev.evidenceFiles.map((e) =>
          e.id === req.targetEntityId
            ? {
                ...e,
                ...(req.proposedField === 'title' ? { title: req.proposedValue } : {}),
                ...(req.proposedField === 'captureTimestamp' ? { captureTimestamp: req.proposedValue } : {}),
                ...(req.proposedField === 'confidentiality'
                  ? { confidentiality: req.proposedValue as EvidenceFile['confidentiality'] }
                  : {}),
              }
            : e
        );
      } else if (req.targetEntityType === 'template' || req.actionType === 'APPROVE_DOCUMENT') {
        nextTemplates = prev.documentTemplates.map((t) =>
          t.id === req.targetEntityId || t.code === req.targetEntityId
            ? {
                ...t,
                reviewStatus: (req.proposedValue as DocumentTemplate['reviewStatus']) || 'Final',
                needsRevision: false,
                completionPct: Math.max(t.completionPct, 85),
              }
            : t
        );
      } else if (req.actionType === 'SEND_COMMUNICATION') {
        nextComms = [
          ...prev.communications,
          {
            id: `COMM-${String(prev.communications.length + 1).padStart(3, '0')}`,
            caseId: prev.activeCaseId,
            timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
            direction: 'Employee -> HR',
            medium: 'Written Email / HR Portal (Approved)',
            categoryCode: 'CAT-EML',
            counterparty: req.targetEntityId,
            factualRecord: req.proposedValue,
            writtenCommitment: 'Pending HR Written Response',
            promisedDate: '[NYV]',
            linkedDeficiencyIds: [],
            evidenceId: 'EVD-EMP-003',
            evidentiaryTag: '[DOC]',
            tier: 'VERIFIED_FACT',
          },
        ];
      }

      return {
        ...prev,
        deficiencies: nextDeficiencies,
        evidenceFiles: nextEvidence,
        documentTemplates: nextTemplates,
        communications: nextComms,
        approvalRequests: prev.approvalRequests.map((r) =>
          r.id === requestId
            ? { ...r, status: 'Approved', resolvedAt: new Date().toISOString(), resolvedBy: 'Jaime A. Hernandez' }
            : r
        ),
        auditLogs: [
          makeAudit(
            prev.activeCaseId,
            req.actionType === 'MANUAL_LEGAL_FILING' ? 'Manual Review Required' : 'Approval Required',
            'MUTATION_APPROVED',
            req.targetEntityId,
            `Approved ${req.actionType}: ${req.proposedField} -> ${req.proposedValue}`
          ),
          ...prev.auditLogs,
        ],
      };
    });
    setNoticeBanner({ tone: 'success', text: 'Approval Gate decision committed to append-only audit log.' });
  };

  const handleRejectRequest = (requestId: string) => {
    commitDb((prev) => {
      const req = prev.approvalRequests.find((r) => r.id === requestId);
      return {
        ...prev,
        approvalRequests: prev.approvalRequests.map((r) =>
          r.id === requestId
            ? { ...r, status: 'Rejected', resolvedAt: new Date().toISOString(), resolvedBy: 'Jaime A. Hernandez' }
            : r
        ),
        auditLogs: [
          makeAudit(
            prev.activeCaseId,
            'Approval Required',
            'MUTATION_REJECTED',
            req?.targetEntityId || requestId,
            `Rejected proposed mutation (${req?.proposedField || ''}).`
          ),
          ...prev.auditLogs,
        ],
      };
    });
  };

  const handleCompileDocument = (template: DocumentTemplate) => {
    const compiled = compileDocumentTemplate(template, db);
    commitDb((prev) => ({
      ...prev,
      generatedDocuments: [
        {
          id: `DOC-${Date.now()}`,
          caseId: prev.activeCaseId,
          templateId: template.id,
          title: template.title,
          revision: template.revision,
          status: 'Draft',
          needsRevision: false,
          missingNyvFields: compiled.missingNyvFields,
          renderedMarkdown: compiled.markdown,
          generatedAt: new Date().toISOString(),
        },
        ...prev.generatedDocuments.slice(0, 19),
      ],
      documentTemplates: prev.documentTemplates.map((t) =>
        t.id === template.id ? { ...t, needsRevision: false } : t
      ),
      auditLogs: [
        makeAudit(
          prev.activeCaseId,
          'Automatic',
          'DOCUMENT_COMPILED',
          template.code,
          `Compiled ${template.code} (${compiled.missingNyvFields.length} [NYV] gaps flagged).`
        ),
        ...prev.auditLogs,
      ],
    }));
  };

  const handleRequestApproveDocument = (template: DocumentTemplate, targetStatus: 'Final' | 'Submitted') => {
    handleRequestMutation({
      actionType: 'APPROVE_DOCUMENT',
      targetEntityType: 'template',
      targetEntityId: template.code,
      proposedField: 'reviewStatus',
      previousValue: template.reviewStatus,
      proposedValue: targetStatus,
      rationale: `Human Custodian sign-off to promote ${template.code} to ${targetStatus}.`,
      source: 'Document Compiler',
    });
  };

  const handleAddIncident = (ev: IncidentEvent) => {
    commitDb((prev) => ({
      ...prev,
      incidents: [...prev.incidents, ev],
      auditLogs: [
        makeAudit(prev.activeCaseId, 'Automatic', 'INCIDENT_EVENT_LOGGED', ev.id, ev.description),
        ...prev.auditLogs,
      ],
    }));
  };

  const handleUpdateFloorPlan = (patch: Partial<FloorPlanState>) => {
    commitDb((prev) => ({
      ...prev,
      floorPlan: { ...prev.floorPlan, ...patch },
      auditLogs: [
        makeAudit(prev.activeCaseId, 'Automatic', 'FLOOR_PLAN_UPDATED', 'AECD-OH-COL-001', `Updated floor plan: ${patch.imageName || 'schema'}`),
        ...prev.auditLogs,
      ],
    }));
  };

  const handleUpdateDeficiencyPin = (defId: string, pinX: number, pinY: number) => {
    commitDb((prev) => ({
      ...prev,
      deficiencies: prev.deficiencies.map((d) => (d.id === defId ? { ...d, pinX, pinY } : d)),
      documentTemplates: prev.documentTemplates.map((t) =>
        t.code === 'AECD-OH-COL-001' || t.code === 'PER-OH-COL-001' ? { ...t, needsRevision: true } : t
      ),
    }));
  };

  const handleAddDeficiency = (def: Deficiency) => {
    commitDb((prev) => ({
      ...prev,
      deficiencies: [...prev.deficiencies, def],
      documentTemplates: prev.documentTemplates.map((t) =>
        AFFECTED_TEMPLATES_ON_DEFICIENCY_EDIT.has(t.code) ? { ...t, needsRevision: true } : t
      ),
      auditLogs: [
        makeAudit(prev.activeCaseId, 'Automatic', 'DEFICIENCY_ADDED', def.id, `${def.location}: ${def.description}`),
        ...prev.auditLogs,
      ],
    }));
  };

  const handleUpdateRoom = (roomId: string, patch: Partial<RoomRecord>) => {
    commitDb((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) => (r.id === roomId ? { ...r, ...patch } : r)),
    }));
  };

  const handleUpdateLease = (patch: Partial<LeaseAgreement>) => {
    commitDb((prev) => ({
      ...prev,
      leases: prev.leases.map((l) => (l.caseId === prev.activeCaseId ? { ...l, ...patch } : l)),
      auditLogs: [
        makeAudit(prev.activeCaseId, 'Automatic', 'LEASE_METADATA_UPDATED', 'LSE-COL-001', 'Updated lease terms.'),
        ...prev.auditLogs,
      ],
    }));
  };

  const handleAddTicket = (tkt: MaintenanceRequest) => {
    commitDb((prev) => ({
      ...prev,
      maintenanceRequests: [...prev.maintenanceRequests, tkt],
      auditLogs: [
        makeAudit(prev.activeCaseId, 'Automatic', 'PORTAL_TICKET_LOGGED', tkt.id, tkt.reportedSummary),
        ...prev.auditLogs,
      ],
    }));
  };

  const handleAddCommunication = (comm: CommunicationRecord) => {
    commitDb((prev) => ({
      ...prev,
      communications: [...prev.communications, comm],
      auditLogs: [
        makeAudit(prev.activeCaseId, 'Automatic', 'COMMUNICATION_LOGGED', comm.id, `${comm.evidentiaryTag} ${comm.factualRecord}`),
        ...prev.auditLogs,
      ],
    }));
  };

  const handleConvertRecToDoc = (commId: string, confirmationRef: string) => {
    commitDb((prev) => ({
      ...prev,
      communications: prev.communications.map((c) =>
        c.id === commId
          ? {
              ...c,
              evidentiaryTag: '[DOC]',
              writtenCommitment: `Confirmed in writing (${confirmationRef})`,
              tier: 'VERIFIED_FACT',
            }
          : c
      ),
      auditLogs: [
        makeAudit(prev.activeCaseId, 'Automatic', 'COMM_REC_CONVERTED_TO_DOC', commId, `Written confirmation: ${confirmationRef}`),
        ...prev.auditLogs,
      ],
    }));
  };

  const handleAddOrVerifyExpense = (expense: FinancialDamage) => {
    commitDb((prev) => ({
      ...prev,
      financialDamages: [...prev.financialDamages, expense],
      auditLogs: [
        makeAudit(
          prev.activeCaseId,
          'Automatic',
          'EXPENSE_LOGGED',
          expense.id,
          `$${expense.amount.toFixed(2)} (${expense.isReceiptedVerified ? 'Receipt Verified' : 'Pending Receipt'})`
        ),
        ...prev.auditLogs,
      ],
    }));
  };

  const handleAddPersonalImpact = (impact: PersonalImpact) => {
    commitDb((prev) => ({
      ...prev,
      personalImpacts: [...prev.personalImpacts, impact],
    }));
  };

  const handleSaveWitnessStatement = (stmt: WitnessStatement) => {
    commitDb((prev) => ({
      ...prev,
      witnessStatements: [...prev.witnessStatements, stmt],
      auditLogs: [
        makeAudit(prev.activeCaseId, 'Automatic', 'WITNESS_STATEMENT_SAVED', stmt.id, `Witness: ${stmt.witnessName}`),
        ...prev.auditLogs,
      ],
    }));
  };

  const handleToggleCapGate = (capId: string, gate: keyof CorrectiveAction['gatekeepingSteps']) => {
    commitDb((prev) => ({
      ...prev,
      correctiveActions: prev.correctiveActions.map((c) =>
        c.id === capId
          ? { ...c, gatekeepingSteps: { ...c.gatekeepingSteps, [gate]: !c.gatekeepingSteps[gate] } }
          : c
      ),
    }));
  };

  const handleLogMgmtAgreement = (capId: string, scopeText: string) => {
    commitDb((prev) => ({
      ...prev,
      correctiveActions: prev.correctiveActions.map((c) =>
        c.id === capId
          ? {
              ...c,
              managementAgreedScope: `[MGMT-AGREED] ${scopeText}`,
              agreementStatus: 'Management-Agreed [MGMT-AGREED]',
              closureStatus: 'In Remediation',
            }
          : c
      ),
      auditLogs: [
        makeAudit(prev.activeCaseId, 'Automatic', 'MGMT_WRITTEN_AGREEMENT_LOGGED', capId, scopeText),
        ...prev.auditLogs,
      ],
    }));
  };

  const handleAttemptCloseCap = (capId: string) => {
    commitDb((prev) => ({
      ...prev,
      correctiveActions: prev.correctiveActions.map((c) =>
        c.id === capId ? { ...c, closureStatus: 'Closed — Verified', actualDate: new Date().toISOString().slice(0, 10) } : c
      ),
      auditLogs: [
        makeAudit(prev.activeCaseId, 'Automatic', 'CAP_CLOSED_VERIFIED', capId, 'All 4 post-repair verification gates satisfied.'),
        ...prev.auditLogs,
      ],
    }));
  };

  const handleUpdateInspection = (inspId: string, patch: Partial<InspectionReport>) => {
    commitDb((prev) => ({
      ...prev,
      inspectionReports: prev.inspectionReports.map((i) => (i.id === inspId ? { ...i, ...patch } : i)),
      auditLogs: [
        makeAudit(prev.activeCaseId, 'Automatic', 'INSPECTION_TRACK_UPDATED', inspId, `Status: ${patch.resolutionStatus || 'Updated'}`),
        ...prev.auditLogs,
      ],
    }));
  };

  // --- EMPLOYMENT & UNIVERSAL WORKSPACE HANDLERS ---

  const handleUpdateEmployer = (id: string, patch: Partial<EmployerProfile>) => {
    commitDb((prev) => ({
      ...prev,
      employerProfiles: prev.employerProfiles.map((e) => (e.id === id ? { ...e, ...patch } : e)),
      auditLogs: [
        makeAudit(prev.activeCaseId, 'Automatic', 'EMPLOYER_PROFILE_UPDATED', id, 'Updated employer entity intake record.'),
        ...prev.auditLogs,
      ],
    }));
    setNoticeBanner({ tone: 'success', text: `Employer profile (${id}) updated in vault.` });
  };

  const handleAddWorkplaceIncident = (inc: WorkplaceIncidentRecord) => {
    commitDb((prev) => ({
      ...prev,
      workplaceIncidents: [inc, ...prev.workplaceIncidents],
      documentTemplates: prev.documentTemplates.map((t) =>
        AFFECTED_EMPLOYMENT_TEMPLATES_ON_INCIDENT_EDIT.has(t.code) ? { ...t, needsRevision: true } : t
      ),
      auditLogs: [
        makeAudit(
          prev.activeCaseId,
          'Automatic',
          'WORKPLACE_INCIDENT_LOGGED',
          inc.incidentId,
          `${inc.distinctionClassification} (${inc.incidentCategory})`
        ),
        ...prev.auditLogs,
      ],
    }));
    setNoticeBanner({
      tone: 'info',
      text: `${inc.incidentId} logged. Affected Employment templates flagged as Needs Revision.`,
    });
  };

  const handleAddDocAnalysis = (analysis: EmploymentDocumentAnalysis) => {
    commitDb((prev) => ({
      ...prev,
      employmentDocAnalyses: [analysis, ...prev.employmentDocAnalyses],
      auditLogs: [
        makeAudit(
          prev.activeCaseId,
          'Automatic',
          'EMPLOYMENT_DOC_ANALYZED',
          analysis.id,
          `${analysis.docType} (${analysis.pageRef}, ${analysis.paragraphSectionRef})`
        ),
        ...prev.auditLogs,
      ],
    }));
    setNoticeBanner({ tone: 'success', text: `Document citation analysis ${analysis.id} archived.` });
  };

  const handleAddCompensationRecord = (rec: CompensationPayrollRecord) => {
    commitDb((prev) => ({
      ...prev,
      compensationRecords: [rec, ...prev.compensationRecords],
      auditLogs: [
        makeAudit(
          prev.activeCaseId,
          'Automatic',
          'COMPENSATION_LEDGER_ADDED',
          rec.id,
          `Pay period ${rec.payPeriod} · Discrepancy $${rec.discrepancyAmount.toFixed(2)}`
        ),
        ...prev.auditLogs,
      ],
    }));
  };

  const handleAddSafetyRecord = (rec: WorkplaceSafetyRecord) => {
    commitDb((prev) => ({
      ...prev,
      workplaceSafetyRecords: [rec, ...prev.workplaceSafetyRecords],
      auditLogs: [
        makeAudit(prev.activeCaseId, 'Automatic', 'WORKPLACE_SAFETY_LOGGED', rec.id, rec.hazardTitle),
        ...prev.auditLogs,
      ],
    }));
  };

  const handleAddAccommodation = (rec: AccommodationRequestRecord) => {
    commitDb((prev) => ({
      ...prev,
      accommodationRequests: [rec, ...prev.accommodationRequests],
      auditLogs: [
        makeAudit(prev.activeCaseId, 'Automatic', 'ACCOMMODATION_LOGGED', rec.id, rec.requestedAccommodation),
        ...prev.auditLogs,
      ],
    }));
  };

  const handleQueueHrCommunication = (subject: string, recipient: string, draftBody: string) => {
    handleRequestMutation({
      actionType: 'SEND_COMMUNICATION',
      targetEntityType: 'communication',
      targetEntityId: recipient,
      proposedField: subject,
      previousValue: '[Draft Not Sent]',
      proposedValue: draftBody,
      rationale: `Human Custodian sign-off required prior to sending HR communication (${subject}) to ${recipient}.`,
      source: 'Communications / Agencies',
    });
  };

  const handleAddDeadline = (dl: DeadlineRecord) => {
    commitDb((prev) => ({
      ...prev,
      deadlines: [dl, ...prev.deadlines],
      auditLogs: [
        makeAudit(prev.activeCaseId, 'Automatic', 'DEADLINE_ADDED', dl.id, `${dl.title} (${dl.dueDate})`),
        ...prev.auditLogs,
      ],
    }));
  };

  const handleToggleDeadlineStatus = (dlId: string) => {
    commitDb((prev) => ({
      ...prev,
      deadlines: prev.deadlines.map((d) =>
        d.id === dlId ? { ...d, status: d.status === 'Completed' ? 'Active Countdown' : 'Completed' } : d
      ),
    }));
  };

  const handleCreateCaseWorkspace = (params: {
    title: string;
    templateCategory: CaseTemplateCategory;
    jurisdiction: string;
    custodianName: string;
  }) => {
    const tpl = CASE_TEMPLATE_CATALOG.find((c) => c.category === params.templateCategory);
    const code = `${tpl?.codePrefix || 'CASE'}-${String(db.cases.length + 1).padStart(3, '0')}`;
    const newCase = {
      id: code,
      portfolioCode: code,
      title: params.title,
      templateCategory: params.templateCategory,
      jurisdiction: params.jurisdiction,
      county: 'Franklin County',
      state: 'Ohio',
      custodianName: params.custodianName,
      confidentialityTier: '[CONF-PRIV]' as const,
      revision: 'Rev. 0.1',
      status: 'Initialized Workspace (Pending Primary Intake)',
      createdAt: new Date().toISOString().slice(0, 10),
      updatedAt: new Date().toISOString().slice(0, 10),
      propertyId: `PROP-${code}`,
      summary: `${params.templateCategory} evidentiary portfolio created under LEXSTRATUM 4-tier evidentiary governance.`,
    };
    commitDb((prev) => ({
      ...prev,
      activeCaseId: code,
      cases: [...prev.cases, newCase],
      properties: [
        ...prev.properties,
        {
          id: newCase.propertyId,
          caseId: code,
          communityName: '[NYV]',
          streetAddress: '[NYV — Pending Intake]',
          unitNumber: '[NYV]',
          parcelId: '[NYV]',
          buildingClass: params.templateCategory,
          yearBuilt: '[NYV]',
          portalSystem: '[NYV]',
          tier: 'NYV',
        },
      ],
      leases: [
        ...prev.leases,
        {
          id: `LSE-${code}`,
          caseId: code,
          uploadStatus: 'Pending Intake',
          evidenceId: 'EVD-LSE-001',
          executionDate: '[NYV]',
          commencementDate: '[NYV]',
          expirationDate: '[NYV]',
          monthlyRent: '[NYV]',
          securityDeposit: '[NYV]',
          rentStanding: '[NYV]',
          noticeAddress: '[NYV]',
          tier: 'NYV',
        },
      ],
      auditLogs: [
        makeAudit(code, 'Automatic', 'WORKSPACE_CREATED', code, `Initialized ${params.templateCategory} workspace.`),
        ...prev.auditLogs,
      ],
    }));
    setActiveModule('dashboard');
    setNoticeBanner({ tone: 'success', text: `Created and switched to workspace ${code} (${params.templateCategory}).` });
  };

  const handleRecordAiAnalysis = (record: AiAnalysisRecord) => {
    commitDb((prev) => ({
      ...prev,
      aiAnalyses: [record, ...prev.aiAnalyses],
      auditLogs: [
        makeAudit(prev.activeCaseId, 'Automatic', 'AI_TOOL_EXECUTED', record.toolName, record.summary.slice(0, 120)),
        ...prev.auditLogs,
      ],
    }));
  };

  const handleRecordExport = (format: 'JSON' | 'SQLite-SQL' | 'Markdown' | 'HTML' | 'DOCX', filename: string) => {
    commitDb((prev) => ({
      ...prev,
      caseExports: [
        {
          id: `EXP-${Date.now()}`,
          caseId: prev.activeCaseId,
          format,
          exportedAt: new Date().toISOString(),
          readinessScoreAtExport: readiness.totalScore,
          filename,
        },
        ...prev.caseExports,
      ],
      auditLogs: [
        makeAudit(prev.activeCaseId, 'Automatic', 'CASE_PACKET_EXPORTED', filename, `Exported ${format}`),
        ...prev.auditLogs,
      ],
    }));
  };

  const handleToggleConnector = (connectorId: string) => {
    commitDb((prev) => ({
      ...prev,
      slateConnectors: prev.slateConnectors.map((c) =>
        c.id === connectorId ? { ...c, enabled: !c.enabled, lastChecked: new Date().toISOString().slice(0, 10) } : c
      ),
    }));
  };

  const handleChangeConnectorSync = (connectorId: string, syncMode: SlateConnectorConfig['syncMode']) => {
    commitDb((prev) => ({
      ...prev,
      slateConnectors: prev.slateConnectors.map((c) =>
        c.id === connectorId ? { ...c, syncMode } : c
      ),
    }));
  };

  const handleUpdateLocalRelay = (patch: Partial<LocalAiRelayConfig>) => {
    commitDb((prev) => ({
      ...prev,
      localAiRelay: { ...prev.localAiRelay, ...patch },
    }));
  };

  const handleSaveSnapshot = (label: string) => {
    commitDb((prev) => ({
      ...prev,
      versionSnapshots: [
        {
          id: `SNAP-${Date.now()}`,
          timestamp: new Date().toISOString(),
          label,
          caseId: prev.activeCaseId,
          readinessScore: readiness.totalScore,
        },
        ...prev.versionSnapshots,
      ],
      auditLogs: [
        makeAudit(prev.activeCaseId, 'Automatic', 'VERSION_SNAPSHOT_SAVED', prev.activeCaseId, label),
        ...prev.auditLogs,
      ],
    }));
    setNoticeBanner({ tone: 'success', text: `Saved version snapshot: ${label}` });
  };

  return (
    <div className="min-h-screen h-screen bg-[#17191C] text-[#E5E7EB] flex flex-col overflow-hidden">
      {/* Top Header Bar */}
      <header className="h-14 shrink-0 bg-[#1B1D20] border-b border-[#292C30] px-4 flex items-center justify-between gap-4 no-print">
        <div className="flex items-center gap-4 min-w-0">
          <div className="flex items-center gap-2 shrink-0">
            <Scale className="w-4 h-4 text-[#3B82F6]" />
            <div className="leading-tight">
              <div className="flex items-center gap-2">
                <span className="font-display font-bold tracking-wider text-sm text-[#E5E7EB] whitespace-nowrap">
                  LEXSTRATUM
                </span>
                <span className="text-[10px] font-mono text-[#60A5FA] hidden md:inline whitespace-nowrap">
                  XELIME · SLATE
                </span>
              </div>
              <div className="text-[10px] text-[#9CA3AF] hidden xl:block whitespace-nowrap">
                Personal Legal, Employment & Rights Intelligence
              </div>
            </div>
          </div>

          <div className="h-4 w-px bg-[#292C30] shrink-0 hidden md:block" />

          {/* Active Case / Workspace Switcher */}
          <select
            value={db.activeCaseId}
            onChange={(e) => {
              const id = e.target.value;
              commitDb((prev) => ({ ...prev, activeCaseId: id }));
            }}
            className="bg-[#222427] border border-[#343941] rounded px-2.5 py-1 text-xs text-[#E5E7EB] font-mono max-w-[300px] truncate cursor-pointer"
            aria-label="Active Case Selector"
          >
            {db.cases.map((c) => (
              <option key={c.id} value={c.id}>
                {c.portfolioCode} — {c.templateCategory}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Profile / Security Status */}
          <button
            type="button"
            onClick={() => setActiveModule('settings')}
            className="hidden lg:flex px-2.5 py-1 rounded bg-[#222427] hover:bg-[#292C30] border border-[#292C30] text-[11px] font-mono text-[#D1D5DB] items-center gap-1.5 whitespace-nowrap cursor-pointer"
            title="Security Controls, Redaction Helper & Slate Connectors"
          >
            <Lock className="w-3 h-3 text-[#34D399]" />
            <span>[CONF-PRIV] · {hashedEvidenceCount}/{db.evidenceFiles.length} SHA-256</span>
          </button>

          {/* Readiness Index Indicator */}
          <button
            type="button"
            onClick={() => setActiveModule('dashboard')}
            className="px-2.5 py-1 rounded bg-[#222427] hover:bg-[#292C30] border border-[#292C30] text-xs font-mono flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            title="Internal documentation completeness metric — click for 8-category breakdown"
          >
            <Activity className="w-3.5 h-3.5 text-[#3B82F6]" />
            <span className="text-[#9CA3AF]">Readiness:</span>
            <span className="text-[#E5E7EB] font-semibold tabular-nums">
              {readiness.totalScore.toFixed(1)}%
            </span>
          </button>

          {/* Approval Gate Queue Button */}
          <button
            type="button"
            onClick={() => setApprovalModalOpen(true)}
            className={`px-2.5 py-1 rounded border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              pendingApprovals.length > 0
                ? 'bg-[#D97706]/15 border-[#D97706]/50 text-[#FBBF24]'
                : 'bg-[#222427] border-[#292C30] text-[#D1D5DB] hover:bg-[#292C30]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Approval Gate ({pendingApprovals.length})</span>
          </button>

          {/* Right Intelligence Panel Toggle */}
          <button
            type="button"
            onClick={() => setRightPanelOpen((o) => !o)}
            className="px-2.5 py-1 rounded bg-[#222427] hover:bg-[#292C30] border border-[#292C30] text-xs text-[#E5E7EB] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {rightPanelOpen ? (
              <PanelRightClose className="w-3.5 h-3.5 text-[#9CA3AF]" />
            ) : (
              <PanelRightOpen className="w-3.5 h-3.5 text-[#3B82F6]" />
            )}
            <span className="hidden lg:inline">Intelligence</span>
          </button>
        </div>
      </header>

      {/* Non-blocking Governance Notice Banner */}
      {noticeBanner && (
        <div
          className={`px-4 py-2 text-xs flex items-center justify-between border-b shrink-0 no-print ${
            noticeBanner.tone === 'warn'
              ? 'bg-[#D97706]/15 border-[#D97706]/40 text-[#FBBF24]'
              : noticeBanner.tone === 'success'
              ? 'bg-[#059669]/15 border-[#059669]/40 text-[#34D399]'
              : 'bg-[#3B82F6]/15 border-[#3B82F6]/40 text-[#93C5FD]'
          }`}
        >
          <span>{noticeBanner.text}</span>
          <button
            type="button"
            onClick={() => setNoticeBanner(null)}
            className="p-0.5 hover:opacity-80 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 3-Pane Workspace Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Navigation Rail (Workspaces / Practice Areas / Global Tools) */}
        <nav className="w-56 shrink-0 bg-[#1B1D20] border-r border-[#292C30] overflow-y-auto py-3 px-2 space-y-4 no-print">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-0.5">
              <div className="px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-[#6B7280]">
                {group.title}
              </div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveModule(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#292C30] text-[#E5E7EB]'
                        : 'text-[#9CA3AF] hover:text-[#E5E7EB] hover:bg-[#222427]'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#3B82F6]' : 'text-[#6B7280]'}`} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Center Case Workspace */}
        <main className="flex-1 overflow-y-auto p-6 bg-[#17191C]">
          <div className="max-w-[1280px] mx-auto">
            {activeModule === 'dashboard' && (
              <DashboardModule
                db={db}
                onNavigate={setActiveModule}
                onSelectEntity={(type, id) => setSelectedEntity({ type, id })}
                onToggleChecklistItem={handleToggleChecklistItem}
                onSwitchCase={(caseId) => commitDb((prev) => ({ ...prev, activeCaseId: caseId }))}
              />
            )}

            {activeModule === 'all-cases' && (
              <CaseBuilderModule
                db={db}
                onCreateCaseWorkspace={handleCreateCaseWorkspace}
                onSwitchCase={(caseId) => commitDb((prev) => ({ ...prev, activeCaseId: caseId }))}
                onRecordExport={handleRecordExport}
              />
            )}

            {activeModule === 'housing' && (
              <HousingWorkspaceModule
                db={db}
                onSelectEntity={(type, id) => setSelectedEntity({ type, id })}
                onUpdateProperty={handleUpdateProperty}
                onUpdateParty={handleUpdateParty}
                onAddIncident={handleAddIncident}
                onUpdateFloorPlan={handleUpdateFloorPlan}
                onUpdateDeficiencyPin={handleUpdateDeficiencyPin}
                onAddDeficiency={handleAddDeficiency}
                onUpdateRoom={handleUpdateRoom}
                onUpdateLease={handleUpdateLease}
                onAddOrVerifyExpense={handleAddOrVerifyExpense}
                onAddPersonalImpact={handleAddPersonalImpact}
                onSaveWitnessStatement={handleSaveWitnessStatement}
                onToggleCapGate={handleToggleCapGate}
                onLogMgmtAgreement={handleLogMgmtAgreement}
                onAttemptCloseCap={handleAttemptCloseCap}
                onUpdateInspection={handleUpdateInspection}
                onSwitchToHousingCase={() => commitDb((prev) => ({ ...prev, activeCaseId: 'AMLEP-OH-COL-001' }))}
              />
            )}

            {(activeModule === 'employment' ||
              activeModule === 'human-resources' ||
              activeModule === 'labor') && (
              <EmploymentWorkspaceModule
                key={activeModule}
                db={db}
                initialSubView={
                  activeModule === 'human-resources'
                    ? 'hr-communication-center'
                    : activeModule === 'labor'
                    ? 'working-hours-overtime'
                    : 'workplace-incident-register'
                }
                onNavigate={setActiveModule}
                onSelectEntity={(type, id) => setSelectedEntity({ type, id })}
                onUpdateEmployer={handleUpdateEmployer}
                onAddWorkplaceIncident={handleAddWorkplaceIncident}
                onAddDocAnalysis={handleAddDocAnalysis}
                onAddCompensationRecord={handleAddCompensationRecord}
                onAddSafetyRecord={handleAddSafetyRecord}
                onAddAccommodation={handleAddAccommodation}
                onQueueHrCommunication={handleQueueHrCommunication}
              />
            )}

            {(activeModule === 'contracts' ||
              activeModule === 'consumer' ||
              activeModule === 'personal-injury' ||
              activeModule === 'business' ||
              activeModule === 'practice-areas') && (
              <PracticeAreaWorkspaceModule
                key={activeModule}
                db={db}
                focusPracticeArea={
                  activeModule === 'contracts'
                    ? 'Contract Law'
                    : activeModule === 'consumer'
                    ? 'Consumer Protection'
                    : activeModule === 'personal-injury'
                    ? 'Personal Injury'
                    : activeModule === 'business'
                    ? 'Business Law'
                    : 'ALL'
                }
                onNavigate={setActiveModule}
                onCreateCaseWorkspace={handleCreateCaseWorkspace}
                onSwitchCase={(caseId) => commitDb((prev) => ({ ...prev, activeCaseId: caseId }))}
              />
            )}

            {activeModule === 'evidence-center' && (
              <EvidenceCenterModule
                db={db}
                onSelectEntity={(type, id) => setSelectedEntity({ type, id })}
                onUploadIntoSlot={handleUploadIntoSlot}
                onCreateEvidenceSlot={handleCreateEvidenceSlot}
                onAttemptDeleteEvidence={handleAttemptDeleteEvidence}
              />
            )}

            {activeModule === 'document-center' && (
              <DocumentCenterModule
                db={db}
                onCompileDocument={handleCompileDocument}
                onRequestApproveDocument={handleRequestApproveDocument}
                onRecordExport={handleRecordExport}
              />
            )}

            {activeModule === 'legal-library' && (
              <LegalLibraryModule
                db={db}
                onSelectEntity={(type, id) => setSelectedEntity({ type, id })}
              />
            )}

            {activeModule === 'communication-center' && (
              <CommunicationCenterModule
                db={db}
                onSelectEntity={(type, id) => setSelectedEntity({ type, id })}
                onAddTicket={handleAddTicket}
                onAddCommunication={handleAddCommunication}
                onConvertRecToDoc={handleConvertRecToDoc}
              />
            )}

            {activeModule === 'agencies' && (
              <AgenciesAndSimulatorModule
                db={db}
                onNavigate={setActiveModule}
                onQueueAgencyOrFiling={(params) =>
                  handleRequestMutation({
                    ...params,
                    source: 'Communications / Agencies',
                  })
                }
              />
            )}

            {activeModule === 'deadlines' && (
              <DeadlinesModule
                db={db}
                onAddDeadline={handleAddDeadline}
                onToggleDeadlineStatus={handleToggleDeadlineStatus}
              />
            )}

            {/* Preserved Direct Deep-Link Sub-Modules */}
            {activeModule === 'case-manager' && (
              <CaseManagerModule
                db={db}
                onUpdateProperty={handleUpdateProperty}
                onUpdateParty={handleUpdateParty}
              />
            )}
            {activeModule === 'incident-timeline' && (
              <IncidentTimelineModule
                db={db}
                onSelectEntity={(type, id) => setSelectedEntity({ type, id })}
                onAddIncident={handleAddIncident}
              />
            )}
            {activeModule === 'property-assessment' && (
              <PropertyAssessmentModule
                db={db}
                onSelectEntity={(type, id) => setSelectedEntity({ type, id })}
                onUpdateFloorPlan={handleUpdateFloorPlan}
                onUpdateDeficiencyPin={handleUpdateDeficiencyPin}
                onAddDeficiency={handleAddDeficiency}
                onUpdateRoom={handleUpdateRoom}
              />
            )}
            {activeModule === 'compliance' && (
              <ComplianceModule
                db={db}
                onSelectEntity={(type, id) => setSelectedEntity({ type, id })}
                onUpdateLease={handleUpdateLease}
              />
            )}
            {activeModule === 'financial-assessment' && (
              <FinancialAssessmentModule
                db={db}
                onSelectEntity={(type, id) => setSelectedEntity({ type, id })}
                onAddOrVerifyExpense={handleAddOrVerifyExpense}
                onAddPersonalImpact={handleAddPersonalImpact}
                onSaveWitnessStatement={handleSaveWitnessStatement}
              />
            )}
            {activeModule === 'action-center' && (
              <ActionCenterModule
                db={db}
                onSelectEntity={(type, id) => setSelectedEntity({ type, id })}
                onToggleCapGate={handleToggleCapGate}
                onLogMgmtAgreement={handleLogMgmtAgreement}
                onAttemptCloseCap={handleAttemptCloseCap}
                onUpdateInspection={handleUpdateInspection}
              />
            )}
            {activeModule === 'case-builder' && (
              <CaseBuilderModule
                db={db}
                onCreateCaseWorkspace={handleCreateCaseWorkspace}
                onSwitchCase={(caseId) => commitDb((prev) => ({ ...prev, activeCaseId: caseId }))}
                onRecordExport={handleRecordExport}
              />
            )}

            {activeModule === 'settings' && (
              <SettingsModule
                db={db}
                onImportDatabase={(imported) => {
                  saveDatabase(imported);
                  setDb(imported);
                  setNoticeBanner({ tone: 'success', text: 'Portfolio database restored from backup.' });
                }}
                onResetToBaseline={async () => {
                  const seeded = await resetDatabaseToSeed();
                  setDb(seeded);
                  setNoticeBanner({ tone: 'info', text: 'Portfolio reset to AMLEP & EMP baseline.' });
                }}
                onToggleConnector={handleToggleConnector}
                onChangeConnectorSync={handleChangeConnectorSync}
                onUpdateLocalRelay={handleUpdateLocalRelay}
                onSaveSnapshot={handleSaveSnapshot}
              />
            )}
          </div>
        </main>

        {/* Right Intelligence Panel */}
        {rightPanelOpen && (
          <div className="no-print h-full flex">
            <RightIntelligencePanel
              db={db}
              activeModule={activeModule}
              onNavigate={setActiveModule}
              onSelectEntity={(type, id) => setSelectedEntity({ type, id })}
              onRecordAiAnalysis={handleRecordAiAnalysis}
              onProposeAiMutation={(m) =>
                handleRequestMutation({
                  actionType: m.actionType,
                  targetEntityType: m.targetEntityId.startsWith('EVD-')
                    ? 'evidence'
                    : m.targetEntityId.startsWith('DEF-')
                    ? 'deficiency'
                    : 'template',
                  targetEntityId: m.targetEntityId,
                  proposedField: m.proposedField,
                  previousValue: '[See Current Record]',
                  proposedValue: m.proposedValue,
                  rationale: m.rationale,
                  source: 'AI Intelligence Tool',
                })
              }
            />
          </div>
        )}
      </div>

      {/* Bidirectional Entity Linking Drawer */}
      <EntityDrawer
        db={db}
        selected={selectedEntity}
        onClose={() => setSelectedEntity(null)}
        onSelectEntity={(type, id) => setSelectedEntity({ type, id })}
        onRequestMutation={(params) => handleRequestMutation({ ...params, source: 'Manual User Edit' })}
        onQuickUpdateDeficiency={handleQuickUpdateDeficiency}
      />

      {/* Human-in-the-Loop Approval Gate Modal */}
      <ApprovalGateModal
        requests={db.approvalRequests}
        isOpen={approvalModalOpen}
        onClose={() => setApprovalModalOpen(false)}
        onApprove={handleApproveRequest}
        onReject={handleRejectRequest}
      />
    </div>
  );
}
