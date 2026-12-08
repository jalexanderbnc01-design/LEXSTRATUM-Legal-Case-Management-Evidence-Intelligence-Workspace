export type EvidentiaryTier =
  | 'VERIFIED_FACT'
  | 'TENANT_ALLEGATION'
  | 'POTENTIAL_LEGAL_ISSUE'
  | 'REQUIRES_PROF_VERIFICATION'
  | 'NYV';

export type NavModuleId =
  | 'dashboard'
  | 'all-cases'
  | 'housing'
  | 'employment'
  | 'human-resources'
  | 'labor'
  | 'contracts'
  | 'consumer'
  | 'personal-injury'
  | 'business'
  | 'practice-areas'
  | 'evidence-center'
  | 'document-center'
  | 'legal-library'
  | 'communication-center'
  | 'agencies'
  | 'deadlines'
  | 'legal-knowledge-engine'
  | 'settings'
  // Legacy / Deep-link aliases for Housing sub-modules
  | 'case-manager'
  | 'incident-timeline'
  | 'property-assessment'
  | 'compliance'
  | 'financial-assessment'
  | 'action-center'
  | 'case-builder';

export type PracticeAreaName =
  | 'Tenant & Housing Law'
  | 'Employment Law'
  | 'Human Resources'
  | 'Labor Law'
  | 'Workplace Safety'
  | 'Disability & Accommodations'
  | 'Discrimination & Retaliation'
  | 'Consumer Protection'
  | 'Contract Law'
  | 'Personal Injury'
  | 'Financial & Billing Disputes'
  | 'Small Claims'
  | 'Business Law'
  | 'Personal Property';

export type CaseTemplateCategory =
  | 'Apartment Maintenance & Tenant Rights'
  | 'Employment & HR'
  | PracticeAreaName;

export type LegalDistinctionCategory =
  | 'Workplace conflict'
  | 'Management concern'
  | 'Ethical concern'
  | 'Policy discrepancy'
  | 'Contractual concern'
  | 'Regulatory concern'
  | 'Statutory concern'
  | 'Insufficient evidence'
  | 'Professional review required';

export type EmploymentSubViewId =
  | 'employer-profiles'
  | 'employment-history'
  | 'employment-agreements'
  | 'job-descriptions'
  | 'employee-handbooks'
  | 'workplace-policies'
  | 'workplace-incident-register'
  | 'hr-communication-center'
  | 'performance-reviews'
  | 'disciplinary-records'
  | 'compensation-payroll'
  | 'working-hours-overtime'
  | 'workplace-safety'
  | 'accommodation-requests'
  | 'discrimination-concerns'
  | 'retaliation-concerns'
  | 'termination-resignation'
  | 'employment-case-builder';

export type EntityRefType =
  | 'deficiency'
  | 'evidence'
  | 'ticket'
  | 'communication'
  | 'incident'
  | 'workplace_incident'
  | 'inspection'
  | 'corrective_action'
  | 'legal_requirement'
  | 'financial_damage'
  | 'personal_impact'
  | 'lease_clause'
  | 'template';

export interface EntityReference {
  type: EntityRefType;
  id: string;
  label?: string;
}

export interface LegalCase {
  id: string;
  portfolioCode: string;
  title: string;
  templateCategory: CaseTemplateCategory;
  practiceArea?: PracticeAreaName;
  jurisdiction: string;
  county: string;
  state: string;
  custodianName: string;
  confidentialityTier: '[CONF-PUB]' | '[CONF-REST]' | '[CONF-PRIV]';
  revision: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  propertyId: string;
  summary: string;
}

export interface CaseParty {
  id: string;
  caseId: string;
  role:
    | 'Tenant / Custodian'
    | 'Landlord / Owner'
    | 'Property Management'
    | 'Statutory Agent'
    | 'Employee / Custodian'
    | 'Employer / Organization'
    | 'HR Representative'
    | 'Legal Counsel';
  name: string;
  organization: string;
  address: string;
  contact: string;
  tier: EvidentiaryTier;
}

export interface PropertyRecord {
  id: string;
  caseId: string;
  communityName: string;
  streetAddress: string;
  unitNumber: string;
  parcelId: string;
  buildingClass: string;
  yearBuilt: string;
  portalSystem: string;
  tier: EvidentiaryTier;
}

export interface RoomRecord {
  id: string;
  propertyId: string;
  code: string;
  name: string;
  dimensions: string;
  ceilingHeight: string;
  fenestration: string;
  mepRiser: string;
  asBuiltAnomaly: string;
  checklistStatus: 'Verified' | 'NYV';
  conditionNotes: string;
  /** SVG layout box for interactive schematic floor plan */
  planBounds: { x: number; y: number; w: number; h: number };
}

export interface LeaseAgreement {
  id: string;
  caseId: string;
  uploadStatus: 'Pending Intake' | 'Uploaded & Verified';
  evidenceId: string;
  executionDate: string;
  commencementDate: string;
  expirationDate: string;
  monthlyRent: string;
  securityDeposit: string;
  rentStanding: string;
  noticeAddress: string;
  tier: EvidentiaryTier;
}

export interface LeaseClause {
  id: string;
  leaseId: string;
  category: string;
  sectionRef: string;
  pageNumber: string;
  verbatimLanguage: string;
  statutoryCounterpart: string;
  enforceabilityNote: string;
  counselReviewStatus: 'Pending Counsel Review' | 'Verified Against Lease' | 'Awaiting Lease Upload';
  tier: EvidentiaryTier;
}

export interface Deficiency {
  id: string;
  caseId: string;
  roomId: string;
  location: string;
  systemCategory: string;
  dateFirstNoticed: string;
  description: string;
  severityTier: 'Priority 1' | 'Priority 2' | 'Priority 3';
  tier: EvidentiaryTier;
  linkedTicketIds: string[];
  linkedEvidenceIds: string[];
  linkedInspectionIds: string[];
  linkedCapIds: string[];
  linkedLegalIds: string[];
  inspectionStatus: string;
  resolutionStatus: 'Open / Unresolved' | 'In Progress' | 'Closed — Verified' | 'NYV';
  pinX?: number;
  pinY?: number;
  fieldNotes?: string;
}

export interface IncidentEvent {
  id: string;
  caseId: string;
  date: string;
  timeWindow: string;
  milestoneCode: string;
  category: string;
  description: string;
  location: string;
  personsInvolved: string;
  linkedDeficiencyIds: string[];
  linkedEvidenceIds: string[];
  tier: EvidentiaryTier;
}

export interface MaintenanceRequest {
  id: string;
  caseId: string;
  dateLogged: string;
  channel: string;
  linkedDeficiencyId: string;
  reportedSummary: string;
  portalStatus: string;
  sourceEvidenceId: string;
  tier: EvidentiaryTier;
}

export interface ManagementResponse {
  id: string;
  caseId: string;
  deficiencyId: string;
  initialNoticeDate: string;
  latencyDays: string;
  physicalActionTaken: string;
  rootCauseRemediated: string;
  prematureClosureIndicator: string;
  supportingEvidenceId: string;
  tier: EvidentiaryTier;
}

export interface CommunicationRecord {
  id: string;
  caseId: string;
  timestamp: string;
  direction: 'Tenant -> Mgmt' | 'Mgmt -> Tenant' | 'Employee -> HR' | 'HR -> Employee';
  medium: string;
  categoryCode: 'CAT-EML' | 'CAT-TEL' | 'CAT-SMS' | 'CAT-PRT' | 'CAT-INP' | 'CAT-NOT' | 'CAT-MNT';
  counterparty: string;
  factualRecord: string;
  writtenCommitment: string;
  promisedDate: string;
  linkedDeficiencyIds: string[];
  evidenceId: string;
  evidentiaryTag: '[DOC]' | '[REC]' | '[REC / DOC]';
  tier: EvidentiaryTier;
}

export interface EvidenceFile {
  id: string;
  caseId: string;
  evidenceType: string;
  title: string;
  description: string;
  captureTimestamp: string;
  dateCollected: string;
  originalFilename: string;
  originalSource: string;
  archivePath: string;
  copyType: '[ORIG]' | '[DERIV]';
  parentEvidenceId?: string;
  sha256Hash: string;
  exifVerified: boolean;
  exifSummary?: string;
  fileSizeBytes?: number;
  mimeType?: string;
  dataUrl?: string;
  linkedDeficiencyIds: string[];
  linkedIncidentIds: string[];
  linkedCommIds: string[];
  tier: EvidentiaryTier;
  confidentiality: '[CONF-PUB]' | '[CONF-REST]' | '[CONF-PRIV]';
  isOriginalLocked: boolean;
  employerRestrictedNotice?: boolean;
}

export interface EvidenceRelationship {
  id: string;
  fromType: EntityRefType;
  fromId: string;
  toType: EntityRefType;
  toId: string;
  relationLabel: string;
}

export interface LegalSource {
  id: string;
  jurisdiction: string;
  authority: string;
  citation: string;
  title: string;
  officialUrl: string;
  summary: string;
  fullTextExcerpt: string;
  verifiedDate?: string;
  practiceAreas?: PracticeAreaName[];
  tier: EvidentiaryTier;
}

export interface LegalRequirement {
  id: string;
  sourceId: string;
  codeSection: string;
  mandatedStandard: string;
  applicability: string;
  linkedDeficiencyIds: string[];
  concernDescription: string;
  gatingStatus: string;
  requiredInspector: string;
  tier: EvidentiaryTier;
}

export interface ComplianceAssessment {
  id: string;
  caseId: string;
  requirementId: string;
  concernCode: string;
  fieldLinkage: string;
  gatingStatus: string;
  determinationPathway: string;
  tier: EvidentiaryTier;
}

export interface InspectionReport {
  id: string;
  caseId: string;
  trackCode: string;
  agencyOrTrade: string;
  inspectorName: string;
  credentialNumber: string;
  scheduledDate: string;
  scopeSummary: string;
  officialOrderId: string;
  verifiedFindings: string;
  evidenceId: string;
  linkedDeficiencyIds: string[];
  resolutionStatus: 'Not Scheduled [NYV]' | 'Scheduled' | 'Report Pending' | 'Open / Unremediated' | 'Verified Remediated';
  tier: EvidentiaryTier;
}

export interface FinancialDamage {
  id: string;
  caseId: string;
  categoryCode: string;
  categoryName: string;
  incurredDate: string;
  description: string;
  vendorEntity: string;
  amount: number;
  receiptEvidenceId: string;
  paymentProofId: string;
  linkedDeficiencyId: string;
  causationStatus: '[CAUS-DOC]' | '[CAUS-CIRC]' | '[CAUS-UNVER]';
  reimbursementStatus: '[REIMB-REQ]' | '[REIMB-APP]' | '[REIMB-DEN]' | '[REIMB-NOT-REQ]';
  isReceiptedVerified: boolean;
  tier: EvidentiaryTier;
}

export interface PersonalImpact {
  id: string;
  caseId: string;
  domainCode: string;
  dateSpan: string;
  spaceImpacted: string;
  activityAffected: string;
  natureOfInterference: string;
  frequencyDuration: string;
  severityLevel: 'SEV-1' | 'SEV-2' | 'SEV-3' | 'SEV-4' | 'NYV';
  linkedDeficiencyIds: string[];
  evidenceRef: string;
  tier: EvidentiaryTier;
}

export interface WitnessStatement {
  id: string;
  caseId: string;
  witnessName: string;
  relationship: string;
  observationDate: string;
  locationObserved: string;
  narrative: string;
  corroboratingMedia: string;
  status: 'Blank Template — NYV' | 'Drafted' | 'Signed & Archived';
  evidenceId: string;
  tier: EvidentiaryTier;
}

export interface VolumeSubDocument {
  consolidatedCode: string;
  standaloneId: string;
  volume: string;
  title: string;
  statusClassification: string;
  primaryCrossRef: string;
}

export interface DocumentTemplate {
  id: string;
  code: string;
  title: string;
  domain?: 'Housing' | 'Employment';
  category:
    | 'Property Condition'
    | 'Maintenance & Management'
    | 'Technical Monitoring'
    | 'Lease & Regulatory'
    | 'Damages & Personal Impact'
    | 'Evidence Management'
    | 'Resolution & Legal Preparation'
    | 'Master Legal Portfolio'
    | 'Employment & Agreements'
    | 'Workplace Incidents & HR'
    | 'Compensation & Safety'
    | 'Accommodations & Protected Rights'
    | 'Employment Resolution & Portfolio';
  volumeRef: string;
  revision: string;
  reviewStatus: 'Draft' | 'Under review' | 'Updated' | 'Final' | 'Submitted' | 'Archived';
  confidentiality: '[CONF-PUB]' | '[CONF-REST]' | '[CONF-PRIV]';
  completionPct: number;
  needsRevision: boolean;
  description: string;
  relatedDocs: string[];
  requiredFields: string[];
}

export interface GeneratedDocument {
  id: string;
  caseId: string;
  templateId: string;
  title: string;
  revision: string;
  status: 'Draft' | 'Under review' | 'Final' | 'Submitted';
  needsRevision: boolean;
  missingNyvFields: string[];
  renderedMarkdown: string;
  generatedAt: string;
  approvedBy?: string;
  approvedAt?: string;
}

export interface CorrectiveAction {
  id: string;
  caseId: string;
  phaseTier: 'Immediate Safety (P1)' | 'Short-Term Maintenance (P2)' | 'Long-Term Remediation (P3)';
  deficiencyId: string;
  existingCondition: string;
  diagnosticPrerequisite: string;
  requiredProfessional: string;
  tenantRequestedScope: string;
  managementAgreedScope: string;
  agreementStatus: 'Tenant-Requested Only [TENANT-REQ]' | 'Management-Agreed [MGMT-AGREED]' | 'Disputed / No Response';
  targetDate: string;
  actualDate: string;
  verificationStandard: string;
  gatekeepingSteps: {
    tradeSignOff: boolean;
    instrumentedVerification: boolean;
    rootCauseAudit: boolean;
    ledgerSync: boolean;
  };
  closureStatus: 'Open — Pending Investigation' | 'Open — Pending Management Agreement' | 'In Remediation' | 'Closed — Verified';
  tier: EvidentiaryTier;
}

export interface DeadlineRecord {
  id: string;
  caseId: string;
  title: string;
  statutoryBasis: string;
  dueDate: string;
  status: 'Pending Trigger' | 'Active Countdown' | 'Approaching' | 'Completed';
  linkedEntityId: string;
  notes: string;
}

export interface AssertionMatrixRow {
  id: string;
  statement: string;
  tier: EvidentiaryTier;
  supportingEvidence: string;
  verificationStatus: string;
  corroborationGap: string;
}

// --- EMPLOYMENT & HR WORKSPACE MODELS ---

export interface EmployerProfile {
  id: string;
  caseId: string;
  legalEntityName: string;
  dbaName: string;
  industry: string;
  workplaceAddress: string;
  hrContactName: string;
  hrContactEmail: string;
  supervisorName: string;
  employeeCountBand: string;
  employmentStatus: string;
  confidentialityNotice: string;
  tier: EvidentiaryTier;
}

export interface EmploymentHistoryRecord {
  id: string;
  caseId: string;
  employerId: string;
  roleTitle: string;
  department: string;
  startDate: string;
  endDate: string;
  classification: string;
  compensationBasis: string;
  reportingManager: string;
  keyMilestones: string;
  tier: EvidentiaryTier;
}

export type EmploymentDocType =
  | 'Offer letter'
  | 'Employment contract'
  | 'Employee handbook'
  | 'Job description'
  | 'Pay stubs'
  | 'Performance reviews'
  | 'Written warnings'
  | 'Termination letter'
  | 'Severance agreement'
  | 'HR emails';

export interface EmploymentDocumentAnalysis {
  id: string;
  caseId: string;
  docType: EmploymentDocType;
  documentTitle: string;
  evidenceId: string;
  pageRef: string;
  paragraphSectionRef: string;
  excerpt: string;
  classification: LegalDistinctionCategory;
  legalReference: string;
  counselQuestion: string;
  authorizationReminder: string;
  tier: EvidentiaryTier;
}

/** Strict 17-Field Structured Workplace Incident Record */
export interface WorkplaceIncidentRecord {
  incidentId: string;
  caseId: string;
  employer: string;
  dateTime: string;
  location: string;
  participants: string;
  incidentCategory: 'HR' | 'safety' | 'compensation' | 'conduct' | 'other';
  description: string;
  companyPolicy: string;
  legalReference: string;
  witnesses: string;
  evidence: string;
  reportedToHr: string;
  employerResponse: string;
  personalImpact: string;
  financialImpact: string;
  resolutionStatus: 'Open / Documenting' | 'Reported to HR — Pending' | 'Under Investigation' | 'Escalated' | 'Closed — Verified';
  distinctionClassification: LegalDistinctionCategory;
  tier: EvidentiaryTier;
}

export interface CompensationPayrollRecord {
  id: string;
  caseId: string;
  payPeriod: string;
  scheduledHours: string;
  actualHoursWorked: string;
  overtimeHours: string;
  expectedGross: number;
  paidGross: number;
  discrepancyAmount: number;
  evidenceId: string;
  notes: string;
  tier: EvidentiaryTier;
}

export interface WorkplaceSafetyRecord {
  id: string;
  caseId: string;
  hazardTitle: string;
  dateObserved: string;
  location: string;
  oshaReference: string;
  reportedToManagement: string;
  remediationStatus: string;
  requiresSpecialistAudit: string;
  tier: EvidentiaryTier;
}

export interface AccommodationRequestRecord {
  id: string;
  caseId: string;
  requestDate: string;
  limitationDomain: string;
  requestedAccommodation: string;
  medicalSupportStatus: string;
  interactiveProcessNotes: string;
  employerDecision: string;
  legalRef: string;
  tier: EvidentiaryTier;
}

export interface GovernmentAgencyRecord {
  id: string;
  code: string;
  name: string;
  level: 'Federal' | 'State (Ohio)' | 'Municipal / Local' | 'Court';
  practiceAreas: PracticeAreaName[];
  jurisdictionCheck: string;
  eligibilityPrerequisites: string;
  filingRequirements: string;
  applicableDeadline: string;
  missingEvidenceChecklist: string[];
  officialUrl: string;
  verifiedDate: string;
}

export interface ResolutionPathwayOption {
  id: string;
  name:
    | 'Informal conversation'
    | 'Management complaint'
    | 'Formal HR complaint'
    | 'Written corrective action request'
    | 'Mediation'
    | 'Government agency complaint'
    | 'Attorney consultation'
    | 'Civil lawsuit';
  escalationLevel: 'Internal' | 'ADR' | 'Administrative' | 'Judicial';
  requiredDocuments: string[];
  associatedRisks: string[];
  estimatedCosts: string;
  applicableDeadlines: string;
  notes: string;
}

export interface SlateConnectorConfig {
  id: string;
  name: string;
  role: string;
  status: 'Connected (Local Bridge)' | 'Standby' | 'Approval-Gated';
  syncMode: 'Manual' | 'Automatic Metadata' | 'Bidirectional';
  enabled: boolean;
  lastChecked: string;
}

export interface LocalAiRelayConfig {
  enabled: boolean;
  provider: 'Gemini Cloud (Server Proxy)' | 'Ollama Local Relay' | 'LM Studio Local Relay';
  endpointUrl: string;
  modelName: string;
}

export interface DatabaseVersionSnapshot {
  id: string;
  timestamp: string;
  label: string;
  caseId: string;
  readinessScore: number;
}

export interface AiAnalysisRecord {
  id: string;
  caseId: string;
  toolName: string;
  prompt: string;
  summary: string;
  findings: Array<{
    classification: string;
    entityRef: string;
    statement: string;
    recommendedAction?: string;
  }>;
  counterarguments?: string[];
  counselQuestions?: string[];
  rawText?: string;
  model: string;
  createdAt: string;
}

export interface ApprovalRequest {
  id: string;
  caseId: string;
  actionType:
    | 'UPDATE_VERIFIED_FACT'
    | 'UPDATE_EVIDENCE_META'
    | 'FINALIZE_NOTICE'
    | 'FLAG_CONTRADICTION'
    | 'APPROVE_DOCUMENT'
    | 'SEND_COMMUNICATION'
    | 'SUBMIT_COMPLAINT'
    | 'MANUAL_LEGAL_FILING';
  source: 'AI Intelligence Tool' | 'Manual User Edit' | 'Document Compiler' | 'Communications / Agencies';
  targetEntityType: EntityRefType;
  targetEntityId: string;
  proposedField: string;
  previousValue: string;
  proposedValue: string;
  rationale: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  requestedAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

export interface AuditLogEntry {
  id: string;
  caseId: string;
  timestamp: string;
  actor: string;
  governanceTier: 'Automatic' | 'Approval Required' | 'Restricted Blocked' | 'Manual Review Required';
  action: string;
  targetEntityId: string;
  details: string;
}

export interface CaseExportRecord {
  id: string;
  caseId: string;
  format: 'JSON' | 'SQLite-SQL' | 'Markdown' | 'HTML' | 'DOCX';
  exportedAt: string;
  readinessScoreAtExport: number;
  filename: string;
}

export interface FloorPlanState {
  caseId: string;
  sourceType: 'schematic-baseline' | 'uploaded-image' | 'uploaded-pdf';
  imageName: string;
  dataUrl?: string;
  scaleLabel: string;
  isMeasured: boolean;
}

export interface ReadinessBreakdown {
  totalScore: number;
  disclaimer: string;
  categories: Array<{
    key: string;
    label: string;
    weight: number;
    earned: number;
    pct: number;
    detail: string;
  }>;
}

export interface LexStratumDatabase {
  activeCaseId: string;
  cases: LegalCase[];
  parties: CaseParty[];
  properties: PropertyRecord[];
  rooms: RoomRecord[];
  leases: LeaseAgreement[];
  leaseClauses: LeaseClause[];
  deficiencies: Deficiency[];
  incidents: IncidentEvent[];
  maintenanceRequests: MaintenanceRequest[];
  managementResponses: ManagementResponse[];
  communications: CommunicationRecord[];
  evidenceFiles: EvidenceFile[];
  evidenceRelationships: EvidenceRelationship[];
  legalSources: LegalSource[];
  legalRequirements: LegalRequirement[];
  complianceAssessments: ComplianceAssessment[];
  inspectionReports: InspectionReport[];
  financialDamages: FinancialDamage[];
  personalImpacts: PersonalImpact[];
  witnessStatements: WitnessStatement[];
  volumeSubDocuments: VolumeSubDocument[];
  documentTemplates: DocumentTemplate[];
  generatedDocuments: GeneratedDocument[];
  correctiveActions: CorrectiveAction[];
  deadlines: DeadlineRecord[];
  assertions: AssertionMatrixRow[];
  // Employment & HR Collections
  employerProfiles: EmployerProfile[];
  employmentHistory: EmploymentHistoryRecord[];
  employmentDocAnalyses: EmploymentDocumentAnalysis[];
  workplaceIncidents: WorkplaceIncidentRecord[];
  compensationRecords: CompensationPayrollRecord[];
  workplaceSafetyRecords: WorkplaceSafetyRecord[];
  accommodationRequests: AccommodationRequestRecord[];
  // Agency Directory & Resolution Simulator
  governmentAgencies: GovernmentAgencyRecord[];
  resolutionPathways: ResolutionPathwayOption[];
  // Slate Connectors, Security & AI Governance
  slateConnectors: SlateConnectorConfig[];
  localAiRelay: LocalAiRelayConfig;
  versionSnapshots: DatabaseVersionSnapshot[];
  aiAnalyses: AiAnalysisRecord[];
  approvalRequests: ApprovalRequest[];
  auditLogs: AuditLogEntry[];
  caseExports: CaseExportRecord[];
  floorPlan: FloorPlanState;
  baselineFinancialAuditedZero: boolean;
  baselineChecklistItems: Array<{
    id: string;
    label: string;
    evidenceSlot: string;
    completed: boolean;
  }>;
  counselQuestions: Array<{
    id: string;
    topic: string;
    question: string;
    statutoryRef: string;
  }>;
}
