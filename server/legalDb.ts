import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

const DB_PATH = path.resolve(process.cwd(), 'lexstratum_knowledge.db');
const db = new Database(DB_PATH);

// Enable WAL mode for high concurrency
db.pragma('journal_mode = WAL');

export function initLegalDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS sources (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT,
      access_condition TEXT,
      status TEXT,
      last_sync TEXT,
      next_check TEXT,
      records_count INTEGER,
      storage_mb REAL,
      url TEXT
    );

    CREATE TABLE IF NOT EXISTS apis (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      endpoint TEXT NOT NULL,
      auth_type TEXT,
      rate_limit TEXT,
      status TEXT,
      cost TEXT
    );

    CREATE TABLE IF NOT EXISTS download_queue (
      id TEXT PRIMARY KEY,
      source_id TEXT,
      dataset_name TEXT,
      status TEXT,
      progress REAL,
      file_size TEXT,
      error_message TEXT,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS raw_files (
      id TEXT PRIMARY KEY,
      source_id TEXT,
      filename TEXT,
      mime_type TEXT,
      file_size_bytes INTEGER,
      sha256_hash TEXT,
      storage_path TEXT,
      downloaded_at TEXT
    );

    CREATE TABLE IF NOT EXISTS legal_records (
      id TEXT PRIMARY KEY,
      citation TEXT NOT NULL,
      legal_title TEXT NOT NULL,
      full_text TEXT NOT NULL,
      jurisdiction TEXT NOT NULL,
      authority_type TEXT NOT NULL,
      practice_area TEXT NOT NULL,
      source_url TEXT,
      effective_date TEXT,
      retrieval_date TEXT,
      verification_date TEXT,
      revision_number TEXT,
      content_hash TEXT,
      related_citations TEXT,
      source_authority_classification TEXT,
      import_status TEXT,
      applicability_limitations TEXT
    );

    CREATE VIRTUAL TABLE IF NOT EXISTS legal_records_fts USING fts5(
      record_id,
      citation,
      legal_title,
      full_text,
      jurisdiction,
      authority_type,
      practice_area
    );

    CREATE TABLE IF NOT EXISTS legal_embeddings (
      id TEXT PRIMARY KEY,
      record_id TEXT,
      embedding_json TEXT,
      model_name TEXT
    );

    CREATE TABLE IF NOT EXISTS legal_relationships (
      id TEXT PRIMARY KEY,
      source_record_id TEXT,
      target_citation TEXT,
      relation_type TEXT
    );

    CREATE TABLE IF NOT EXISTS ingestion_diagnostics (
      metric_key TEXT PRIMARY KEY,
      metric_value TEXT,
      updated_at TEXT
    );
  `);

  // Seed default sources if empty
  const sourceCount = db.prepare('SELECT COUNT(*) as count FROM sources').get() as { count: number };
  if (sourceCount.count === 0) {
    seedInitialSources();
  }

  // Seed default legal records if empty
  const recordCount = db.prepare('SELECT COUNT(*) as count FROM legal_records').get() as { count: number };
  if (recordCount.count === 0) {
    seedInitialLegalKnowledge();
  }
}

function seedInitialSources() {
  const insertSource = db.prepare(`
    INSERT INTO sources (id, name, category, description, access_condition, status, last_sync, next_check, records_count, storage_mb, url)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const sources = [
    ['SRC-USC', 'United States Code XML Downloads', 'Federal Statutory', 'Bulk XML downloads of Title 8, Title 29, Title 42, etc.', 'Public Free', 'Connected', '2026-12-07 14:00', '2026-12-14 00:00', 1420, 48.2, 'https://uscode.house.gov/download/download.shtml'],
    ['SRC-GOVINFO', 'GovInfo Bulk Data (GPO)', 'Federal Statutory & Regulatory', 'Official GPO bulk data repositories for US Code & CFR', 'Public Free', 'Connected', '2026-12-07 12:30', '2026-12-14 00:00', 3850, 115.4, 'https://www.govinfo.gov/bulkdata'],
    ['SRC-ECFR', 'Electronic Code of Federal Regulations', 'Federal Regulatory', 'Up-to-date XML CFR titles (Title 8 Aliens, Title 29 Labor)', 'Public Free', 'Connected', '2026-12-07 15:00', '2026-12-08 06:00', 2190, 64.0, 'https://www.ecfr.gov/'],
    ['SRC-FEDREG', 'Federal Register API', 'Federal Regulatory', 'Daily federal register rules, proposed rules, and notices', 'Public API (Free)', 'Connected', '2026-12-07 15:10', '2026-12-08 00:00', 940, 22.1, 'https://www.federalregister.gov/api/v1'],
    ['SRC-ORC', 'Ohio Revised Code (O.R.C.)', 'State Statutory', 'Ohio statutes including Chapter 5321 (Tenant-Landlord) & 4112 (Civil Rights)', 'Public Free', 'Connected', '2026-12-07 11:00', '2026-12-14 00:00', 820, 29.5, 'https://codes.ohio.gov/ohio-revised-code'],
    ['SRC-OAC', 'Ohio Administrative Code (O.A.C.)', 'State Regulatory', 'State agency rules and civil rights regulations', 'Public Free', 'Connected', '2026-12-07 11:15', '2026-12-14 00:00', 610, 18.9, 'https://codes.ohio.gov/ohio-administrative-code'],
    ['SRC-COL', 'Columbus Municipal Code & Code Enforcement', 'Municipal', 'Columbus Title 45 Housing Code & ArcGIS code enforcement data', 'Public Free', 'Connected', '2026-12-07 10:00', '2026-12-14 00:00', 450, 14.2, 'https://library.municode.com/oh/columbus'],
    ['SRC-DOL', 'Department of Labor Open Data Portal', 'Federal Agency', 'Wage and Hour Division (WHD), OSHA, and BLS datasets', 'Public Free', 'Connected', '2026-12-07 09:00', '2026-12-14 00:00', 1280, 52.0, 'https://www.dol.gov/agencies/eta/open-data'],
    ['SRC-OSHA', 'OSHA Enforcement Data', 'Federal Agency', 'Inspection records, citations, and industrial hygiene logs', 'Public Free', 'Connected', '2026-12-07 09:15', '2026-12-14 00:00', 730, 31.8, 'https://www.osha.gov/enforcement/data'],
    ['SRC-EEOC', 'EEOC Public Datasets', 'Federal Agency', 'Charge statistics, guidelines, and public enforcement metrics', 'Public Free', 'Connected', '2026-12-07 08:30', '2026-12-14 00:00', 310, 11.2, 'https://www.eeoc.gov/data'],
    ['SRC-USCIS', 'USCIS Policy Manual & Forms', 'Federal Agency', 'Immigration policy guidance, operational manuals, and forms', 'Public Free', 'Connected', '2026-12-07 13:00', '2026-12-14 00:00', 540, 45.6, 'https://www.uscis.gov/policy-manual'],
    ['SRC-EOIR', 'EOIR Legal Resources & Pro Bono Directory', 'Administrative Tribunal', 'Immigration court practice manual, precedent decisions, and pro bono lists', 'Public Free', 'Connected', '2026-12-07 12:00', '2026-12-14 00:00', 420, 19.4, 'https://www.justice.gov/eoir'],
    ['SRC-CL', 'CourtListener Bulk Legal Data', 'Judicial', 'Federal appellate and Supreme Court opinions, Ohio court opinions', 'Public Free', 'Connected', '2026-12-07 08:00', '2026-12-14 00:00', 5120, 184.5, 'https://www.courtlistener.com/api/']
  ];

  for (const s of sources) {
    insertSource.run(...s);
  }

  // Seed APIs
  const insertApi = db.prepare(`
    INSERT INTO apis (id, name, endpoint, auth_type, rate_limit, status, cost)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const apis = [
    ['API-FEDREG', 'Federal Register API', 'https://www.federalregister.gov/api/v1', 'None (Open)', '100 req / min', 'Active', '$0.00 (Free)'],
    ['API-COURTLISTENER', 'CourtListener REST API', 'https://www.courtlistener.com/api/rest/v4/', 'Token (Free Public)', '5000 req / day', 'Active', '$0.00 (Free)'],
    ['API-ARCGIS', 'Columbus ArcGIS Code Enforcement', 'https://services.arcgis.com/', 'None (Open)', 'Unlimited', 'Active', '$0.00 (Free)'],
    ['API-DOL', 'DOL Open Data API', 'https://data.dol.gov/api/v1/', 'API Key (Free)', '1000 req / hr', 'Active', '$0.00 (Free)']
  ];
  for (const a of apis) {
    insertApi.run(...a);
  }
}

function seedInitialLegalKnowledge() {
  const insertRecord = db.prepare(`
    INSERT INTO legal_records (
      id, citation, legal_title, full_text, jurisdiction, authority_type, practice_area,
      source_url, effective_date, retrieval_date, verification_date, revision_number,
      content_hash, related_citations, source_authority_classification, import_status, applicability_limitations
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertFts = db.prepare(`
    INSERT INTO legal_records_fts (record_id, citation, legal_title, full_text, jurisdiction, authority_type, practice_area)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const records = [
    [
      'REC-ORC-5321-04',
      'O.R.C. § 5321.04',
      'Landlord Obligations — Tenant & Housing Law',
      '(A) A landlord shall: (1) Comply with the requirements of all applicable housing, building, health, and safety codes materially affecting health and safety; (2) Make all repairs and do whatever is necessary to put and keep the premises in a fit and habitable condition; (3) Keep all common areas of the premises in a safe and sanitary condition; (4) Maintain in good and safe working order and condition all electrical, plumbing, sanitary, heating, ventilating, and air conditioning fixtures and appliances, supplied or required to be supplied by him; (5) When supplied by the landlord, provide and maintain appropriate receptacles for the removal of ashes, garbage, rubbish, and other waste incidental to the occupancy of dwelling units, and arrange for their removal; (6) Supply running water and reasonable amounts of hot water and heat at all times, except where the building that includes the dwelling unit is not required by law to be equipped for that purpose, or the heat or hot water is generated by an installation which is under the exclusive control of the tenant and supplied by a direct public utility connection.',
      'State of Ohio',
      'Statute',
      'Tenant & Housing Law',
      'https://codes.ohio.gov/ohio-revised-code/section-5321.04',
      '1974-11-04',
      '2026-12-07',
      '2026-12-07',
      'Rev. 2026-Q4',
      crypto.createHash('sha256').update('ORC 5321.04 text').digest('hex'),
      'O.R.C. § 5321.07; Columbus City Code § 4509.01',
      'Primary Statutory Authority',
      'Imported & Verified',
      'Applies to residential rental agreements in Ohio. Excludes hospital/hotel/transient accommodations under R.C. 5321.01.'
    ],
    [
      'REC-ORC-5321-07',
      'O.R.C. § 5321.07',
      'Tenant Action for Remedy — Notice Requirement',
      '(A) If a landlord fails to fulfill any obligation imposed by section 5321.04 of the Revised Code, other than nonpayment of rent, or any obligation imposed by the rental agreement, the tenant may give notice in writing to the landlord, specifying the acts, omissions, or code violations that constitute noncompliance. Such notice shall be sent to the person or place where rent is normally paid. (B) If the landlord fails to remedy the condition within a reasonable time, or within thirty days after receipt of the notice, whichever is sooner, and if the tenant is current in rent, the tenant may deposit rent with the clerk of the municipal or county court having jurisdiction, or institute an action in court.',
      'State of Ohio',
      'Statute',
      'Tenant & Housing Law',
      'https://codes.ohio.gov/ohio-revised-code/section-5321.07',
      '1974-11-04',
      '2026-12-07',
      '2026-12-07',
      'Rev. 2026-Q4',
      crypto.createHash('sha256').update('ORC 5321.07 text').digest('hex'),
      'O.R.C. § 5321.04; O.R.C. § 5321.08',
      'Primary Statutory Authority',
      'Imported & Verified',
      'Tenant must be current on rent payments and provide written notice to landlord or authorized agent.'
    ],
    [
      'REC-CCC-4525-01',
      'Columbus City Code § 4525.01',
      'Habitability & Maintenance Standards',
      'Every residential building and dwelling unit used or intended to be used for living, sleeping, cooking, or dining purposes shall comply with the minimum standards of structural integrity, weather-tightness, sanitation, plumbing, and electrical safety set forth in Columbus City Codes Title 45. Failure to maintain weather-tight roofs, unbroken windows, operative heating facilities, and sanitary plumbing constitutes a code violation and public nuisance.',
      'City of Columbus, Ohio',
      'Municipal Ordinance',
      'Tenant & Housing Law',
      'https://library.municode.com/oh/columbus/codes/code_of_ordinances',
      '2022-01-15',
      '2026-12-07',
      '2026-12-07',
      'Rev. 2026-Q4',
      crypto.createHash('sha256').update('CCC 4525.01 text').digest('hex'),
      'O.R.C. § 5321.04; Columbus City Code Title 23',
      'Primary Municipal Ordinance',
      'Imported & Verified',
      'Applies within corporate limits of the City of Columbus, Ohio.'
    ],
    [
      'REC-FLSA-201',
      '29 U.S.C. § 201 et seq.',
      'Fair Labor Standards Act (FLSA) — Minimum Wage & Overtime',
      'Except as otherwise provided in this section, no employer shall employ any of his employees who in any workweek is engaged in commerce or in the production of goods for commerce, or is employed in an enterprise engaged in commerce or in the production of goods for commerce, for a workweek longer than forty hours unless such employee receives compensation for his employment in excess of the hours above specified at a rate not less than one and one-half times the regular rate at which he is employed.',
      'Federal (United States)',
      'Statute',
      'Labor Law',
      'https://www.dol.gov/agencies/whd/flsa',
      '1938-06-25',
      '2026-12-07',
      '2026-12-07',
      'Rev. 2026-Q4',
      crypto.createHash('sha256').update('FLSA 201 text').digest('hex'),
      '29 CFR Part 541; 29 U.S.C. § 207',
      'Primary Federal Statute',
      'Imported & Verified',
      'Applies to covered enterprises and employees engaged in interstate commerce.'
    ],
    [
      'REC-INA-274A',
      '8 U.S.C. § 1324a',
      'Immigration Reform and Control Act (IRCA) — Employment Verification (Form I-9)',
      '(a) Making employment illegal. (1) In general. It is unlawful for a person or other entity to hire, or to recruit or refer for a fee, for employment in the United States an alien knowing the alien is an unauthorized alien... (b) Employment verification system. The requirements referred to in paragraphs (1)(B) and (3) of subsection (a) are, in the case of a hiring, recruiting, or referring for employment of an individual, the requirements of attestation through Form I-9 examination of identity and employment authorization documents.',
      'Federal (United States)',
      'Statute',
      'Employment Law',
      'https://www.uscis.gov/i-9',
      '1986-11-06',
      '2026-12-07',
      '2026-12-07',
      'Rev. 2026-Q4',
      crypto.createHash('sha256').update('INA 274A text').digest('hex'),
      '8 CFR § 274a.2; USCIS Policy Manual Vol. 11',
      'Primary Federal Immigration Statute',
      'Imported & Verified',
      'Mandatory for all employers hiring individuals for employment in the United States.'
    ],
    [
      'REC-TITLEVII-703',
      '42 U.S.C. § 2000e-2',
      'Title VII of the Civil Rights Act of 1964 — Unlawful Employment Practices',
      '(a) Employer practices. It shall be an unlawful employment practice for an employer — (1) to fail or refuse to hire or to discharge any individual, or otherwise to discriminate against any individual with respect to his compensation, terms, conditions, or privileges of employment, because of such individual\'s race, color, religion, sex, or national origin; or (2) to limit, segregate, or classify his employees or applicants for employment in any way which would deprive or tend to deprive any individual of employment opportunities or otherwise adversely affect his status as an employee, because of such individual\'s race, color, religion, sex, or national origin.',
      'Federal (United States)',
      'Statute',
      'Discrimination & Retaliation',
      'https://www.eeoc.gov/statutes/title-vii-civil-rights-act-1964',
      '1964-07-02',
      '2026-12-07',
      '2026-12-07',
      'Rev. 2026-Q4',
      crypto.createHash('sha256').update('Title VII 703 text').digest('hex'),
      'O.R.C. § 4112.02; 29 CFR Part 1604',
      'Primary Federal Civil Rights Statute',
      'Imported & Verified',
      'Applies to employers with 15 or more employees engaged in an industry affecting commerce.'
    ]
  ];

  for (const r of records) {
    insertRecord.run(...r);
    insertFts.run(r[0], r[1], r[2], r[3], r[4], r[5], r[6]);
  }
}

export function getDatabase() {
  return db;
}
