import React, { useState } from 'react';
import {
  Briefcase,
  Building2,
  Clock,
  DollarSign,
  FileCheck2,
  Scale,
  Wrench,
} from 'lucide-react';
import type {
  CaseParty,
  CorrectiveAction,
  Deficiency,
  EntityRefType,
  FinancialDamage,
  FloorPlanState,
  IncidentEvent,
  InspectionReport,
  LeaseAgreement,
  LexStratumDatabase,
  PersonalImpact,
  PropertyRecord,
  RoomRecord,
  WitnessStatement,
} from '../types/lexstratum';
import { PropertyAssessmentModule } from './PropertyAssessmentModule';
import { CaseManagerModule } from './CaseManagerModule';
import { IncidentTimelineModule } from './IncidentTimelineModule';
import { ComplianceModule } from './ComplianceModule';
import { FinancialAssessmentModule } from './FinancialAssessmentModule';
import { ActionCenterModule } from './ActionCenterModule';

export type HousingSubTab =
  | 'property'
  | 'case-manager'
  | 'timeline'
  | 'compliance'
  | 'financial'
  | 'action-center';

interface HousingWorkspaceModuleProps {
  db: LexStratumDatabase;
  initialTab?: HousingSubTab;
  onSelectEntity: (type: EntityRefType, id: string) => void;
  onUpdateProperty: (patch: Partial<PropertyRecord>) => void;
  onUpdateParty: (partyId: string, patch: Partial<CaseParty>) => void;
  onAddIncident: (ev: IncidentEvent) => void;
  onUpdateFloorPlan: (patch: Partial<FloorPlanState>) => void;
  onUpdateDeficiencyPin: (defId: string, pinX: number, pinY: number) => void;
  onAddDeficiency: (def: Deficiency) => void;
  onUpdateRoom: (roomId: string, patch: Partial<RoomRecord>) => void;
  onUpdateLease: (patch: Partial<LeaseAgreement>) => void;
  onAddOrVerifyExpense: (expense: FinancialDamage) => void;
  onAddPersonalImpact: (impact: PersonalImpact) => void;
  onSaveWitnessStatement: (stmt: WitnessStatement) => void;
  onToggleCapGate: (capId: string, gate: keyof CorrectiveAction['gatekeepingSteps']) => void;
  onLogMgmtAgreement: (capId: string, scopeText: string) => void;
  onAttemptCloseCap: (capId: string) => void;
  onUpdateInspection: (inspId: string, patch: Partial<InspectionReport>) => void;
  onSwitchToHousingCase: () => void;
}

const HOUSING_TABS: Array<{ id: HousingSubTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'property', label: 'Property & Floor Plan', icon: Building2 },
  { id: 'case-manager', label: 'Case Manager & Parties', icon: Briefcase },
  { id: 'timeline', label: 'Incident Timeline', icon: Clock },
  { id: 'compliance', label: 'Lease & Code Compliance', icon: Scale },
  { id: 'financial', label: 'Financial & Living Impact', icon: DollarSign },
  { id: 'action-center', label: 'CAP & Inspections', icon: Wrench },
];

export const HousingWorkspaceModule: React.FC<HousingWorkspaceModuleProps> = ({
  db,
  initialTab = 'property',
  onSelectEntity,
  onUpdateProperty,
  onUpdateParty,
  onAddIncident,
  onUpdateFloorPlan,
  onUpdateDeficiencyPin,
  onAddDeficiency,
  onUpdateRoom,
  onUpdateLease,
  onAddOrVerifyExpense,
  onAddPersonalImpact,
  onSaveWitnessStatement,
  onToggleCapGate,
  onLogMgmtAgreement,
  onAttemptCloseCap,
  onUpdateInspection,
  onSwitchToHousingCase,
}) => {
  const [tab, setTab] = useState<HousingSubTab>(initialTab);
  const housingCase = db.cases.find((c) => c.id === 'AMLEP-OH-COL-001');

  return (
    <div className="space-y-5">
      {/* Housing Sub-Navigation Strip */}
      <div className="bg-[#222427] border border-[#292C30] rounded-md p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs">
          <FileCheck2 className="w-4 h-4 text-[#3B82F6]" />
          <span className="font-semibold text-[#E5E7EB]">
            Tenant & Housing Workspace ({housingCase?.portfolioCode || 'AMLEP-OH-COL-001'})
          </span>
          {db.activeCaseId !== 'AMLEP-OH-COL-001' && (
            <button
              type="button"
              onClick={onSwitchToHousingCase}
              className="px-2 py-0.5 rounded bg-[#3B82F6]/20 border border-[#3B82F6]/40 text-[#60A5FA] hover:bg-[#3B82F6]/30 cursor-pointer"
            >
              Set Active Case to AMLEP-OH-COL-001
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1">
          {HOUSING_TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-2.5 py-1.5 rounded text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
                  active ? 'bg-[#3B82F6] text-white' : 'bg-[#17191C] text-[#9CA3AF] hover:text-[#E5E7EB]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {tab === 'property' && (
        <PropertyAssessmentModule
          db={db}
          onSelectEntity={onSelectEntity}
          onUpdateFloorPlan={onUpdateFloorPlan}
          onUpdateDeficiencyPin={onUpdateDeficiencyPin}
          onAddDeficiency={onAddDeficiency}
          onUpdateRoom={onUpdateRoom}
        />
      )}
      {tab === 'case-manager' && (
        <CaseManagerModule db={db} onUpdateProperty={onUpdateProperty} onUpdateParty={onUpdateParty} />
      )}
      {tab === 'timeline' && (
        <IncidentTimelineModule db={db} onSelectEntity={onSelectEntity} onAddIncident={onAddIncident} />
      )}
      {tab === 'compliance' && (
        <ComplianceModule db={db} onSelectEntity={onSelectEntity} onUpdateLease={onUpdateLease} />
      )}
      {tab === 'financial' && (
        <FinancialAssessmentModule
          db={db}
          onSelectEntity={onSelectEntity}
          onAddOrVerifyExpense={onAddOrVerifyExpense}
          onAddPersonalImpact={onAddPersonalImpact}
          onSaveWitnessStatement={onSaveWitnessStatement}
        />
      )}
      {tab === 'action-center' && (
        <ActionCenterModule
          db={db}
          onSelectEntity={onSelectEntity}
          onToggleCapGate={onToggleCapGate}
          onLogMgmtAgreement={onLogMgmtAgreement}
          onAttemptCloseCap={onAttemptCloseCap}
          onUpdateInspection={onUpdateInspection}
        />
      )}
    </div>
  );
};
