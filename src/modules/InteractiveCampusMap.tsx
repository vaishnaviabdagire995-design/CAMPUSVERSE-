import { useMemo, useState } from 'react';
import {
  Building2,
  Layers,
  MapPin,
  Navigation,
  QrCode,
  ZoomIn,
  ZoomOut,
  Maximize2,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { FLOOR_METADATA, getFloorLabel } from '../data/campusBlueprint';
import type { FloorLevel } from '../types/campus';

interface ZoneMeta {
  id: string;
  title: string;
  subtitle: string;
  code: string;
  description: string;
  targetRoomId: string;
  floor: FloorLevel;
}

const CAMPUS_ZONES: ZoneMeta[] = [
  {
    id: 'wing-a',
    title: 'Wing A — Main Academic Block',
    subtitle: 'Ground – 6th Floor · Administration, Library & Halls',
    code: 'WING A',
    description:
      'Houses Reception (016), Principal & Admin Offices (010–015), Computer Centre (019), Central Library (113), Seminar Hall (216), Visual Arts Display (411–412), and Digital Library (616).',
    targetRoomId: 'rm-113',
    floor: 1,
  },
  {
    id: 'wing-b',
    title: 'Wing B — Engineering & Studios Wing',
    subtitle: 'Ground – 6th Floor · Workshops, Labs & Studios',
    code: 'WING B',
    description:
      'Houses Central Workshop (001), Exam Section (003), Canteen (006-B), Engineering Labs (101–109, 201–207, 301–307), Drawing Hall (402–403), and Seminar Hall (602).',
    targetRoomId: 'rm-304',
    floor: 3,
  },
  {
    id: 'central-core',
    title: 'Central Core — Lifts & Staircase Hub',
    subtitle: 'Ground – 6th Floor · Vertical Circulation',
    code: 'CORE',
    description:
      'Connects Wing A and Wing B across all 7 levels with two Central Lifts (1 & 2), the Central Staircase, and washrooms on every floor.',
    targetRoomId: 'rm-010',
    floor: 0,
  },
  {
    id: 'courtyard-ramp',
    title: 'Open-to-Sky Courtyard & Ramp Entrance',
    subtitle: 'Ground Floor · Step-Free Arrival & Gathering Space',
    code: 'COURTYARD',
    description:
      'Central open courtyard bordered by the Ground Floor accessible ramp, Exam Section (003), and Tutorial Room (004).',
    targetRoomId: 'rm-003',
    floor: 0,
  },
];

export function InteractiveCampusMap() {
  const {
    rooms,
    startLabel,
    selectedFloor,
    setSelectedFloor,
    setActiveModule,
    startNavigationToRoom,
    inspectRoomOnFloor,
  } = useCampus();

  const [selectedZoneId, setSelectedZoneId] = useState<string>('wing-a');
  const [zoom, setZoom] = useState(1);

  const selectedZone = useMemo(
    () => CAMPUS_ZONES.find((z) => z.id === selectedZoneId) || CAMPUS_ZONES[0],
    [selectedZoneId]
  );

  const floorRooms = useMemo(
    () => rooms.filter((r) => r.floor === selectedFloor),
    [rooms, selectedFloor]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Sidebar */}
      <aside className="lg:col-span-4 flex flex-col gap-4 order-2 lg:order-1">
        {/* Starting Checkpoint */}
        <div className="bg-white border border-[#C5C6D0] rounded-xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#DBE1FF] text-[#0B1D46] flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4 text-[#2563EB]" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-[#45464F]">Starting Point</p>
              <p className="text-sm font-medium text-[#0B1D46] truncate">{startLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveModule('qr')}
            className="shrink-0 text-xs font-medium text-[#2563EB] hover:underline"
          >
            QR / Change
          </button>
        </div>

        {/* Selected Zone Details */}
        <div className="bg-white border border-[#C5C6D0] rounded-xl p-5 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-xs font-medium text-[#2563EB]">Selected Campus Zone</span>
              <h1 className="font-display text-xl font-bold text-[#0B1D46] mt-0.5">
                {selectedZone.title}
              </h1>
              <p className="text-xs text-[#45464F] mt-0.5">{selectedZone.subtitle}</p>
            </div>
            <span className="font-mono-code text-xs font-bold px-2 py-1 rounded bg-[#DBE1FF] text-[#0B1D46]">
              {selectedZone.code}
            </span>
          </div>

          <p className="text-sm text-[#45464F]">{selectedZone.description}</p>

          <div className="grid grid-cols-2 gap-2 text-xs bg-[#F2F4F6] rounded-lg p-3">
            <div>
              <span className="text-[#45464F] block">Active Floor View</span>
              <span className="font-mono-code font-bold text-[#0B1D46]">
                {getFloorLabel(selectedFloor)}
              </span>
            </div>
            <div>
              <span className="text-[#45464F] block">Rooms on Floor</span>
              <span className="font-mono-code font-bold text-[#0B1D46] tabular-nums">
                {floorRooms.length} spaces
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => startNavigationToRoom(selectedZone.targetRoomId)}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#2563EB] text-white text-sm font-medium hover:bg-[#0051D5]"
            >
              <Navigation className="w-4 h-4" />
              <span>Get Directions</span>
            </button>
            <button
              type="button"
              onClick={() => {
                inspectRoomOnFloor(selectedZone.targetRoomId);
              }}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-[#C5C6D0] text-[#0B1D46] text-sm font-medium hover:bg-[#F2F4F6]"
            >
              <Layers className="w-4 h-4 text-[#2563EB]" />
              <span>Open Official Floor Plan</span>
            </button>
          </div>
        </div>

        {/* Zone Quick List */}
        <div className="bg-white border border-[#C5C6D0] rounded-xl p-4 flex flex-col gap-2">
          <h2 className="font-display text-sm font-bold text-[#0B1D46]">Campus Zones</h2>
          {CAMPUS_ZONES.map((z) => (
            <button
              key={z.id}
              type="button"
              onClick={() => setSelectedZoneId(z.id)}
              className={`w-full text-left px-3 py-2.5 rounded-lg border text-xs transition-colors ${
                selectedZoneId === z.id
                  ? 'bg-[#EFF6FF] border-[#2563EB] text-[#0B1D46]'
                  : 'bg-[#F7F9FB] border-transparent text-[#45464F] hover:border-[#C5C6D0]'
              }`}
            >
              <span className="font-display font-bold block">{z.title}</span>
              <span className="text-[11px]">{z.subtitle}</span>
            </button>
          ))}
        </div>
      </aside>

      {/* Right Interactive Campus Map Canvas */}
      <section className="lg:col-span-8 flex flex-col gap-3 order-1 lg:order-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-[#C5C6D0] text-xs text-[#0B1D46]">
            <Building2 className="w-4 h-4 text-[#2563EB]" />
            <span>
              Official AICTE Building Footprint (Wings A &amp; B) · Illustrative Outdoor Campus Surround
            </span>
          </div>

          <div
            className="flex flex-wrap items-center gap-1 bg-white border border-[#C5C6D0] rounded-lg p-1"
            role="group"
            aria-label="Floor selector"
          >
            {FLOOR_METADATA.map((f) => (
              <button
                key={f.floor}
                type="button"
                onClick={() => setSelectedFloor(f.floor)}
                className={`min-h-[34px] px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  selectedFloor === f.floor
                    ? 'bg-[#0B1D46] text-white'
                    : 'text-[#45464F] hover:text-[#0B1D46]'
                }`}
              >
                {f.shortLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="relative bg-white border border-[#C5C6D0] rounded-xl overflow-hidden min-h-[380px] sm:min-h-[500px] flex items-center justify-center">
          <svg
            viewBox="0 0 860 540"
            className="w-full h-full max-h-[560px] transition-transform duration-150"
            style={{ transform: `scale(${zoom})` }}
            role="img"
            aria-label="Interactive VPPCOE and VA Campus Map"
          >
            <rect width="860" height="540" fill="#F7F9FB" />
            <path
              d="M0 90 H860 M0 180 H860 M0 270 H860 M0 360 H860 M0 450 H860 M172 0 V540 M344 0 V540 M516 0 V540 M688 0 V540"
              stroke="#ECEEF0"
              strokeWidth="1"
            />

            {/* Illustrative Campus Boundary & Eastern Express Highway Edge */}
            <rect
              x="30"
              y="26"
              width="800"
              height="470"
              rx="22"
              fill="none"
              stroke="#D8DADC"
              strokeWidth="8"
            />
            <text
              x="430"
              y="522"
              textAnchor="middle"
              fill="#45464F"
              fontFamily="Space Mono, monospace"
              fontSize="11"
            >
              ILLUSTRATIVE CAMPUS PERIMETER · PADMABHUSHAN VASANTDADA PATIL MARG, SION
            </text>

            {/* Open to Sky Courtyard */}
            <g onClick={() => setSelectedZoneId('courtyard-ramp')} className="cursor-pointer">
              <rect
                x="230"
                y="310"
                width="200"
                height="135"
                rx="16"
                fill={selectedZoneId === 'courtyard-ramp' ? '#BBF7D0' : '#DCFCE7'}
                stroke={selectedZoneId === 'courtyard-ramp' ? '#15803D' : '#86EFAC'}
                strokeWidth={selectedZoneId === 'courtyard-ramp' ? 3 : 1.5}
              />
              <text
                x="330"
                y="376"
                textAnchor="middle"
                fill="#14532D"
                fontFamily="Space Grotesk, sans-serif"
                fontSize="13"
                fontWeight="700"
              >
                Open-to-Sky Courtyard
              </text>
              <text
                x="330"
                y="394"
                textAnchor="middle"
                fill="#14532D"
                fontFamily="Ubuntu, sans-serif"
                fontSize="11"
              >
                Ramp Entrance &amp; Lawn
              </text>
            </g>

            {/* Wing B (End Cap + Diagonal) */}
            <g onClick={() => setSelectedZoneId('wing-b')} className="cursor-pointer">
              <path
                d="M 85 75 H 215 L 440 245 L 385 315 L 185 190 V 295 H 85 Z"
                fill={selectedZoneId === 'wing-b' ? '#DBE1FF' : '#FFFFFF'}
                stroke={selectedZoneId === 'wing-b' ? '#2563EB' : '#0B1D46'}
                strokeWidth={selectedZoneId === 'wing-b' ? 3 : 2}
                strokeLinejoin="round"
              />
              <text
                x="140"
                y="150"
                textAnchor="middle"
                fill="#0B1D46"
                fontFamily="Space Grotesk, sans-serif"
                fontSize="14"
                fontWeight="700"
              >
                WING B
              </text>
              <text
                x="285"
                y="215"
                textAnchor="middle"
                fill="#0B1D46"
                fontFamily="Space Grotesk, sans-serif"
                fontSize="13"
                fontWeight="700"
                transform="rotate(35 285 215)"
              >
                Labs · Studios · Canteen
              </text>
            </g>

            {/* Central Core */}
            <g onClick={() => setSelectedZoneId('central-core')} className="cursor-pointer">
              <rect
                x="415"
                y="235"
                width="95"
                height="95"
                rx="10"
                fill={selectedZoneId === 'central-core' ? '#DBE1FF' : '#F2F4F6'}
                stroke={selectedZoneId === 'central-core' ? '#2563EB' : '#0B1D46'}
                strokeWidth={selectedZoneId === 'central-core' ? 3 : 2}
              />
              <text
                x="462"
                y="278"
                textAnchor="middle"
                fill="#0B1D46"
                fontFamily="Space Grotesk, sans-serif"
                fontSize="12"
                fontWeight="700"
              >
                Central Core
              </text>
              <text
                x="462"
                y="296"
                textAnchor="middle"
                fill="#45464F"
                fontFamily="Space Mono, monospace"
                fontSize="10"
              >
                2 Lifts · Stairs
              </text>
            </g>

            {/* Wing A */}
            <g onClick={() => setSelectedZoneId('wing-a')} className="cursor-pointer">
              <rect
                x="465"
                y="330"
                width="330"
                height="115"
                rx="12"
                fill={selectedZoneId === 'wing-a' ? '#DBE1FF' : '#FFFFFF'}
                stroke={selectedZoneId === 'wing-a' ? '#2563EB' : '#0B1D46'}
                strokeWidth={selectedZoneId === 'wing-a' ? 3 : 2}
              />
              <text
                x="630"
                y="382"
                textAnchor="middle"
                fill="#0B1D46"
                fontFamily="Space Grotesk, sans-serif"
                fontSize="16"
                fontWeight="700"
              >
                WING A (Main Academic Block)
              </text>
              <text
                x="630"
                y="404"
                textAnchor="middle"
                fill="#45464F"
                fontFamily="Space Mono, monospace"
                fontSize="11"
              >
                {getFloorLabel(selectedFloor)} · {floorRooms.filter((r) => r.wing === 'A').length} Wing A Rooms
              </text>
            </g>

            {/* Main Gate Marker */}
            <circle cx="630" cy="482" r="10" fill="#0B1D46" stroke="#FFFFFF" strokeWidth="2.5" />
            <rect x="550" y="452" width="160" height="22" rx="11" fill="#0B1D46" />
            <text
              x="630"
              y="467"
              textAnchor="middle"
              fill="#FFFFFF"
              fontFamily="Ubuntu, sans-serif"
              fontSize="11"
              fontWeight="500"
            >
              Main Reception Arrival
            </text>

            {/* QR Checkpoint Indicator */}
            <rect x="453" y="340" width="16" height="16" rx="4" fill="#0284C7" stroke="#FFFFFF" strokeWidth="2" />
            <text
              x="461"
              y="370"
              textAnchor="middle"
              fill="#006591"
              fontFamily="Space Mono, monospace"
              fontSize="10"
              fontWeight="700"
            >
              QR-GF-LIFT
            </text>
          </svg>

          {/* Zoom Controls */}
          <div className="absolute bottom-3 right-3 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.5, +(z + 0.15).toFixed(2)))}
              aria-label="Zoom in campus map"
              className="w-11 h-11 rounded-lg bg-white border border-[#C5C6D0] text-[#0B1D46] flex items-center justify-center shadow-sm hover:bg-[#F2F4F6]"
            >
              <ZoomIn className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.85, +(z - 0.15).toFixed(2)))}
              aria-label="Zoom out campus map"
              className="w-11 h-11 rounded-lg bg-white border border-[#C5C6D0] text-[#0B1D46] flex items-center justify-center shadow-sm hover:bg-[#F2F4F6]"
            >
              <ZoomOut className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              aria-label="Reset campus zoom"
              className="w-11 h-11 rounded-lg bg-white border border-[#C5C6D0] text-[#2563EB] flex items-center justify-center shadow-sm hover:bg-[#F2F4F6]"
            >
              <Maximize2 className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#45464F]">
          <span>Click any wing or courtyard zone to inspect details or jump directly to its indoor floor plan.</span>
          <button
            type="button"
            onClick={() => setActiveModule('qr')}
            className="inline-flex items-center gap-1.5 font-medium text-[#2563EB] hover:underline"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>Scan a physical QR checkpoint</span>
          </button>
        </div>
      </section>
    </div>
  );
}
