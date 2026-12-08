import { createSeedDatabase } from '../data/seedPortfolio';
import type { CaseTemplateCategory, LexStratumDatabase } from '../types/lexstratum';

const DB_NAME = 'lexstratum_slate_os_db';
const DB_VERSION = 1;
const STORE_NAME = 'portfolio_state';
const STATE_KEY = 'master_database_v1';
const LS_FALLBACK_KEY = 'lexstratum_master_database_v1';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function hydrateDatabaseDefaults(loaded: LexStratumDatabase): LexStratumDatabase {
  const seed = createSeedDatabase();
  const hasEmpCase = loaded.cases.some((c) => c.id === 'EMP-OH-COL-001');
  const existingTplCodes = new Set(loaded.documentTemplates.map((t) => t.code));
  const missingTpls = seed.documentTemplates.filter((t) => !existingTplCodes.has(t.code));
  const existingSrcIds = new Set(loaded.legalSources.map((s) => s.id));
  const missingSrcs = seed.legalSources.filter((s) => !existingSrcIds.has(s.id));

  return {
    ...seed,
    ...loaded,
    cases: hasEmpCase ? loaded.cases : [...loaded.cases, ...seed.cases.filter((c) => c.id === 'EMP-OH-COL-001')],
    documentTemplates: [...loaded.documentTemplates, ...missingTpls],
    legalSources: [...loaded.legalSources, ...missingSrcs],
    employerProfiles: loaded.employerProfiles?.length ? loaded.employerProfiles : seed.employerProfiles,
    employmentHistory: loaded.employmentHistory?.length ? loaded.employmentHistory : seed.employmentHistory,
    employmentDocAnalyses: loaded.employmentDocAnalyses?.length
      ? loaded.employmentDocAnalyses
      : seed.employmentDocAnalyses,
    workplaceIncidents: loaded.workplaceIncidents?.length ? loaded.workplaceIncidents : seed.workplaceIncidents,
    compensationRecords: loaded.compensationRecords?.length ? loaded.compensationRecords : seed.compensationRecords,
    workplaceSafetyRecords: loaded.workplaceSafetyRecords?.length
      ? loaded.workplaceSafetyRecords
      : seed.workplaceSafetyRecords,
    accommodationRequests: loaded.accommodationRequests?.length
      ? loaded.accommodationRequests
      : seed.accommodationRequests,
    governmentAgencies: loaded.governmentAgencies?.length ? loaded.governmentAgencies : seed.governmentAgencies,
    resolutionPathways: loaded.resolutionPathways?.length ? loaded.resolutionPathways : seed.resolutionPathways,
    slateConnectors: loaded.slateConnectors?.length ? loaded.slateConnectors : seed.slateConnectors,
    localAiRelay: loaded.localAiRelay || seed.localAiRelay,
    versionSnapshots: loaded.versionSnapshots?.length ? loaded.versionSnapshots : seed.versionSnapshots,
  };
}

export async function loadDatabase(): Promise<LexStratumDatabase> {
  try {
    const db = await openDb();
    const result = await new Promise<LexStratumDatabase | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(STATE_KEY);
      req.onsuccess = () => resolve(req.result as LexStratumDatabase | undefined);
      req.onerror = () => reject(req.error);
    });
    if (result && result.cases && result.cases.length > 0) {
      return hydrateDatabaseDefaults(result);
    }
  } catch {
    // Fallback to localStorage below
  }

  try {
    const raw = localStorage.getItem(LS_FALLBACK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LexStratumDatabase;
      if (parsed && parsed.cases && parsed.cases.length > 0) {
        return hydrateDatabaseDefaults(parsed);
      }
    }
  } catch {
    // Ignore parse error and re-seed
  }

  const seeded = createSeedDatabase();
  await saveDatabase(seeded);
  return seeded;
}

export async function saveDatabase(data: LexStratumDatabase): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(data, STATE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Fallback below
  }

  try {
    const lightweight: LexStratumDatabase = {
      ...data,
      evidenceFiles: data.evidenceFiles.map((e) => ({
        ...e,
        dataUrl: e.dataUrl && e.dataUrl.length < 60000 ? e.dataUrl : undefined,
      })),
    };
    localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(lightweight));
  } catch {
    // Ignore quota overflow in localStorage fallback
  }
}

export async function resetDatabaseToSeed(): Promise<LexStratumDatabase> {
  const seeded = createSeedDatabase();
  await saveDatabase(seeded);
  return seeded;
}

function sqlEscape(val: unknown): string {
  if (val === null || val === undefined) return 'NULL';
  const s = typeof val === 'string' ? val : JSON.stringify(val);
  return `'${s.replace(/'/g, "''")}'`;
}

export function generateSqliteSqlDump(db: LexStratumDatabase): string {
  const lines: string[] = [
    '-- LEXSTRATUM (XELIME / Slate OS) SQLite-Compatible Relational Export',
    `-- Generated: ${new Date().toISOString()}`,
    `-- Active Portfolio: ${db.activeCaseId}`,
    '',
    'BEGIN TRANSACTION;',
    '',
    'CREATE TABLE IF NOT EXISTS legal_cases (id TEXT PRIMARY KEY, portfolio_code TEXT, title TEXT, template_category TEXT, jurisdiction TEXT, custodian_name TEXT, revision TEXT, status TEXT, created_at TEXT);',
    'CREATE TABLE IF NOT EXISTS deficiencies (id TEXT PRIMARY KEY, case_id TEXT, room_id TEXT, location TEXT, system_category TEXT, date_first_noticed TEXT, description TEXT, severity_tier TEXT, evidentiary_tier TEXT, resolution_status TEXT);',
    'CREATE TABLE IF NOT EXISTS workplace_incidents (incident_id TEXT PRIMARY KEY, case_id TEXT, employer TEXT, date_time TEXT, location TEXT, category TEXT, description TEXT, distinction_classification TEXT, resolution_status TEXT);',
    'CREATE TABLE IF NOT EXISTS evidence_files (id TEXT PRIMARY KEY, case_id TEXT, evidence_type TEXT, title TEXT, capture_timestamp TEXT, original_filename TEXT, copy_type TEXT, sha256_hash TEXT, exif_verified INTEGER, confidentiality TEXT);',
    'CREATE TABLE IF NOT EXISTS maintenance_requests (id TEXT PRIMARY KEY, case_id TEXT, date_logged TEXT, channel TEXT, linked_deficiency_id TEXT, reported_summary TEXT, portal_status TEXT, source_evidence_id TEXT);',
    'CREATE TABLE IF NOT EXISTS communications (id TEXT PRIMARY KEY, case_id TEXT, timestamp TEXT, direction TEXT, medium TEXT, counterparty TEXT, factual_record TEXT, written_commitment TEXT, evidence_id TEXT);',
    'CREATE TABLE IF NOT EXISTS corrective_actions (id TEXT PRIMARY KEY, case_id TEXT, phase_tier TEXT, deficiency_id TEXT, required_professional TEXT, tenant_requested_scope TEXT, management_agreed_scope TEXT, closure_status TEXT);',
    'CREATE TABLE IF NOT EXISTS financial_damages (id TEXT PRIMARY KEY, case_id TEXT, category_code TEXT, incurred_date TEXT, description TEXT, amount REAL, receipt_evidence_id TEXT, is_receipted_verified INTEGER);',
    'CREATE TABLE IF NOT EXISTS audit_logs (id TEXT PRIMARY KEY, case_id TEXT, timestamp TEXT, actor TEXT, governance_tier TEXT, action TEXT, target_entity_id TEXT, details TEXT);',
    '',
  ];

  db.cases.forEach((c) => {
    lines.push(
      `INSERT INTO legal_cases VALUES (${sqlEscape(c.id)}, ${sqlEscape(c.portfolioCode)}, ${sqlEscape(c.title)}, ${sqlEscape(c.templateCategory)}, ${sqlEscape(c.jurisdiction)}, ${sqlEscape(c.custodianName)}, ${sqlEscape(c.revision)}, ${sqlEscape(c.status)}, ${sqlEscape(c.createdAt)});`
    );
  });

  db.deficiencies.forEach((d) => {
    lines.push(
      `INSERT INTO deficiencies VALUES (${sqlEscape(d.id)}, ${sqlEscape(d.caseId)}, ${sqlEscape(d.roomId)}, ${sqlEscape(d.location)}, ${sqlEscape(d.systemCategory)}, ${sqlEscape(d.dateFirstNoticed)}, ${sqlEscape(d.description)}, ${sqlEscape(d.severityTier)}, ${sqlEscape(d.tier)}, ${sqlEscape(d.resolutionStatus)});`
    );
  });

  db.workplaceIncidents.forEach((wi) => {
    lines.push(
      `INSERT INTO workplace_incidents VALUES (${sqlEscape(wi.incidentId)}, ${sqlEscape(wi.caseId)}, ${sqlEscape(wi.employer)}, ${sqlEscape(wi.dateTime)}, ${sqlEscape(wi.location)}, ${sqlEscape(wi.incidentCategory)}, ${sqlEscape(wi.description)}, ${sqlEscape(wi.distinctionClassification)}, ${sqlEscape(wi.resolutionStatus)});`
    );
  });

  db.evidenceFiles.forEach((e) => {
    lines.push(
      `INSERT INTO evidence_files VALUES (${sqlEscape(e.id)}, ${sqlEscape(e.caseId)}, ${sqlEscape(e.evidenceType)}, ${sqlEscape(e.title)}, ${sqlEscape(e.captureTimestamp)}, ${sqlEscape(e.originalFilename)}, ${sqlEscape(e.copyType)}, ${sqlEscape(e.sha256Hash)}, ${e.exifVerified ? 1 : 0}, ${sqlEscape(e.confidentiality)});`
    );
  });

  db.maintenanceRequests.forEach((m) => {
    lines.push(
      `INSERT INTO maintenance_requests VALUES (${sqlEscape(m.id)}, ${sqlEscape(m.caseId)}, ${sqlEscape(m.dateLogged)}, ${sqlEscape(m.channel)}, ${sqlEscape(m.linkedDeficiencyId)}, ${sqlEscape(m.reportedSummary)}, ${sqlEscape(m.portalStatus)}, ${sqlEscape(m.sourceEvidenceId)});`
    );
  });

  db.communications.forEach((c) => {
    lines.push(
      `INSERT INTO communications VALUES (${sqlEscape(c.id)}, ${sqlEscape(c.caseId)}, ${sqlEscape(c.timestamp)}, ${sqlEscape(c.direction)}, ${sqlEscape(c.medium)}, ${sqlEscape(c.counterparty)}, ${sqlEscape(c.factualRecord)}, ${sqlEscape(c.writtenCommitment)}, ${sqlEscape(c.evidenceId)});`
    );
  });

  db.correctiveActions.forEach((ca) => {
    lines.push(
      `INSERT INTO corrective_actions VALUES (${sqlEscape(ca.id)}, ${sqlEscape(ca.caseId)}, ${sqlEscape(ca.phaseTier)}, ${sqlEscape(ca.deficiencyId)}, ${sqlEscape(ca.requiredProfessional)}, ${sqlEscape(ca.tenantRequestedScope)}, ${sqlEscape(ca.managementAgreedScope)}, ${sqlEscape(ca.closureStatus)});`
    );
  });

  db.financialDamages.forEach((fd) => {
    lines.push(
      `INSERT INTO financial_damages VALUES (${sqlEscape(fd.id)}, ${sqlEscape(fd.caseId)}, ${sqlEscape(fd.categoryCode)}, ${sqlEscape(fd.incurredDate)}, ${sqlEscape(fd.description)}, ${fd.amount}, ${sqlEscape(fd.receiptEvidenceId)}, ${fd.isReceiptedVerified ? 1 : 0});`
    );
  });

  db.auditLogs.forEach((al) => {
    lines.push(
      `INSERT INTO audit_logs VALUES (${sqlEscape(al.id)}, ${sqlEscape(al.caseId)}, ${sqlEscape(al.timestamp)}, ${sqlEscape(al.actor)}, ${sqlEscape(al.governanceTier)}, ${sqlEscape(al.action)}, ${sqlEscape(al.targetEntityId)}, ${sqlEscape(al.details)});`
    );
  });

  lines.push('', 'COMMIT;');
  return lines.join('\n');
}

export const CASE_TEMPLATE_CATALOG: Array<{
  category: CaseTemplateCategory;
  codePrefix: string;
  description: string;
  defaultStatutes: string;
}> = [
  {
    category: 'Tenant & Housing Law',
    codePrefix: 'AMLEP',
    description: 'Maintenance, habitability, housing code enforcement, rent escrow, and lease disputes.',
    defaultStatutes: 'O.R.C. Ch. 5321 · Columbus City Codes Title 45 & 23 · Ohio Fire Code',
  },
  {
    category: 'Employment Law',
    codePrefix: 'EMP',
    description: 'Termination, compensation, employment agreements, and workplace rights.',
    defaultStatutes: 'Title VII · FLSA · O.R.C. Ch. 4112 · O.R.C. Ch. 4111',
  },
  {
    category: 'Human Resources',
    codePrefix: 'HR',
    description: 'HR complaints, employee handbooks, policies, performance reviews, and disciplinary actions.',
    defaultStatutes: 'Internal Policy · Written Agreements · NLRA § 7',
  },
  {
    category: 'Labor Law',
    codePrefix: 'LAB',
    description: 'Working conditions, overtime, off-the-clock hours, and protected concerted activities.',
    defaultStatutes: 'FLSA (29 U.S.C. § 201) · NLRA (29 U.S.C. § 157) · O.R.C. Ch. 4111',
  },
  {
    category: 'Workplace Safety',
    codePrefix: 'OSH',
    description: 'Unsafe workplace conditions, hazard observations, injuries, and safety complaints.',
    defaultStatutes: 'OSH Act (29 U.S.C. § 654 / § 660(c)) · Ohio BWC (O.R.C. Ch. 4123)',
  },
  {
    category: 'Disability & Accommodations',
    codePrefix: 'ADA',
    description: 'Reasonable accommodation requests, interactive process logs, and accessibility concerns.',
    defaultStatutes: 'ADA (42 U.S.C. § 12112) · O.R.C. § 4112.02 · FMLA',
  },
  {
    category: 'Discrimination & Retaliation',
    codePrefix: 'DSC',
    description: 'Protected-class treatment documentation, adverse action chronology, and retaliation tracking.',
    defaultStatutes: 'Title VII · ADEA · O.R.C. § 4112.02(I)',
  },
  {
    category: 'Consumer Protection',
    codePrefix: 'CRP',
    description: 'Refunds, defective products, warranty breaches, and misleading business practices.',
    defaultStatutes: 'O.R.C. Ch. 1345 (Ohio CSPA) · FTC Magnuson-Moss Act',
  },
  {
    category: 'Contract Law',
    codePrefix: 'CTR',
    description: 'Clause-by-clause agreement review, performance obligations, and breach cure notices.',
    defaultStatutes: 'Ohio UCC (O.R.C. Ch. 1302) · Common Law Contract',
  },
  {
    category: 'Personal Injury',
    codePrefix: 'PINJ',
    description: 'Incident chronology, hazard evidence, witness statements, and receipted expense ledger.',
    defaultStatutes: 'Premises Liability · O.R.C. § 2305.10',
  },
  {
    category: 'Financial & Billing Disputes',
    codePrefix: 'FIN',
    description: 'Incorrect charges, statement audits, payment disputes, and reimbursement requests.',
    defaultStatutes: 'FCBA · FDCPA · TILA',
  },
  {
    category: 'Small Claims',
    codePrefix: 'SMC',
    description: 'Condensed exhibit binder, receipted ledger, and Small Claims demand workflow.',
    defaultStatutes: 'O.R.C. Ch. 1925 (Ohio Small Claims Court)',
  },
  {
    category: 'Business Law',
    codePrefix: 'BUS',
    description: 'Business agreements, operating responsibilities, vendor compliance, and licensing.',
    defaultStatutes: 'O.R.C. Ch. 1706 · OSHA · Municipal Licensing',
  },
  {
    category: 'Personal Property',
    codePrefix: 'PPR',
    description: 'Actual cash value (ACV) inventory, chain of custody, and bailment/damage records.',
    defaultStatutes: 'Tort Property Damage · Bailment Standards',
  },
];
