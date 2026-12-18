import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Info,
  Layers,
  MapPin,
  Navigation,
  Search,
} from 'lucide-react';
import { FloorBlueprintSvg } from '../components/FloorBlueprintSvg';
import { useCampus } from '../context/CampusContext';
import { FLOOR_METADATA, getFloorLabel } from '../data/campusBlueprint';
import type { CampusRoom } from '../types/campus';

export function FloorWiseIndoorMap() {
  const {
    rooms,
    checkpoints,
    selectedFloor,
    setSelectedFloor,
    selectedRoomId,
    setSelectedRoomId,
    startNavigationToRoom,
    setStartNode,
    setActiveModule,
    recordRecentRoom,
  } = useCampus();

  const [filterText, setFilterText] = useState('');

  const floorMeta = useMemo(
    () => FLOOR_METADATA.find((f) => f.floor === selectedFloor) || FLOOR_METADATA[0],
    [selectedFloor]
  );

  const floorRooms = useMemo(() => {
    const base = rooms.filter((r) => r.floor === selectedFloor);
    const q = filterText.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (r) =>
        r.roomNumber.toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
    );
  }, [rooms, selectedFloor, filterText]);

  const selectedRoom = useMemo(() => {
    const exact = rooms.find((r) => r.id === selectedRoomId && r.floor === selectedFloor);
    if (exact) return exact;
    return rooms.find((r) => r.floor === selectedFloor) || rooms[0];
  }, [rooms, selectedRoomId, selectedFloor]);

  const handleSelectRoom = (room: CampusRoom) => {
    setSelectedRoomId(room.id);
    recordRecentRoom(room.id);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 flex flex-col gap-5">
      {/* Top Bar: Floor Switcher */}
      <div className="bg-white border border-[#C5C6D0] rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#0B1D46] text-white flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-lg md:text-xl font-bold text-[#0B1D46]">
              Floor-Wise Indoor Blueprints
            </h1>
            <p className="text-xs text-[#45464F]">
              Official AICTE Architectural Plan · Ground through Sixth Floor (Wings A &amp; B)
            </p>
          </div>
        </div>

        <div
          className="flex flex-wrap gap-1.5"
          role="tablist"
          aria-label="Select campus floor"
        >
          {FLOOR_METADATA.map((f) => {
            const active = selectedFloor === f.floor;
            return (
              <button
                key={f.floor}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSelectedFloor(f.floor);
                  const first = rooms.find((r) => r.floor === f.floor);
                  if (first) setSelectedRoomId(first.id);
                }}
                className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-[#F2F4F6] text-[#45464F] hover:text-[#0B1D46]'
                }`}
              >
                {f.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Interactive SVG Floor Plan */}
        <div className="lg:col-span-8 flex flex-col gap-3">
          <FloorBlueprintSvg
            floor={selectedFloor}
            rooms={rooms}
            selectedRoomId={selectedRoom?.id}
            onSelectRoom={handleSelectRoom}
            checkpoints={checkpoints}
            showCheckpoints={true}
            heightClass="h-[380px] sm:h-[500px] lg:h-[560px]"
          />

          {/* Blueprint Legend */}
          <div className="bg-white border border-[#C5C6D0] rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#45464F]">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-[#EFF6FF] border border-[#1D4ED8]" />
                Labs
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-white border border-[#0B1D46]" />
                Classrooms
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-[#ECFEFF] border border-[#0284C7]" />
                Library
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-[#FEF3C7] border border-[#B45309]" />
                Stairs
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-[#DBEAFE] border border-[#1D4ED8]" />
                Lifts
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-[#0284C7]" />
                QR Checkpoint
              </span>
            </div>
            <span>Drag to pan · Tap any room to inspect</span>
          </div>
        </div>

        {/* Right Panel: Selected Room Details + Floor Room List */}
        <aside className="lg:col-span-4 flex flex-col gap-4">
          {selectedRoom && (
            <div className="bg-white border border-[#C5C6D0] rounded-xl p-5 flex flex-col gap-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-medium text-[#2563EB] capitalize">
                    {selectedRoom.category} · {getFloorLabel(selectedRoom.floor)} · Wing {selectedRoom.wing}
                  </span>
                  <h2 className="font-display text-xl font-bold text-[#0B1D46] mt-0.5">
                    {selectedRoom.name}
                  </h2>
                </div>
                <span className="font-mono-code text-xs font-bold px-2.5 py-1 rounded bg-[#DBE1FF] text-[#0B1D46] shrink-0">
                  {selectedRoom.roomNumber}
                </span>
              </div>

              <p className="text-sm text-[#45464F]">{selectedRoom.description}</p>

              <div className="grid grid-cols-2 gap-2 text-xs bg-[#F2F4F6] rounded-lg p-3">
                <div>
                  <span className="text-[#45464F] block">Blueprint Area</span>
                  <span className="font-mono-code font-bold text-[#0B1D46] tabular-nums">
                    {selectedRoom.areaSqm ? `${selectedRoom.areaSqm} sq.m` : 'Not listed'}
                  </span>
                </div>
                <div>
                  <span className="text-[#45464F] block">Accessibility</span>
                  <span className="font-medium text-[#0B1D46]">
                    {selectedRoom.isAccessible ? 'Lift & Step-Free' : 'Restricted Utility'}
                  </span>
                </div>
                {selectedRoom.timings && (
                  <div className="col-span-2 pt-1.5 border-t border-[#E0E3E5] flex items-center gap-1.5 text-[#45464F]">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{selectedRoom.timings}</span>
                  </div>
                )}
              </div>

              {/* Verification Transparency */}
              {selectedRoom.verificationStatus === 'verified' ? (
                <div className="flex items-center gap-2 text-xs text-[#15803D] bg-[#DCFCE7] rounded-lg px-3 py-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Verified against AICTE Floor Drawing &amp; Area Schedule</span>
                </div>
              ) : (
                <div className="flex items-start gap-2 text-xs text-[#78350F] bg-[#FEF3C7] rounded-lg px-3 py-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    {selectedRoom.verificationNote ||
                      'Architectural note: check physical room signage on floor.'}
                  </span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row lg:flex-col gap-2">
                <button
                  type="button"
                  onClick={() => startNavigationToRoom(selectedRoom.id)}
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#2563EB] text-white text-sm font-medium hover:bg-[#0051D5]"
                >
                  <Navigation className="w-4 h-4" />
                  <span>Navigate to This Room</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStartNode(
                      selectedRoom.graphNodeId,
                      `Near ${selectedRoom.roomNumber} (${selectedRoom.name})`
                    );
                    setActiveModule('navigation');
                  }}
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-[#C5C6D0] text-[#0B1D46] text-sm font-medium hover:bg-[#F2F4F6]"
                >
                  <MapPin className="w-4 h-4 text-[#2563EB]" />
                  <span>Start Route From Here</span>
                </button>
              </div>
            </div>
          )}

          {/* Floor Directory List */}
          <div className="bg-white border border-[#C5C6D0] rounded-xl p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[#0B1D46]">
                {floorMeta.label} Rooms ({floorRooms.length})
              </h3>
              <span className="text-[11px] text-[#45464F] inline-flex items-center gap-1">
                <Info className="w-3.5 h-3.5" /> Tap to highlight
              </span>
            </div>

            <div className="flex items-center bg-[#F7F9FB] border border-[#C5C6D0] rounded-lg px-2.5 py-1.5">
              <Search className="w-4 h-4 text-[#45464F] shrink-0" />
              <input
                type="search"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder={`Filter ${floorMeta.shortLabel} floor rooms...`}
                className="w-full px-2 text-xs bg-transparent border-0 focus:outline-none text-[#191C1E]"
              />
            </div>

            <div className="max-h-[260px] overflow-y-auto divide-y divide-[#ECEEF0] border border-[#ECEEF0] rounded-lg">
              {floorRooms.map((rm) => {
                const active = selectedRoom?.id === rm.id;
                return (
                  <button
                    key={rm.id}
                    type="button"
                    onClick={() => handleSelectRoom(rm)}
                    className={`w-full text-left px-3 py-2.5 flex items-center justify-between gap-2 transition-colors ${
                      active ? 'bg-[#EFF6FF]' : 'hover:bg-[#F7F9FB]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-display text-xs font-bold text-[#0B1D46] truncate">
                        {rm.name}
                      </p>
                      <p className="text-[11px] text-[#45464F]">
                        Wing {rm.wing}
                        {!rm.geometry ? ' · Table-only entry' : ''}
                      </p>
                    </div>
                    <span className="font-mono-code text-xs font-bold text-[#2563EB] shrink-0">
                      {rm.roomNumber}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
