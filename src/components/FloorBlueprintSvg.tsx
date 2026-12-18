import React, { useRef, useState } from 'react';
import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { FLOOR_METADATA } from '../data/campusBlueprint';
import { CAMPUS_GRAPH } from '../data/navigationGraph';
import type { CampusRoom, FloorLevel, QrCheckpoint } from '../types/campus';

interface FloorBlueprintSvgProps {
  floor: FloorLevel;
  rooms: CampusRoom[];
  selectedRoomId?: string;
  onSelectRoom?: (room: CampusRoom) => void;
  routePoints?: { x: number; y: number }[];
  activeMarker?: { x: number; y: number; label?: string } | null;
  destinationPoint?: { x: number; y: number } | null;
  checkpoints?: QrCheckpoint[];
  showCheckpoints?: boolean;
  heightClass?: string;
}

const CATEGORY_FILL: Record<CampusRoom['category'], { fill: string; stroke: string }> = {
  classroom: { fill: '#FFFFFF', stroke: '#0B1D46' },
  lab: { fill: '#EFF6FF', stroke: '#1D4ED8' },
  office: { fill: '#F8FAFC', stroke: '#334155' },
  library: { fill: '#ECFEFF', stroke: '#0284C7' },
  amenity: { fill: '#F0FDF4', stroke: '#15803D' },
  hall: { fill: '#FEFCE8', stroke: '#A16207' },
  studio: { fill: '#FDF4FF', stroke: '#7E22CE' },
  utility: { fill: '#F1F5F9', stroke: '#64748B' },
};

export function FloorBlueprintSvg({
  floor,
  rooms,
  selectedRoomId,
  onSelectRoom,
  routePoints,
  activeMarker,
  destinationPoint,
  checkpoints = [],
  showCheckpoints = true,
  heightClass = 'h-[420px] sm:h-[520px] lg:h-[600px]',
}: FloorBlueprintSvgProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragState = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const meta = FLOOR_METADATA.find((m) => m.floor === floor) || FLOOR_METADATA[0];
  const floorRooms = rooms.filter((r) => r.floor === floor && r.geometry);
  const floorCheckpoints = checkpoints.filter((c) => c.floor === floor && c.active);

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if ((e.target as HTMLElement).closest('[data-room-interactive="true"]')) return;
    dragState.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragState.current.active) return;
    const dx = e.clientX - dragState.current.startX;
    const dy = e.clientY - dragState.current.startY;
    setPan({
      x: Math.max(-320, Math.min(320, dragState.current.origX + dx)),
      y: Math.max(-240, Math.min(240, dragState.current.origY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragState.current.active = false;
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const polylineStr =
    routePoints && routePoints.length >= 2
      ? routePoints.map((p) => `${p.x},${p.y}`).join(' ')
      : '';

  return (
    <div className={`relative w-full ${heightClass} bg-[#F7F9FB] border border-[#C5C6D0] rounded-xl overflow-hidden select-none`}>
      {/* Top-Left Wing & Source Indicator */}
      <div className="absolute top-3 left-3 z-10 pointer-events-none flex flex-wrap items-center gap-2">
        <span className="px-2.5 py-1 rounded-md bg-white/95 border border-[#C5C6D0] font-mono-code text-xs font-bold text-[#0B1D46] shadow-xs">
          {meta.label.toUpperCase()} · AICTE PLAN
        </span>
      </div>

      {/* Bottom-Right Zoom & Reset Controls */}
      <div className="absolute bottom-3 right-3 z-10 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(2.4, +(z + 0.25).toFixed(2)))}
          aria-label="Zoom in floor map"
          className="w-11 h-11 rounded-lg bg-white border border-[#C5C6D0] text-[#0B1D46] flex items-center justify-center shadow-sm hover:bg-[#F2F4F6] active:scale-95"
        >
          <ZoomIn className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.25).toFixed(2)))}
          aria-label="Zoom out floor map"
          className="w-11 h-11 rounded-lg bg-white border border-[#C5C6D0] text-[#0B1D46] flex items-center justify-center shadow-sm hover:bg-[#F2F4F6] active:scale-95"
        >
          <ZoomOut className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={resetView}
          aria-label="Reset zoom and pan"
          className="w-11 h-11 rounded-lg bg-white border border-[#C5C6D0] text-[#2563EB] flex items-center justify-center shadow-sm hover:bg-[#F2F4F6] active:scale-95"
        >
          <Maximize2 className="w-5 h-5" />
        </button>
      </div>

      <svg
        viewBox="0 0 1000 600"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="w-full h-full touch-none cursor-grab active:cursor-grabbing"
        role="img"
        aria-label={`${meta.label} architectural indoor map`}
      >
        {/* Background Grid */}
        <rect width="1000" height="600" fill="#F7F9FB" />
        <path
          d="M0 100 H1000 M0 200 H1000 M0 300 H1000 M0 400 H1000 M0 500 H1000 M200 0 V600 M400 0 V600 M600 0 V600 M800 0 V600"
          stroke="#E6E8EA"
          strokeWidth="1"
        />

        <g
          transform={`translate(${500 + pan.x}, ${300 + pan.y}) scale(${zoom}) translate(-500, -300)`}
        >
          {/* Open-to-Sky Courtyard */}
          <rect
            x="235"
            y="385"
            width="235"
            height="145"
            rx="16"
            fill="#ECFDF5"
            stroke="#A7F3D0"
            strokeWidth="1.5"
            strokeDasharray="6 4"
          />
          <text
            x="352"
            y="462"
            textAnchor="middle"
            fill="#14532D"
            fontFamily="Ubuntu, sans-serif"
            fontSize="12"
            fontWeight="500"
          >
            OPEN TO SKY COURTYARD
          </text>

          {/* Wing Labels */}
          <text
            x="114"
            y="50"
            textAnchor="middle"
            fill="#45464F"
            fontFamily="Space Mono, monospace"
            fontSize="12"
            fontWeight="700"
          >
            WING B (WEST)
          </text>
          <text
            x="750"
            y="565"
            textAnchor="middle"
            fill="#45464F"
            fontFamily="Space Mono, monospace"
            fontSize="12"
            fontWeight="700"
          >
            WING A (MAIN ACADEMIC BLOCK)
          </text>

          {/* Verified Corridors / Passages */}
          {meta.corridors.map((d, idx) => (
            <path
              key={idx}
              d={d}
              fill="#E2E8F0"
              stroke="#94A3B8"
              strokeWidth="1.5"
            />
          ))}
          <text
            x="750"
            y="400"
            textAnchor="middle"
            fill="#475569"
            fontFamily="Space Mono, monospace"
            fontSize="10"
          >
            7&apos;0&quot; WIDE CORRIDOR (WING A)
          </text>

          {/* Washrooms */}
          {meta.toilets.map((t) => (
            <g
              key={t.id}
              transform={
                t.angle
                  ? `rotate(${t.angle} ${t.x + t.width / 2} ${t.y + t.height / 2})`
                  : undefined
              }
            >
              <rect
                x={t.x}
                y={t.y}
                width={t.width}
                height={t.height}
                rx="4"
                fill="#E0F2FE"
                stroke="#0284C7"
                strokeWidth="1.5"
              />
              <text
                x={t.x + t.width / 2}
                y={t.y + t.height / 2 + 3}
                textAnchor="middle"
                fill="#0369A1"
                fontFamily="Space Mono, monospace"
                fontSize="8.5"
                fontWeight="700"
              >
                WC
              </text>
            </g>
          ))}

          {/* Staircases */}
          {meta.stairs.map((st) => (
            <g key={st.id}>
              <rect
                x={st.x}
                y={st.y}
                width={st.width}
                height={st.height}
                rx="4"
                fill="#FEF3C7"
                stroke="#B45309"
                strokeWidth="1.8"
              />
              {/* Stair treads */}
              <path
                d={`M ${st.x + 6} ${st.y + 10} H ${st.x + st.width - 6} M ${st.x + 6} ${st.y + 17} H ${st.x + st.width - 6} M ${st.x + 6} ${st.y + 24} H ${st.x + st.width - 6}`}
                stroke="#B45309"
                strokeWidth="1.2"
              />
              <text
                x={st.x + st.width / 2}
                y={st.y + st.height - 6}
                textAnchor="middle"
                fill="#78350F"
                fontFamily="Space Mono, monospace"
                fontSize="8"
                fontWeight="700"
              >
                {st.label}
              </text>
            </g>
          ))}

          {/* Lifts */}
          {meta.lifts.map((lf) => (
            <g key={lf.id}>
              <rect
                x={lf.x}
                y={lf.y}
                width={lf.width}
                height={lf.height}
                rx="3"
                fill="#DBEAFE"
                stroke="#1D4ED8"
                strokeWidth="1.8"
              />
              <text
                x={lf.x + lf.width / 2}
                y={lf.y + lf.height / 2 + 3}
                textAnchor="middle"
                fill="#1E3A8A"
                fontFamily="Space Mono, monospace"
                fontSize="7"
                fontWeight="700"
              >
                LIFT
              </text>
            </g>
          ))}

          {/* Ground Floor Entrances */}
          {meta.entrances?.map((en) => (
            <g key={en.id}>
              <circle cx={en.x} cy={en.y} r="7" fill="#15803D" stroke="#FFFFFF" strokeWidth="2" />
              <text
                x={en.x}
                y={en.y - 12}
                textAnchor="middle"
                fill="#14532D"
                fontFamily="Ubuntu, sans-serif"
                fontSize="10"
                fontWeight="700"
              >
                {en.label}
              </text>
            </g>
          ))}

          {/* Rooms */}
          {floorRooms.map((room) => {
            const geom = room.geometry!;
            const isSelected = room.id === selectedRoomId;
            const style = CATEGORY_FILL[room.category];
            const fill = isSelected ? '#DBE1FF' : style.fill;
            const stroke = isSelected ? '#2563EB' : style.stroke;
            const strokeWidth = isSelected ? 3 : 1.5;

            return (
              <g
                key={room.id}
                data-room-interactive="true"
                onClick={() => onSelectRoom?.(room)}
                className="cursor-pointer transition-opacity hover:opacity-90"
              >
                {geom.kind === 'rect' ? (
                  <rect
                    x={geom.x}
                    y={geom.y}
                    width={geom.width}
                    height={geom.height}
                    rx="4"
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={strokeWidth}
                  />
                ) : (
                  <polygon
                    points={geom.points}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={strokeWidth}
                  />
                )}

                <g
                  transform={
                    geom.kind === 'polygon' && geom.rotation
                      ? `rotate(${geom.rotation} ${geom.labelX} ${geom.labelY})`
                      : undefined
                  }
                >
                  <text
                    x={geom.labelX}
                    y={geom.labelY - 3}
                    textAnchor="middle"
                    fill={isSelected ? '#0B1D46' : '#0B1D46'}
                    fontFamily="Space Mono, monospace"
                    fontSize="10"
                    fontWeight="700"
                  >
                    {room.roomNumber}
                  </text>
                  <text
                    x={geom.labelX}
                    y={geom.labelY + 10}
                    textAnchor="middle"
                    fill="#45464F"
                    fontFamily="Ubuntu, sans-serif"
                    fontSize="8"
                  >
                    {room.name.length > 16 ? `${room.name.slice(0, 14)}…` : room.name}
                  </text>
                </g>
              </g>
            );
          })}

          {/* QR Checkpoints on this floor */}
          {showCheckpoints &&
            floorCheckpoints.map((cp) => {
              const node = CAMPUS_GRAPH.nodes[cp.nodeId];
              if (!node) return null;
              return (
                <g key={cp.id}>
                  <rect
                    x={node.x - 7}
                    y={node.y - 7}
                    width="14"
                    height="14"
                    rx="3"
                    fill="#0284C7"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  <text
                    x={node.x}
                    y={node.y - 12}
                    textAnchor="middle"
                    fill="#006591"
                    fontFamily="Space Mono, monospace"
                    fontSize="8.5"
                    fontWeight="700"
                  >
                    {cp.id}
                  </text>
                </g>
              );
            })}

          {/* Active Route Overlay */}
          {polylineStr && (
            <>
              <polyline
                points={polylineStr}
                fill="none"
                stroke="#BFDBFE"
                strokeWidth="10"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points={polylineStr}
                fill="none"
                stroke="#2563EB"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}

          {/* Destination Pin */}
          {destinationPoint && (
            <g transform={`translate(${destinationPoint.x}, ${destinationPoint.y})`}>
              <circle r="13" fill="#2563EB" fillOpacity="0.22" />
              <circle r="8" fill="#2563EB" stroke="#FFFFFF" strokeWidth="2.5" />
              <circle r="3" fill="#FFFFFF" />
            </g>
          )}

          {/* Active Step / Checkpoint Marker */}
          {activeMarker && (
            <g transform={`translate(${activeMarker.x}, ${activeMarker.y})`}>
              <circle r="16" fill="#0B1D46" fillOpacity="0.18" />
              <circle r="9" fill="#0B1D46" stroke="#FFFFFF" strokeWidth="2.5" />
              {activeMarker.label && (
                <>
                  <rect x="-24" y="13" width="48" height="16" rx="8" fill="#0B1D46" />
                  <text
                    x="0"
                    y="24"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontFamily="Space Mono, monospace"
                    fontSize="8.5"
                    fontWeight="700"
                  >
                    {activeMarker.label}
                  </text>
                </>
              )}
            </g>
          )}
        </g>
      </svg>
    </div>
  );
}
