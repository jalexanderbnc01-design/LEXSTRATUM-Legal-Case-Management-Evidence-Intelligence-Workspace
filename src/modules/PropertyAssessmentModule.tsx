import React, { useState } from 'react';
import {
  Crosshair,
  Droplets,
  Layers,
  MapPin,
  Plus,
  Ruler,
  Upload,
  Volume2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  Deficiency,
  EntityRefType,
  FloorPlanState,
  LexStratumDatabase,
  RoomRecord,
} from '../types/lexstratum';
import { EntityLinkButton, TierTag } from '../components/TierBadge';

interface PropertyAssessmentModuleProps {
  db: LexStratumDatabase;
  onSelectEntity: (type: EntityRefType, id: string) => void;
  onUpdateFloorPlan: (patch: Partial<FloorPlanState>) => void;
  onUpdateDeficiencyPin: (defId: string, pinX: number, pinY: number) => void;
  onAddDeficiency: (def: Deficiency) => void;
  onUpdateRoom: (roomId: string, patch: Partial<RoomRecord>) => void;
}

export const PropertyAssessmentModule: React.FC<PropertyAssessmentModuleProps> = ({
  db,
  onSelectEntity,
  onUpdateFloorPlan,
  onUpdateDeficiencyPin,
  onAddDeficiency,
  onUpdateRoom,
}) => {
  const [zoom, setZoom] = useState(1);
  const [showPins, setShowPins] = useState(true);
  const [showWaterLayer, setShowWaterLayer] = useState(true);
  const [showAcousticLayer, setShowAcousticLayer] = useState(true);
  const [placingPinForDefId, setPlacingPinForDefId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'floorplan' | 'rooms' | 'mdr'>('floorplan');
  const [showAddDef, setShowAddDef] = useState(false);

  const [newDef, setNewDef] = useState({
    roomId: 'RM-02',
    location: 'Living Area',
    systemCategory: 'Structural Envelope',
    dateFirstNoticed: '',
    description: '',
    severityTier: 'Priority 1' as 'Priority 1' | 'Priority 2' | 'Priority 3',
  });

  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [roomDraft, setRoomDraft] = useState({ dimensions: '', ceilingHeight: '', conditionNotes: '' });

  const handleFloorPlanUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : undefined;
      onUpdateFloorPlan({
        sourceType: file.type === 'application/pdf' ? 'uploaded-pdf' : 'uploaded-image',
        imageName: file.name,
        dataUrl,
        scaleLabel: 'User-Uploaded Architectural Plan (Verify Scale)',
        isMeasured: true,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!placingPinForDefId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.max(3, Math.min(97, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    const yPct = Math.max(3, Math.min(97, Math.round(((e.clientY - rect.top) / rect.height) * 100)));
    onUpdateDeficiencyPin(placingPinForDefId, xPct, yPct);
    setPlacingPinForDefId(null);
  };

  const pinColor = (sev: Deficiency['severityTier']) =>
    sev === 'Priority 1'
      ? 'bg-[#D97706] border-[#FBBF24] text-[#111827]'
      : sev === 'Priority 2'
      ? 'bg-[#3B82F6] border-[#93C5FD] text-white'
      : 'bg-[#06B6D4] border-[#67E8F9] text-[#111827]';

  return (
    <div className="space-y-5">
      {/* Header & Sub-View Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#E5E7EB]">
            Property Assessment & Architectural Floor Plan (AECD / APCA / MDR)
          </h1>
          <p className="text-xs text-[#9CA3AF]">
            Interactive deficiency spatial mapping (DEF-001–006), room-by-room condition checklist, and Master Deficiency Register
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#222427] border border-[#292C30] rounded text-xs">
          {(
            [
              ['floorplan', 'Interactive Floor Plan'],
              ['rooms', `Room Checklist (${db.rooms.length})`],
              ['mdr', `Master Deficiency Register (${db.deficiencies.length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`px-3 py-1.5 rounded cursor-pointer transition-colors ${
                activeTab === id
                  ? 'bg-[#292C30] text-[#E5E7EB] font-medium'
                  : 'text-[#9CA3AF] hover:text-[#E5E7EB]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: Interactive Floor Plan Viewer */}
      {activeTab === 'floorplan' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-8 bg-[#222427] border border-[#292C30] rounded-md overflow-hidden flex flex-col">
            {/* Viewer Toolbar */}
            <div className="px-4 py-2.5 border-b border-[#292C30] bg-[#1B1D20] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-mono">
                <Layers className="w-3.5 h-3.5 text-[#3B82F6]" />
                <span className="text-[#E5E7EB]">{db.floorPlan.imageName}</span>
                <span className="text-[#9CA3AF]">· {db.floorPlan.scaleLabel}</span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowPins((s) => !s)}
                  className={`px-2 py-1 rounded border cursor-pointer flex items-center gap-1 ${
                    showPins
                      ? 'bg-[#292C30] border-[#3B82F6] text-[#E5E7EB]'
                      : 'bg-[#17191C] border-[#292C30] text-[#9CA3AF]'
                  }`}
                >
                  <MapPin className="w-3 h-3 text-[#FBBF24]" /> Pins
                </button>
                <button
                  type="button"
                  onClick={() => setShowWaterLayer((s) => !s)}
                  className={`px-2 py-1 rounded border cursor-pointer flex items-center gap-1 ${
                    showWaterLayer
                      ? 'bg-[#292C30] border-[#3B82F6] text-[#E5E7EB]'
                      : 'bg-[#17191C] border-[#292C30] text-[#9CA3AF]'
                  }`}
                >
                  <Droplets className="w-3 h-3 text-[#60A5FA]" /> Moisture Zones
                </button>
                <button
                  type="button"
                  onClick={() => setShowAcousticLayer((s) => !s)}
                  className={`px-2 py-1 rounded border cursor-pointer flex items-center gap-1 ${
                    showAcousticLayer
                      ? 'bg-[#292C30] border-[#06B6D4] text-[#E5E7EB]'
                      : 'bg-[#17191C] border-[#292C30] text-[#9CA3AF]'
                  }`}
                >
                  <Volume2 className="w-3 h-3 text-[#22D3EE]" /> Acoustic Zones
                </button>

                <div className="flex items-center border border-[#292C30] rounded bg-[#17191C]">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
                    className="p-1 text-[#9CA3AF] hover:text-[#E5E7EB] cursor-pointer"
                    title="Zoom out"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-1.5 font-mono text-[11px] text-[#E5E7EB] tabular-nums">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
                    className="p-1 text-[#9CA3AF] hover:text-[#E5E7EB] cursor-pointer"
                    title="Zoom in"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>

                <label className="px-2.5 py-1 rounded bg-[#3B82F6] hover:bg-[#2563EB] text-white font-medium flex items-center gap-1 cursor-pointer">
                  <Upload className="w-3 h-3" />
                  <span>Upload Plan (SVG/IMG/PDF)</span>
                  <input
                    type="file"
                    accept="image/*,.svg,.pdf"
                    onChange={handleFloorPlanUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {placingPinForDefId && (
              <div className="px-4 py-2 bg-[#D97706]/15 border-b border-[#D97706]/40 text-xs text-[#FBBF24] flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Crosshair className="w-3.5 h-3.5" />
                  Click anywhere on the floor plan canvas to place pin for <strong>{placingPinForDefId}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setPlacingPinForDefId(null)}
                  className="underline cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}

            {/* Floor Plan Canvas */}
            <div className="p-4 overflow-auto bg-[#141619] flex items-center justify-center min-h-[470px]">
              <div
                onClick={handleCanvasClick}
                className={`relative bg-[#1B1E23] border border-[#343941] rounded shadow-inner transition-transform origin-center select-none ${
                  placingPinForDefId ? 'cursor-crosshair' : 'cursor-default'
                }`}
                style={{
                  width: 720,
                  height: 500,
                  transform: `scale(${zoom})`,
                }}
              >
                {db.floorPlan.sourceType === 'uploaded-image' && db.floorPlan.dataUrl ? (
                  <img
                    src={db.floorPlan.dataUrl}
                    alt="Uploaded Floor Plan"
                    className="w-full h-full object-contain pointer-events-none"
                  />
                ) : db.floorPlan.sourceType === 'uploaded-pdf' && db.floorPlan.dataUrl ? (
                  <iframe
                    src={db.floorPlan.dataUrl}
                    title="Uploaded PDF Floor Plan"
                    className="w-full h-full pointer-events-none"
                  />
                ) : (
                  <svg viewBox="0 0 720 500" className="w-full h-full">
                    {/* CAD Drafting Grid */}
                    <defs>
                      <pattern id="cadGrid" width="24" height="24" patternUnits="userSpaceOnUse">
                        <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#24282F" strokeWidth="0.7" />
                      </pattern>
                    </defs>
                    <rect width="720" height="500" fill="url(#cadGrid)" />

                    {/* Water Intrusion Zone Overlay */}
                    {showWaterLayer && (
                      <g>
                        <ellipse
                          cx="385"
                          cy="160"
                          rx="75"
                          ry="45"
                          fill="#3B82F6"
                          fillOpacity="0.14"
                          stroke="#3B82F6"
                          strokeDasharray="4 3"
                          strokeWidth="1.2"
                        />
                        <rect
                          x="55"
                          y="355"
                          width="145"
                          height="90"
                          rx="6"
                          fill="#3B82F6"
                          fillOpacity="0.12"
                          stroke="#3B82F6"
                          strokeDasharray="4 3"
                          strokeWidth="1.2"
                        />
                      </g>
                    )}

                    {/* Acoustic / Mechanical Zone Overlay */}
                    {showAcousticLayer && (
                      <g>
                        <circle
                          cx="610"
                          cy="240"
                          r="70"
                          fill="#06B6D4"
                          fillOpacity="0.1"
                          stroke="#06B6D4"
                          strokeDasharray="5 3"
                          strokeWidth="1.2"
                        />
                      </g>
                    )}

                    {/* Architectural Room Boundaries */}
                    {db.rooms.map((rm) => (
                      <g key={rm.id}>
                        <rect
                          x={rm.planBounds.x}
                          y={rm.planBounds.y}
                          width={rm.planBounds.w}
                          height={rm.planBounds.h}
                          fill="#22262C"
                          fillOpacity="0.55"
                          stroke="#4B5563"
                          strokeWidth="2"
                        />
                        <text
                          x={rm.planBounds.x + 10}
                          y={rm.planBounds.y + 20}
                          fill="#9CA3AF"
                          fontSize="10"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {rm.code}
                        </text>
                        <text
                          x={rm.planBounds.x + 10}
                          y={rm.planBounds.y + 35}
                          fill="#E5E7EB"
                          fontSize="11"
                          fontWeight="600"
                          fontFamily="DM Sans, sans-serif"
                        >
                          {rm.name}
                        </text>
                        <text
                          x={rm.planBounds.x + 10}
                          y={rm.planBounds.y + 50}
                          fill="#6B7280"
                          fontSize="9.5"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {rm.dimensions}
                        </text>
                      </g>
                    ))}

                    <text x="40" y="485" fill="#6B7280" fontSize="10" fontFamily="JetBrains Mono, monospace">
                      AECD-OH-COL-001 · SCHEMATIC BASELINE (NON-MEASURED) · CLICK PIN TO INSPECT PER-OH-COL-001 LINKS
                    </text>
                  </svg>
                )}

                {/* Numbered Priority-Coded Deficiency Pins */}
                {showPins &&
                  db.deficiencies.map((def, idx) => {
                    const x = def.pinX ?? 20 + ((idx * 14) % 65);
                    const y = def.pinY ?? 25 + ((idx * 12) % 60);
                    return (
                      <button
                        key={def.id}
                        type="button"
                        onClick={(e) => {
                          if (placingPinForDefId) return;
                          e.stopPropagation();
                          onSelectEntity('deficiency', def.id);
                        }}
                        style={{ left: `${x}%`, top: `${y}%` }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 px-2 py-1 rounded border font-mono text-[11px] font-bold shadow-lg cursor-pointer hover:scale-110 transition-transform flex items-center gap-1 ${pinColor(
                          def.severityTier
                        )}`}
                        title={`${def.id}: ${def.location} (${def.severityTier}) — Click to inspect`}
                      >
                        <span>{idx + 1}</span>
                        <span className="text-[10px] font-semibold">{def.id}</span>
                      </button>
                    );
                  })}
              </div>
            </div>
          </div>

          {/* Pin Mapping Legend & Quick Pin Repositioner */}
          <div className="xl:col-span-4 bg-[#222427] border border-[#292C30] rounded-md p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#E5E7EB]">Deficiency Spatial Pin Key</h2>
              <span className="text-[11px] font-mono text-[#9CA3AF]">PER / AECD Linked</span>
            </div>
            <p className="text-xs text-[#9CA3AF]">
              Click any pin on the schematic to open its full photographic, portal, and statutory record, or click Reposition to place on your uploaded floor plan.
            </p>
            <div className="space-y-2 max-h-[430px] overflow-y-auto">
              {db.deficiencies.map((def, idx) => (
                <div
                  key={def.id}
                  className="bg-[#17191C] border border-[#292C30] rounded p-3 space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-mono">
                      <span
                        className={`w-5 h-5 rounded inline-flex items-center justify-center text-[11px] font-bold border ${pinColor(
                          def.severityTier
                        )}`}
                      >
                        {idx + 1}
                      </span>
                      <EntityLinkButton type="deficiency" id={def.id} onSelect={onSelectEntity} />
                    </div>
                    <button
                      type="button"
                      onClick={() => setPlacingPinForDefId(def.id)}
                      className="text-[11px] text-[#60A5FA] hover:underline cursor-pointer"
                    >
                      Reposition Pin
                    </button>
                  </div>
                  <div className="text-[#E5E7EB] font-medium">{def.location}</div>
                  <div className="text-[11px] text-[#9CA3AF] line-clamp-2">{def.description}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Room-by-Room Condition Checklist */}
      {activeTab === 'rooms' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {db.rooms.map((rm) => {
            const isEditing = editingRoomId === rm.id;
            return (
              <div
                key={rm.id}
                className="bg-[#222427] border border-[#292C30] rounded-md p-4 space-y-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Ruler className="w-4 h-4 text-[#3B82F6]" />
                    <span className="font-mono font-semibold text-[#60A5FA]">{rm.code}</span>
                    <span className="text-sm font-semibold text-[#E5E7EB]">{rm.name}</span>
                  </div>
                  <span
                    className={`font-mono text-[11px] ${
                      rm.checklistStatus === 'Verified' ? 'text-[#34D399]' : 'text-[#FBBF24]'
                    }`}
                  >
                    {rm.checklistStatus}
                  </span>
                </div>

                {isEditing ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Dimensions (e.g., 14'2&quot; x 18'6&quot;)"
                        value={roomDraft.dimensions}
                        onChange={(e) => setRoomDraft((r) => ({ ...r, dimensions: e.target.value }))}
                        className="bg-[#17191C] border border-[#343941] rounded px-2 py-1 text-[#E5E7EB] font-mono"
                      />
                      <input
                        type="text"
                        placeholder="Ceiling Ht (e.g., 9'0&quot;)"
                        value={roomDraft.ceilingHeight}
                        onChange={(e) => setRoomDraft((r) => ({ ...r, ceilingHeight: e.target.value }))}
                        className="bg-[#17191C] border border-[#343941] rounded px-2 py-1 text-[#E5E7EB] font-mono"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={roomDraft.conditionNotes}
                      onChange={(e) => setRoomDraft((r) => ({ ...r, conditionNotes: e.target.value }))}
                      className="w-full bg-[#17191C] border border-[#343941] rounded px-2 py-1 text-[#E5E7EB]"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateRoom(rm.id, {
                            ...roomDraft,
                            checklistStatus:
                              !roomDraft.dimensions.includes('[NYV') ? 'Verified' : 'NYV',
                          });
                          setEditingRoomId(null);
                        }}
                        className="px-3 py-1 rounded bg-[#059669] text-white font-medium cursor-pointer"
                      >
                        Save Room Measurements
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingRoomId(null)}
                        className="px-3 py-1 rounded bg-[#292C30] text-[#9CA3AF] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-2 bg-[#17191C] border border-[#292C30] rounded p-2.5 font-mono text-[11px]">
                      <div>
                        <span className="text-[#9CA3AF]">Dims:</span>{' '}
                        <span className="text-[#E5E7EB]">{rm.dimensions}</span>
                      </div>
                      <div>
                        <span className="text-[#9CA3AF]">Clg:</span>{' '}
                        <span className="text-[#E5E7EB]">{rm.ceilingHeight}</span>
                      </div>
                      <div className="col-span-2 text-[#9CA3AF]">MEP: {rm.mepRiser}</div>
                    </div>
                    <p className="text-[#D1D5DB] leading-relaxed">{rm.asBuiltAnomaly}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-[#9CA3AF]">{rm.conditionNotes}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingRoomId(rm.id);
                          setRoomDraft({
                            dimensions: rm.dimensions,
                            ceilingHeight: rm.ceilingHeight,
                            conditionNotes: rm.conditionNotes,
                          });
                        }}
                        className="text-[#60A5FA] hover:underline cursor-pointer shrink-0"
                      >
                        Record Laser Dims
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </section>
      )}

      {/* TAB 3: Master Deficiency Register */}
      {activeTab === 'mdr' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowAddDef((s) => !s)}
              className="px-3 py-1.5 rounded bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Deficiency (MDR)
            </button>
          </div>

          {showAddDef && (
            <section className="bg-[#222427] border border-[#3B82F6]/40 rounded-md p-4 space-y-3 text-xs">
              <h3 className="font-semibold text-[#E5E7EB]">Register New Physical Deficiency</h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[#9CA3AF] mb-1">Room</label>
                  <select
                    value={newDef.roomId}
                    onChange={(e) => setNewDef((d) => ({ ...d, roomId: e.target.value }))}
                    className="w-full bg-[#17191C] border border-[#343941] rounded px-2 py-1.5 text-[#E5E7EB] font-mono"
                  >
                    {db.rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.code} ({r.name})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[#9CA3AF] mb-1">Specific Location</label>
                  <input
                    type="text"
                    value={newDef.location}
                    onChange={(e) => setNewDef((d) => ({ ...d, location: e.target.value }))}
                    className="w-full bg-[#17191C] border border-[#343941] rounded px-2 py-1.5 text-[#E5E7EB]"
                  />
                </div>
                <div>
                  <label className="block text-[#9CA3AF] mb-1">System Category</label>
                  <input
                    type="text"
                    value={newDef.systemCategory}
                    onChange={(e) => setNewDef((d) => ({ ...d, systemCategory: e.target.value }))}
                    className="w-full bg-[#17191C] border border-[#343941] rounded px-2 py-1.5 text-[#E5E7EB]"
                  />
                </div>
                <div>
                  <label className="block text-[#9CA3AF] mb-1">Severity Tier</label>
                  <select
                    value={newDef.severityTier}
                    onChange={(e) =>
                      setNewDef((d) => ({
                        ...d,
                        severityTier: e.target.value as 'Priority 1' | 'Priority 2' | 'Priority 3',
                      }))
                    }
                    className="w-full bg-[#17191C] border border-[#343941] rounded px-2 py-1.5 text-[#E5E7EB]"
                  >
                    <option value="Priority 1">Priority 1 (Immediate Safety)</option>
                    <option value="Priority 2">Priority 2 (Short-Term)</option>
                    <option value="Priority 3">Priority 3 (Long-Term)</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[#9CA3AF] mb-1">Date First Noticed</label>
                  <input
                    type="date"
                    value={newDef.dateFirstNoticed}
                    onChange={(e) => setNewDef((d) => ({ ...d, dateFirstNoticed: e.target.value }))}
                    className="w-full bg-[#17191C] border border-[#343941] rounded px-2 py-1.5 text-[#E5E7EB] font-mono"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-[#9CA3AF] mb-1">Non-Invasive Condition Observation</label>
                  <input
                    type="text"
                    placeholder="Describe physical observation objectively without prescribing repairs..."
                    value={newDef.description}
                    onChange={(e) => setNewDef((d) => ({ ...d, description: e.target.value }))}
                    className="w-full bg-[#17191C] border border-[#343941] rounded px-2 py-1.5 text-[#E5E7EB]"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddDef(false)}
                  className="px-3 py-1.5 rounded bg-[#292C30] text-[#9CA3AF] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!newDef.description.trim()}
                  onClick={() => {
                    const nextId = `DEF-${String(db.deficiencies.length + 1).padStart(3, '0')}`;
                    onAddDeficiency({
                      id: nextId,
                      caseId: db.activeCaseId,
                      roomId: newDef.roomId,
                      location: newDef.location.trim(),
                      systemCategory: newDef.systemCategory.trim(),
                      dateFirstNoticed: newDef.dateFirstNoticed || '[NYV]',
                      description: newDef.description.trim(),
                      severityTier: newDef.severityTier,
                      tier: 'TENANT_ALLEGATION',
                      linkedTicketIds: [],
                      linkedEvidenceIds: [],
                      linkedInspectionIds: [],
                      linkedCapIds: [],
                      linkedLegalIds: [],
                      inspectionStatus: 'Pending Diagnostic Assignment',
                      resolutionStatus: 'Open / Unresolved',
                      pinX: 50,
                      pinY: 50,
                    });
                    setShowAddDef(false);
                    setNewDef((d) => ({ ...d, description: '' }));
                  }}
                  className="px-3 py-1.5 rounded bg-[#059669] hover:bg-[#047857] disabled:opacity-40 text-white font-medium cursor-pointer"
                >
                  Register Deficiency
                </button>
              </div>
            </section>
          )}

          <section className="bg-[#222427] border border-[#292C30] rounded-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#292C30] bg-[#1B1D20] text-[#9CA3AF]">
                    <th className="py-2.5 px-4 font-medium">Def. ID</th>
                    <th className="py-2.5 px-4 font-medium">Location & System</th>
                    <th className="py-2.5 px-4 font-medium">Condition Description</th>
                    <th className="py-2.5 px-4 font-medium">Linked Records</th>
                    <th className="py-2.5 px-4 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#292C30]">
                  {db.deficiencies.map((def) => (
                    <tr key={def.id} className="hover:bg-[#26292D] transition-colors">
                      <td className="py-3 px-4 align-top space-y-1.5">
                        <EntityLinkButton type="deficiency" id={def.id} onSelect={onSelectEntity} />
                        <div className="font-mono text-[11px] text-[#FBBF24]">{def.severityTier}</div>
                      </td>
                      <td className="py-3 px-4 align-top space-y-1">
                        <div className="text-[#E5E7EB] font-medium">{def.location}</div>
                        <div className="text-[#9CA3AF]">{def.systemCategory}</div>
                        <div className="font-mono text-[11px] text-[#9CA3AF]">
                          Noticed: {def.dateFirstNoticed}
                        </div>
                      </td>
                      <td className="py-3 px-4 align-top max-w-md space-y-1.5">
                        <TierTag tier={def.tier} compact />
                        <p className="text-[#D1D5DB] leading-relaxed">{def.description}</p>
                      </td>
                      <td className="py-3 px-4 align-top">
                        <div className="flex flex-wrap gap-1 max-w-[180px]">
                          {def.linkedTicketIds.map((t) => (
                            <EntityLinkButton key={t} type="ticket" id={t} onSelect={onSelectEntity} subtle />
                          ))}
                          {def.linkedEvidenceIds.map((e) => (
                            <EntityLinkButton key={e} type="evidence" id={e} onSelect={onSelectEntity} subtle />
                          ))}
                          {def.linkedCapIds.map((c) => (
                            <EntityLinkButton key={c} type="corrective_action" id={c} onSelect={onSelectEntity} subtle />
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-4 align-top font-mono text-[11px]">
                        <div className="text-[#E5E7EB]">{def.resolutionStatus}</div>
                        <div className="text-[#22D3EE] mt-1">{def.inspectionStatus}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
