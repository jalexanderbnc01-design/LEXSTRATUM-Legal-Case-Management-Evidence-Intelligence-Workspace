import type { LexStratumDatabase, ReadinessBreakdown } from '../types/lexstratum';

export function isNyv(value: string | undefined | null): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  return trimmed === '' || trimmed.includes('[NYV') || trimmed.includes('Not Yet Verified') || trimmed.includes('Pending');
}

export function computeReadinessIndex(db: LexStratumDatabase): ReadinessBreakdown {
  const caseId = db.activeCaseId;
  const activeCase = db.cases.find((c) => c.id === caseId);
  const isEmployment =
    caseId === 'EMP-OH-COL-001' ||
    activeCase?.templateCategory === 'Employment & HR' ||
    activeCase?.practiceArea === 'Employment Law' ||
    activeCase?.practiceArea === 'Human Resources' ||
    activeCase?.practiceArea === 'Labor Law';

  // 1. Evidence Completeness (20%)
  const evidence = db.evidenceFiles.filter((e) => e.caseId === caseId || (isEmployment && e.caseId === 'EMP-OH-COL-001'));
  const hashedEvidence = evidence.filter((e) => !isNyv(e.sha256Hash));
  const evidenceRatio = evidence.length > 0 ? hashedEvidence.length / evidence.length : 0;
  const evidenceEarned = Number((evidenceRatio * 20).toFixed(1));

  if (isEmployment) {
    const employer = db.employerProfiles.find((e) => e.caseId === caseId) || db.employerProfiles[0];
    const docAnalyses = db.employmentDocAnalyses.filter((d) => d.caseId === caseId);
    const verifiedDocs = docAnalyses.filter((d) => !isNyv(d.pageRef) && !isNyv(d.paragraphSectionRef)).length;
    const wIncidents = db.workplaceIncidents.filter((w) => w.caseId === caseId);
    const datedInc = wIncidents.filter((w) => !isNyv(w.dateTime)).length;
    const hrComms = db.communications.filter((c) => c.caseId === caseId);
    const datedHrComms = hrComms.filter((c) => !isNyv(c.timestamp)).length;
    const compRecs = db.compensationRecords.filter((c) => c.caseId === caseId);
    const verifiedComp = compRecs.filter((c) => !isNyv(c.payPeriod) && c.paidGross > 0).length;
    const safetyAccommCount =
      db.workplaceSafetyRecords.filter((s) => s.caseId === caseId).length +
      db.accommodationRequests.filter((a) => a.caseId === caseId).length;
    const verifiedSafetyAccomm =
      db.workplaceSafetyRecords.filter((s) => s.caseId === caseId && !isNyv(s.dateObserved)).length +
      db.accommodationRequests.filter((a) => a.caseId === caseId && !isNyv(a.requestDate)).length;

    const profileScore =
      (employer && !isNyv(employer.legalEntityName) ? 0.5 : 0) + (verifiedDocs > 0 ? 0.5 : 0);
    const propEarned = Number((Math.min(1, profileScore) * 15).toFixed(1));
    const tktEarned = Number(((wIncidents.length > 0 ? datedInc / wIncidents.length : 0) * 15).toFixed(1));
    const commEarned = Number(((hrComms.length > 0 ? datedHrComms / hrComms.length : 0) * 15).toFixed(1));
    const legalEarned = Number(((db.legalSources.length >= 10 ? 0.5 : 0.25) * 10).toFixed(1));
    const inspEarned = Number(
      ((safetyAccommCount > 0 ? verifiedSafetyAccomm / safetyAccommCount : 0) * 10).toFixed(1)
    );
    const dmgEarned = Number(
      ((compRecs.length > 0 && verifiedComp > 0 ? verifiedComp / compRecs.length : 0.15) * 10).toFixed(1)
    );
    const timeEarned = Number(((wIncidents.length > 0 ? datedInc / wIncidents.length : 0) * 5).toFixed(1));

    const totalScore = Math.min(
      100,
      Math.round(
        (evidenceEarned + propEarned + tktEarned + commEarned + legalEarned + inspEarned + dmgEarned + timeEarned) *
          10
      ) / 10
    );

    return {
      totalScore,
      disclaimer: 'Internal documentation completeness metric only — NOT a legal win-rate or liability prediction.',
      categories: [
        {
          key: 'evidence',
          label: 'Evidence Completeness',
          weight: 20,
          earned: evidenceEarned,
          pct: Math.round((evidenceEarned / 20) * 100),
          detail: `${hashedEvidence.length}/${evidence.length} employment evidence slots SHA-256 verified`,
        },
        {
          key: 'property',
          label: 'Employer Profile & Agreements',
          weight: 15,
          earned: propEarned,
          pct: Math.round((propEarned / 15) * 100),
          detail: `${verifiedDocs}/${docAnalyses.length} documents cited by page/section`,
        },
        {
          key: 'maintenance',
          label: 'Workplace Incident Register',
          weight: 15,
          earned: tktEarned,
          pct: Math.round((tktEarned / 15) * 100),
          detail: `${datedInc}/${wIncidents.length} 17-field incident records timestamped`,
        },
        {
          key: 'notifications',
          label: 'HR Communication Records',
          weight: 15,
          earned: commEarned,
          pct: Math.round((commEarned / 15) * 100),
          detail: `${datedHrComms}/${hrComms.length} HR notices logged`,
        },
        {
          key: 'legal',
          label: 'Verified Statutory & Policy References',
          weight: 10,
          earned: legalEarned,
          pct: Math.round((legalEarned / 10) * 100),
          detail: `Title VII / FLSA / ADA / OCRC baseline indexed · Executed contracts pending upload`,
        },
        {
          key: 'inspections',
          label: 'Safety & Accommodation Logs',
          weight: 10,
          earned: inspEarned,
          pct: Math.round((inspEarned / 10) * 100),
          detail: `${verifiedSafetyAccomm}/${safetyAccommCount} records dated`,
        },
        {
          key: 'damages',
          label: 'Compensation & Payroll Verification',
          weight: 10,
          earned: dmgEarned,
          pct: Math.round((dmgEarned / 10) * 100),
          detail: `${verifiedComp}/${compRecs.length} pay periods corroborated with pay stubs`,
        },
        {
          key: 'timeline',
          label: 'Chronology Consistency',
          weight: 5,
          earned: timeEarned,
          pct: Math.round((timeEarned / 5) * 100),
          detail: `${datedInc}/${wIncidents.length} employment chronology events verified`,
        },
      ],
    };
  }

  // 2. Property Condition Documentation (15%)
  const rooms = db.rooms;
  const verifiedRooms = rooms.filter((r) => !isNyv(r.dimensions) && r.checklistStatus === 'Verified').length;
  const deficiencies = db.deficiencies.filter((d) => d.caseId === caseId);
  const datedDeficiencies = deficiencies.filter((d) => !isNyv(d.dateFirstNoticed)).length;
  const floorPlanScore = db.floorPlan.isMeasured ? 0.3 : 0.1;
  const roomScore = rooms.length > 0 ? (verifiedRooms / rooms.length) * 0.35 : 0;
  const defScore = deficiencies.length > 0 ? (datedDeficiencies / deficiencies.length) * 0.35 : 0;
  const propRatio = Math.min(1, floorPlanScore + roomScore + defScore);
  const propEarned = Number((propRatio * 15).toFixed(1));

  // 3. Maintenance Request History (15%)
  const tickets = db.maintenanceRequests.filter((t) => t.caseId === caseId);
  const datedTickets = tickets.filter((t) => !isNyv(t.dateLogged)).length;
  const ticketEvidenceIds = new Set(tickets.map((t) => t.sourceEvidenceId));
  const hashedTicketFiles = evidence.filter((e) => ticketEvidenceIds.has(e.id) && !isNyv(e.sha256Hash)).length;
  const tktRatio =
    tickets.length > 0
      ? (datedTickets / tickets.length) * 0.6 + (hashedTicketFiles / Math.max(1, ticketEvidenceIds.size)) * 0.4
      : 0;
  const tktEarned = Number((tktRatio * 15).toFixed(1));

  // 4. Management Notification Records (15%)
  const comms = db.communications.filter((c) => c.caseId === caseId);
  const datedComms = comms.filter((c) => !isNyv(c.timestamp)).length;
  const noticeFile = evidence.find((e) => e.id === 'EVD-NTC-001');
  const noticeServed = noticeFile && !isNyv(noticeFile.sha256Hash) ? 0.4 : 0;
  const commRatio = comms.length > 0 ? (datedComms / comms.length) * 0.6 + noticeServed : noticeServed;
  const commEarned = Number((Math.min(1, commRatio) * 15).toFixed(1));

  // 5. Verified Legal References (10%)
  const activeReqs = db.legalRequirements.filter((r) => r.tier === 'VERIFIED_FACT' || r.linkedDeficiencyIds.length > 0);
  const lease = db.leases.find((l) => l.caseId === caseId);
  const leaseVerifiedBonus = lease && lease.uploadStatus === 'Uploaded & Verified' ? 0.5 : 0;
  const statutoryRatio = db.legalSources.length >= 5 && activeReqs.length >= 5 ? 0.5 : 0.25;
  const legalEarned = Number(((statutoryRatio + leaseVerifiedBonus) * 10).toFixed(1));

  // 6. Independent Inspection Findings (10%)
  const inspections = db.inspectionReports.filter((i) => i.caseId === caseId);
  const completedInsp = inspections.filter(
    (i) => !isNyv(i.verifiedFindings) && !isNyv(i.credentialNumber)
  ).length;
  const inspRatio = inspections.length > 0 ? completedInsp / inspections.length : 0;
  const inspEarned = Number((inspRatio * 10).toFixed(1));

  // 7. Documented Damages (Receipted) (10%)
  const damages = db.financialDamages.filter((f) => f.caseId === caseId);
  const receiptedDamages = damages.filter((f) => f.isReceiptedVerified && f.amount > 0).length;
  const dmgRatio =
    receiptedDamages > 0
      ? receiptedDamages / Math.max(1, damages.length)
      : db.baselineFinancialAuditedZero
      ? 0.25
      : 0;
  const dmgEarned = Number((dmgRatio * 10).toFixed(1));

  // 8. Timeline Consistency (5%)
  const events = db.incidents.filter((ev) => ev.caseId === caseId);
  const datedEvents = events.filter((ev) => !isNyv(ev.date)).length;
  const timeRatio = events.length > 0 ? datedEvents / events.length : 0;
  const timeEarned = Number((timeRatio * 5).toFixed(1));

  const totalScore = Math.min(
    100,
    Math.round(
      (evidenceEarned + propEarned + tktEarned + commEarned + legalEarned + inspEarned + dmgEarned + timeEarned) * 10
    ) / 10
  );

  return {
    totalScore,
    disclaimer: 'Internal documentation completeness metric only — NOT a legal win-rate or liability prediction.',
    categories: [
      {
        key: 'evidence',
        label: 'Evidence Completeness',
        weight: 20,
        earned: evidenceEarned,
        pct: Math.round((evidenceEarned / 20) * 100),
        detail: `${hashedEvidence.length}/${evidence.length} slots SHA-256 verified`,
      },
      {
        key: 'property',
        label: 'Property Condition Documentation',
        weight: 15,
        earned: propEarned,
        pct: Math.round((propEarned / 15) * 100),
        detail: `${verifiedRooms}/${rooms.length} rooms measured · ${datedDeficiencies}/${deficiencies.length} defects dated`,
      },
      {
        key: 'maintenance',
        label: 'Maintenance Request History',
        weight: 15,
        earned: tktEarned,
        pct: Math.round((tktEarned / 15) * 100),
        detail: `${datedTickets}/${tickets.length} portal tickets dated & archived`,
      },
      {
        key: 'notifications',
        label: 'Management Notification Records',
        weight: 15,
        earned: commEarned,
        pct: Math.round((commEarned / 15) * 100),
        detail: `${datedComms}/${comms.length} comms timestamped · Notice ${noticeServed > 0 ? 'Served' : 'Pending'}`,
      },
      {
        key: 'legal',
        label: 'Verified Legal References',
        weight: 10,
        earned: legalEarned,
        pct: Math.round((legalEarned / 10) * 100),
        detail: `O.R.C. / C.C.C. baseline verified · Lease ${lease?.uploadStatus === 'Uploaded & Verified' ? 'Uploaded' : 'NYV'}`,
      },
      {
        key: 'inspections',
        label: 'Independent Inspection Findings',
        weight: 10,
        earned: inspEarned,
        pct: Math.round((inspEarned / 10) * 100),
        detail: `${completedInsp}/${inspections.length} third-party inspection tracks completed`,
      },
      {
        key: 'damages',
        label: 'Documented Damages (Receipted)',
        weight: 10,
        earned: dmgEarned,
        pct: Math.round((dmgEarned / 10) * 100),
        detail: receiptedDamages > 0 ? `${receiptedDamages} receipted items` : 'Audited $0.00 baseline (awaiting receipts)',
      },
      {
        key: 'timeline',
        label: 'Timeline Consistency',
        weight: 5,
        earned: timeEarned,
        pct: Math.round((timeEarned / 5) * 100),
        detail: `${datedEvents}/${events.length} chronological events verified`,
      },
    ],
  };
}

export interface ContradictionAlert {
  id: string;
  severity: 'High' | 'Medium';
  title: string;
  description: string;
  entityRefs: string[];
}

export function detectContradictions(db: LexStratumDatabase): ContradictionAlert[] {
  const alerts: ContradictionAlert[] = [];

  // Check 1: Tickets marked Closed while linked deficiency remains Open / Unresolved
  db.maintenanceRequests.forEach((tkt) => {
    const def = db.deficiencies.find((d) => d.id === tkt.linkedDeficiencyId);
    if (
      def &&
      def.resolutionStatus === 'Open / Unresolved' &&
      (tkt.portalStatus.toLowerCase().includes('closed') || tkt.portalStatus.toLowerCase().includes('completed'))
    ) {
      alerts.push({
        id: `CONTRA-${tkt.id}`,
        severity: 'High',
        title: `Premature Closure Conflict: ${tkt.id} vs. ${def.id}`,
        description: `Portal ticket ${tkt.id} shows "${tkt.portalStatus}", while physical deficiency ${def.id} (${def.location}) remains "${def.resolutionStatus}".`,
        entityRefs: [tkt.id, def.id, tkt.sourceEvidenceId],
      });
    }
  });

  // Check 2: [TENANT-REQ] vs [MGMT-AGREED] variance
  const unagreedP1 = db.correctiveActions.filter(
    (c) => c.phaseTier === 'Immediate Safety (P1)' && c.agreementStatus === 'Tenant-Requested Only [TENANT-REQ]'
  );
  if (unagreedP1.length > 0) {
    alerts.push({
      id: 'CONTRA-CAP-P1',
      severity: 'High',
      title: `${unagreedP1.length} P1 Safety Actions Lack Written Management Agreement`,
      description: `Immediate safety corrective actions (${unagreedP1.map((c) => c.id).join(', ')}) remain [MGMT-AGREED: None Logged].`,
      entityRefs: unagreedP1.map((c) => c.id),
    });
  }

  // Check 3: Oral [REC] communications without written [DOC] corroboration
  const oralComms = db.communications.filter((c) => c.evidentiaryTag === '[REC]');
  oralComms.forEach((c) => {
    alerts.push({
      id: `CONTRA-${c.id}`,
      severity: 'Medium',
      title: `Uncorroborated Oral Recollection: ${c.id}`,
      description: `${c.medium} interaction (${c.counterparty}) is logged as [REC] and requires 24-hour written confirmation to transition to [DOC].`,
      entityRefs: [c.id, c.evidenceId],
    });
  });

  return alerts;
}

export interface NyvGapItem {
  id: string;
  module: string;
  label: string;
  entityId: string;
  priority: 'Critical' | 'Standard';
}

export function detectNyvGaps(db: LexStratumDatabase): NyvGapItem[] {
  const gaps: NyvGapItem[] = [];
  const isEmployment = db.activeCaseId === 'EMP-OH-COL-001';

  if (isEmployment) {
    const employer = db.employerProfiles[0];
    if (!employer || isNyv(employer.legalEntityName)) {
      gaps.push({
        id: 'GAP-EMP-ENTITY',
        module: 'Employment',
        label: 'Employer Legal Entity Name, Headcount Band & HR Contact',
        entityId: employer?.id || 'EMPR-001',
        priority: 'Critical',
      });
    }
    const nyvDocs = db.employmentDocAnalyses.filter((d) => isNyv(d.pageRef));
    if (nyvDocs.length > 0) {
      gaps.push({
        id: 'GAP-EMP-DOCS',
        module: 'Employment',
        label: `${nyvDocs.length} Employment Documents Pending Exact Page/Section Citation`,
        entityId: nyvDocs[0].id,
        priority: 'Critical',
      });
    }
    const nyvIncidents = db.workplaceIncidents.filter((w) => isNyv(w.dateTime));
    if (nyvIncidents.length > 0) {
      gaps.push({
        id: 'GAP-EMP-INC',
        module: 'Employment',
        label: `${nyvIncidents.length} Workplace Incidents Missing Verified Timestamp`,
        entityId: nyvIncidents[0].incidentId,
        priority: 'Standard',
      });
    }
    return gaps;
  }

  const lease = db.leases.find((l) => l.caseId === db.activeCaseId);
  if (!lease || lease.uploadStatus !== 'Uploaded & Verified') {
    gaps.push({
      id: 'GAP-LEASE',
      module: 'Evidence Center',
      label: 'Executed Lease Agreement & Rent Payment Ledger (EVD-LSE-001)',
      entityId: 'EVD-LSE-001',
      priority: 'Critical',
    });
  }

  const prop = db.properties.find((p) => p.caseId === db.activeCaseId);
  if (prop && isNyv(prop.streetAddress)) {
    gaps.push({
      id: 'GAP-PROP-ADDR',
      module: 'Case Manager',
      label: 'Subject Property Street Address, Unit # & Franklin County Parcel ID',
      entityId: prop.id,
      priority: 'Critical',
    });
  }

  const unhashedMedia = db.evidenceFiles.filter((e) => e.caseId === db.activeCaseId && isNyv(e.sha256Hash));
  if (unhashedMedia.length > 0) {
    gaps.push({
      id: 'GAP-EVD-HASH',
      module: 'Evidence Center',
      label: `${unhashedMedia.length} Evidence Slots Awaiting Primary File Upload & SHA-256 Hash`,
      entityId: unhashedMedia[0].id,
      priority: 'Critical',
    });
  }

  const pendingInspections = db.inspectionReports.filter((i) => isNyv(i.verifiedFindings));
  if (pendingInspections.length > 0) {
    gaps.push({
      id: 'GAP-INSP',
      module: 'Action Center',
      label: `${pendingInspections.length} Independent Inspection Tracks Pending Official Report`,
      entityId: pendingInspections[0].id,
      priority: 'Standard',
    });
  }

  const undatedDefs = db.deficiencies.filter((d) => isNyv(d.dateFirstNoticed));
  if (undatedDefs.length > 0) {
    gaps.push({
      id: 'GAP-DEF-DATES',
      module: 'Property Assessment',
      label: `${undatedDefs.length} Deficiencies Missing Verified First-Noticed Date`,
      entityId: undatedDefs[0].id,
      priority: 'Standard',
    });
  }

  return gaps;
}
