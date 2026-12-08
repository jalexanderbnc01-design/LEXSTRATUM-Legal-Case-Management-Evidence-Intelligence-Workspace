import type { DocumentTemplate, LexStratumDatabase } from '../types/lexstratum';
import { isNyv } from './readinessIndex';

export interface CompiledTemplateOutput {
  markdown: string;
  missingNyvFields: string[];
}

export function compileDocumentTemplate(template: DocumentTemplate, db: LexStratumDatabase): CompiledTemplateOutput {
  const activeCase = db.cases.find((c) => c.id === db.activeCaseId) || db.cases[0];
  const property = db.properties.find((p) => p.caseId === activeCase.id) || db.properties[0];
  const lease = db.leases.find((l) => l.caseId === activeCase.id) || db.leases[0];
  const landlord = db.parties.find((p) => p.role === 'Landlord / Owner');
  const mgmt = db.parties.find((p) => p.role === 'Property Management');
  const agent = db.parties.find((p) => p.role === 'Statutory Agent');
  const employer = db.employerProfiles[0];

  const isEmployment = template.domain === 'Employment' || template.code.startsWith('EMP-');

  const missing: string[] = [];
  if (isEmployment) {
    if (isNyv(employer?.legalEntityName)) missing.push('Employer Legal Entity Name');
    if (isNyv(employer?.workplaceAddress)) missing.push('Workplace Street Address');
    if (db.workplaceIncidents.every((w) => isNyv(w.dateTime))) missing.push('Verified Workplace Incident Timestamps');
    if (db.employmentDocAnalyses.every((d) => isNyv(d.pageRef))) missing.push('Executed Agreement / Offer Letter Citations');
  } else {
    if (isNyv(property?.streetAddress)) missing.push('Property Street Address & Unit #');
    if (isNyv(landlord?.name)) missing.push('Titled Property Owner of Record');
    if (isNyv(agent?.address)) missing.push('Statutory Notice Agent Address (O.R.C. § 5321.18)');
    if (lease?.uploadStatus !== 'Uploaded & Verified') missing.push('Executed Lease Agreement (EVD-LSE-001)');
  }

  const hashedCount = db.evidenceFiles.filter((e) => !isNyv(e.sha256Hash)).length;
  if (hashedCount === 0) missing.push('Primary Digital Evidence Files (SHA-256 Verified)');

  const totalVerifiedDamages = db.financialDamages
    .filter((f) => f.isReceiptedVerified)
    .reduce((sum, f) => sum + f.amount, 0);

  const lines: string[] = [
    `# ${template.title.toUpperCase()}`,
    `**Document ID:** ${template.code} | **Revision:** ${template.revision} | **Status:** ${template.reviewStatus}${template.needsRevision ? ' (NEEDS REVISION)' : ''}`,
    `**Platform:** LEXSTRATUM by XELIME (Slate Integrated) | **Confidentiality:** ${template.confidentiality}`,
    `**Custodian:** ${activeCase.custodianName} | **Jurisdiction:** ${activeCase.jurisdiction}, ${activeCase.county}, ${activeCase.state}`,
    isEmployment
      ? `**Employer Entity:** ${employer?.legalEntityName || '[NYV]'} | **Headcount Band:** ${employer?.employeeCountBand || '[NYV]'}`
      : `**Subject Property:** ${property?.streetAddress || '[NYV]'} (Unit: ${property?.unitNumber || '[NYV]'})`,
    '',
    '---',
    '',
    '> **MANDATORY EVIDENTIARY & AUTHORIZATION NOTICE:** Verified facts, user allegations, potential legal issues, and matters requiring professional verification are strictly segregated. Zero unverified facts, dates, quotes, or dollar amounts have been fabricated. Do not include unauthorized proprietary third-party employer trade secrets.',
    '',
  ];

  if (isEmployment) {
    if (template.code === 'EMP-001' || template.code === 'EMP-002') {
      lines.push(
        '## EMPLOYER PROFILE & EMPLOYMENT HISTORY',
        `- **Legal Entity:** ${employer?.legalEntityName || '[NYV]'}`,
        `- **Worksite:** ${employer?.workplaceAddress || '[NYV]'}`,
        `- **HR Contact:** ${employer?.hrContactName || '[NYV]'} (${employer?.hrContactEmail || '[NYV]'})`,
        '',
        '| Record ID | Role Title | Classification | Start Date | End Date | Compensation Basis |',
        '| --- | --- | --- | --- | --- | --- |',
        ...db.employmentHistory.map(
          (h) => `| ${h.id} | ${h.roleTitle} | ${h.classification} | ${h.startDate} | ${h.endDate} | ${h.compensationBasis} |`
        )
      );
    } else if (['EMP-003', 'EMP-004', 'EMP-005', 'EMP-006'].includes(template.code)) {
      lines.push(
        '## EMPLOYMENT AGREEMENT & POLICY CITATION MATRIX',
        '| Doc ID | Type | Title | Page | Paragraph / Section | Legal Distinction | Counsel Question |',
        '| --- | --- | --- | --- | --- | --- | --- |',
        ...db.employmentDocAnalyses.map(
          (d) =>
            `| ${d.id} | ${d.docType} | ${d.documentTitle} | ${d.pageRef} | ${d.paragraphSectionRef} | ${d.classification} | ${d.counselQuestion} |`
        )
      );
    } else if (['EMP-007', 'EMP-008', 'EMP-011', 'EMP-019', 'EMP-020', 'EMP-021', 'EMP-022'].includes(template.code)) {
      lines.push(
        '## STRUCTURED WORKPLACE INCIDENT & CHRONOLOGY REGISTER (17-FIELD SCHEMA)',
        ...db.workplaceIncidents.flatMap((wi) => [
          `### ${wi.incidentId} — ${wi.incidentCategory.toUpperCase()} (${wi.distinctionClassification})`,
          `- **Employer:** ${wi.employer} | **Date/Time:** ${wi.dateTime} | **Location:** ${wi.location}`,
          `- **Participants:** ${wi.participants} | **Witnesses:** ${wi.witnesses}`,
          `- **Factual Description:** ${wi.description}`,
          `- **Company Policy:** ${wi.companyPolicy} | **Legal Reference:** ${wi.legalReference}`,
          `- **Reported to HR:** ${wi.reportedToHr} | **Employer Response:** ${wi.employerResponse}`,
          `- **Personal Impact:** ${wi.personalImpact} | **Financial Impact:** ${wi.financialImpact}`,
          `- **Evidence Ref:** ${wi.evidence} | **Status:** ${wi.resolutionStatus}`,
          '',
        ])
      );
    } else if (['EMP-014', 'EMP-015', 'EMP-023'].includes(template.code)) {
      lines.push(
        '## COMPENSATION, OVERTIME & FINANCIAL LOSS REGISTER',
        '| ID | Pay Period | Scheduled Hrs | Actual Hrs | Overtime | Expected Gross | Paid Gross | Discrepancy |',
        '| --- | --- | --- | --- | --- | --- | --- | --- |',
        ...db.compensationRecords.map(
          (c) =>
            `| ${c.id} | ${c.payPeriod} | ${c.scheduledHours} | ${c.actualHoursWorked} | ${c.overtimeHours} | $${c.expectedGross.toFixed(2)} | $${c.paidGross.toFixed(2)} | $${c.discrepancyAmount.toFixed(2)} |`
        )
      );
    } else if (template.code === 'EMP-016') {
      lines.push(
        '## WORKPLACE SAFETY OBSERVATION REGISTER',
        ...db.workplaceSafetyRecords.map(
          (s) =>
            `- **${s.id} (${s.hazardTitle}):** Observed ${s.dateObserved} at ${s.location}. OSHA Ref: ${s.oshaReference}. Specialist Gate: ${s.requiresSpecialistAudit}.`
        )
      );
    } else if (template.code === 'EMP-017' || template.code === 'EMP-018') {
      lines.push(
        '## WORKPLACE ACCOMMODATION & INTERACTIVE PROCESS LOG',
        ...db.accommodationRequests.map(
          (a) =>
            `- **${a.id} (${a.requestDate}):** Requested: ${a.requestedAccommodation}. Medical Support: ${a.medicalSupportStatus}. Decision: ${a.employerDecision}. Legal Ref: ${a.legalRef}.`
        )
      );
    } else {
      lines.push(
        `## ${template.title.toUpperCase()} — EMPLOYMENT PORTFOLIO RECORD`,
        template.description,
        '',
        `### Workplace Incidents (${db.workplaceIncidents.length})`,
        ...db.workplaceIncidents.map(
          (w) => `- **${w.incidentId}** (${w.dateTime} · ${w.distinctionClassification}): ${w.description}`
        ),
        '',
        `### HR & Management Communications (${db.communications.length})`,
        ...db.communications.map((c) => `- **${c.id}** (${c.evidentiaryTag} · ${c.timestamp}): ${c.factualRecord}`),
        '',
        `### Evidence Custody Manifest (${db.evidenceFiles.length} Slots)`,
        ...db.evidenceFiles.slice(0, 8).map((e) => `- **${e.id}** (${e.copyType}): ${e.title} — \`${e.sha256Hash}\``)
      );
    }
  } else if (template.code === 'FWN-OH-COL-001') {
    lines.push(
      '## FORMAL STATUTORY NOTICE TO REMEDY CONDITIONS',
      '**Pursuant to Ohio Revised Code §§ 5321.04 and 5321.07**',
      '',
      `- **To (Landlord / Statutory Agent):** ${agent?.name || '[NYV]'} — ${agent?.address || '[NYV Address]'}`,
      `- **Property Management:** ${mgmt?.organization || '[NYV]'}`,
      `- **From (Tenant):** ${activeCase.custodianName}`,
      `- **Rental Premises:** ${property?.streetAddress || '[NYV]'} / Unit ${property?.unitNumber || '[NYV]'}`,
      `- **Transmission Method:** Certified Mail — Return Receipt Requested (Tracking Ref: EVD-NTC-001)`,
      '',
      '### Summary of Unresolved Maintenance Deficiencies',
      '| Def. ID | Location | Condition Description | Tier | Linked Ticket |',
      '| --- | --- | --- | --- | --- |',
      ...db.deficiencies.map(
        (d) =>
          `| ${d.id} | ${d.location} | ${d.description} | [${d.tier}] | ${d.linkedTicketIds.join(', ') || '[NYV]'} |`
      ),
      '',
      '### Statutory Demand (O.R.C. § 5321.07)',
      'Demand is hereby made that Landlord initiate and complete code-compliant remediation within a reasonable time, not to exceed thirty (30) days from receipt. Tenant affirms rent payments are current pending ledger verification.'
    );
  } else if (template.code === 'MDR-OH-COL-001' || template.code === 'APCA-OH-COL-001') {
    lines.push(
      '## MASTER DEFICIENCY & CONDITION REGISTER',
      '| ID | Room / Location | System | First Noticed | Severity | Description | Resolution Status |',
      '| --- | --- | --- | --- | --- | --- | --- |',
      ...db.deficiencies.map(
        (d) =>
          `| ${d.id} | ${d.location} | ${d.systemCategory} | ${d.dateFirstNoticed} | ${d.severityTier} | ${d.description} | ${d.resolutionStatus} |`
      )
    );
  } else if (template.code === 'CAP-OH-COL-001') {
    lines.push(
      '## CORRECTIVE ACTION PLAN (DIAGNOSTIC-FIRST PROTOCOL)',
      '| Action ID | Phase | Def. Ref | Required Professional | [TENANT-REQ] Scope | [MGMT-AGREED] Scope | Closure Status |',
      '| --- | --- | --- | --- | --- | --- | --- |',
      ...db.correctiveActions.map(
        (c) =>
          `| ${c.id} | ${c.phaseTier} | ${c.deficiencyId} | ${c.requiredProfessional} | ${c.tenantRequestedScope} | ${c.managementAgreedScope} | ${c.closureStatus} |`
      )
    );
  } else if (template.code === 'MER-OH-COL-001' || template.code === 'PER-OH-COL-001') {
    lines.push(
      '## CHAIN-OF-CUSTODY EVIDENCE MANIFEST',
      '| Evidence ID | Type | Title | Copy Type | SHA-256 Hash | Linked Defects | Confidentiality |',
      '| --- | --- | --- | --- | --- | --- | --- |',
      ...db.evidenceFiles.map(
        (e) =>
          `| ${e.id} | ${e.evidenceType} | ${e.title} | ${e.copyType} | \`${e.sha256Hash}\` | ${e.linkedDeficiencyIds.join(', ') || 'Portfolio'} | ${e.confidentiality} |`
      )
    );
  } else if (template.code === 'FDER-OH-COL-001') {
    lines.push(
      `## FINANCIAL DAMAGES & EXPENSES REGISTER (Verified Total: $${totalVerifiedDamages.toFixed(2)})`,
      '| Expense ID | Category | Date | Description | Amount | Receipt Ref | Verified |',
      '| --- | --- | --- | --- | --- | --- | --- |',
      ...db.financialDamages.map(
        (f) =>
          `| ${f.id} | ${f.categoryCode} (${f.categoryName}) | ${f.incurredDate} | ${f.description} | $${f.amount.toFixed(2)} | ${f.receiptEvidenceId} | ${f.isReceiptedVerified ? 'Yes [VER-EXP]' : 'No [NYV]'} |`
      )
    );
  } else if (template.code === 'HCCRA-OH-COL-001' || template.code === 'LCAT-OH-COL-001') {
    lines.push(
      '## STATUTORY & LEASE COMPLIANCE MATRIX',
      '| Code / Clause | Standard / Verbatim Language | Linked Defects | Gating Status |',
      '| --- | --- | --- | --- |',
      ...db.legalRequirements.map(
        (r) => `| ${r.codeSection} | ${r.mandatedStandard} | ${r.linkedDeficiencyIds.join(', ') || 'General'} | ${r.gatingStatus} |`
      )
    );
  } else if (template.code === 'IIR-OH-COL-001') {
    lines.push(
      '## INDEPENDENT THIRD-PARTY INSPECTION REGISTER',
      '| Track ID | Agency / Trade Specialty | Inspector & License | Scheduled Date | Official Order | Status |',
      '| --- | --- | --- | --- | --- | --- |',
      ...db.inspectionReports.map(
        (i) =>
          `| ${i.trackCode} | ${i.agencyOrTrade} | ${i.inspectorName} (${i.credentialNumber}) | ${i.scheduledDate} | ${i.officialOrderId} | ${i.resolutionStatus} |`
      )
    );
  } else if (template.code === 'AMCS-OH-COL-001') {
    lines.push(
      '## ATTORNEY-READY CASE SUMMARY (20-SECTION BRIEFING MEMORANDUM)',
      '### 1. Executive Summary',
      activeCase.summary,
      '',
      '### 2. Assertion-to-Evidence Master Matrix',
      '| Assertion ID | Statement | Classification | Supporting Evidence | Corroboration Gap |',
      '| --- | --- | --- | --- | --- |',
      ...db.assertions.map(
        (a) => `| ${a.id} | ${a.statement} | [${a.tier}] | ${a.supportingEvidence} | ${a.corroborationGap} |`
      ),
      '',
      '### 3. Questions for Licensed Ohio Legal Counsel',
      ...db.counselQuestions.map((q, idx) => `${idx + 1}. **${q.topic} (${q.statutoryRef}):** ${q.question}`)
    );
  } else {
    lines.push(
      `## ${template.category.toUpperCase()} — CONTROLLED RECORD`,
      template.description,
      '',
      `### Cross-Referenced Deficiencies (${db.deficiencies.length})`,
      ...db.deficiencies.map((d) => `- **${d.id}** (${d.location}): ${d.description} — *${d.resolutionStatus}*`),
      '',
      `### Cross-Referenced Communications (${db.communications.length})`,
      ...db.communications.map((c) => `- **${c.id}** (${c.medium} · ${c.timestamp}): ${c.factualRecord}`),
      '',
      `### Cross-Referenced Timeline Events (${db.incidents.length})`,
      ...db.incidents.map((ev) => `- **${ev.id}** (${ev.date} · ${ev.milestoneCode}): ${ev.description}`)
    );
  }

  lines.push(
    '',
    '---',
    '### Remaining [NYV] Gaps Flagged Prior to External Reliance',
    ...(missing.length > 0 ? missing.map((m) => `- [NYV] ${m}`) : ['- All baseline document prerequisites verified.']),
    '',
    `**Custodian Attestation:** ${activeCase.custodianName} | Generated via LEXSTRATUM (XELIME / Slate)`
  );

  return {
    markdown: lines.join('\n'),
    missingNyvFields: missing,
  };
}

export function buildPrintableHtml(title: string, markdown: string): string {
  const escaped = markdown
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/^# (.*)$/gm, '<h1>$1</h1>')
    .replace(/^## (.*)$/gm, '<h2>$1</h2>')
    .replace(/^### (.*)$/gm, '<h3>$1</h3>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/`(.*?)`/g, '<code>$1</code>')
    .replace(/\n/g, '<br/>');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${title.replace(/</g, '&lt;')}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #111827; max-width: 900px; margin: 40px auto; line-height: 1.55; padding: 0 24px; font-size: 13px; }
  h1 { font-size: 20px; border-bottom: 2px solid #111827; padding-bottom: 8px; }
  h2 { font-size: 15px; margin-top: 24px; border-bottom: 1px solid #d1d5db; padding-bottom: 4px; }
  h3 { font-size: 13px; margin-top: 16px; }
  code { font-family: ui-monospace, monospace; background: #f3f4f6; padding: 1px 4px; border-radius: 3px; font-size: 11px; }
  @media print { body { margin: 16px; } }
</style>
</head>
<body>${escaped}</body>
</html>`;
}

// --- Pure TypeScript Dependency-Free Valid OOXML (.docx) Generator ---

function xmlEscape(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function createStoredZip(files: Array<{ name: string; content: string }>): Blob {
  const enc = new TextEncoder();
  const localChunks: Uint8Array[] = [];
  const centralChunks: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = enc.encode(file.name);
    const dataBytes = enc.encode(file.content);
    const crc = crc32(dataBytes);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8
    lv.setUint16(8, 0, true); // Store
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localChunks.push(localHeader, dataBytes);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralChunks.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  const centralSize = centralChunks.reduce((s, c) => s + c.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return new Blob([...localChunks, ...centralChunks, eocd] as BlobPart[], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
}

export function buildDocxBlob(title: string, markdown: string): Blob {
  const paragraphs = markdown.split('\n').map((rawLine) => {
    const line = rawLine.trimEnd();
    const isHeading = line.startsWith('# ') || line.startsWith('## ') || line.startsWith('### ');
    const cleanText = line.replace(/^#{1,3}\s+/, '').replace(/\*\*/g, '').replace(/`/g, '');
    return `<w:p><w:r><w:rPr>${
      isHeading ? '<w:b/><w:sz w:val="26"/>' : '<w:sz w:val="22"/>'
    }</w:rPr><w:t xml:space="preserve">${xmlEscape(cleanText)}</w:t></w:r></w:p>`;
  });

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p><w:r><w:rPr><w:b/><w:sz w:val="32"/></w:rPr><w:t>${xmlEscape(title)}</w:t></w:r></w:p>
    ${paragraphs.join('\n    ')}
    <w:sectPr/>
  </w:body>
</w:document>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

  const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  return createStoredZip([
    { name: '[Content_Types].xml', content: contentTypesXml },
    { name: '_rels/.rels', content: relsXml },
    { name: 'word/document.xml', content: documentXml },
  ]);
}
