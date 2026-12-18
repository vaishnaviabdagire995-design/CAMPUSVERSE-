import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Building2,
  Clock,
  Compass,
  FlaskConical,
  Layers,
  MapPin,
  MonitorPlay,
  Navigation,
  QrCode,
  Search,
  Sparkles,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { FLOOR_METADATA, getFloorLabel } from '../data/campusBlueprint';
import type { RoomCategory } from '../types/campus';

const CATEGORY_TABS: { id: 'all' | RoomCategory; label: string }[] = [
  { id: 'all', label: 'All Important' },
  { id: 'lab', label: 'Labs & Workshops' },
  { id: 'library', label: 'Libraries' },
  { id: 'office', label: 'Offices & Admin' },
  { id: 'amenity', label: 'Campus Facilities' },
  { id: 'studio', label: 'Visual Arts' },
];

export function SmartDashboard() {
  const {
    rooms,
    locations,
    announcements,
    recentRoomIds,
    startLabel,
    setActiveModule,
    setSelectedFloor,
    startNavigationToRoom,
    inspectRoomOnFloor,
  } = useCampus();

  const [queryText, setQueryText] = useState('');
  const [directoryTab, setDirectoryTab] = useState<'all' | RoomCategory>('all');

  const searchResults = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    if (!q) return [];
    return rooms
      .filter(
        (r) =>
          r.roomNumber.toLowerCase().includes(q) ||
          r.name.toLowerCase().includes(q) ||
          (r.department && r.department.toLowerCase().includes(q)) ||
          r.category.toLowerCase().includes(q) ||
          getFloorLabel(r.floor).toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [queryText, rooms]);

  const recentRooms = useMemo(() => {
    return recentRoomIds
      .map((id) => rooms.find((r) => r.id === id))
      .filter((r): r is NonNullable<typeof r> => Boolean(r));
  }, [recentRoomIds, rooms]);

  const filteredRooms = useMemo(() => {
    if (directoryTab === 'all') {
      return rooms.filter((r) =>
        ['rm-113', 'rm-012', 'rm-003', 'rm-216', 'rm-411', 'rm-006b', 'rm-019', 'rm-616', 'rm-304'].includes(
          r.id
        )
      );
    }
    return rooms.filter((r) => r.category === directoryTab).slice(0, 9);
  }, [directoryTab, rooms]);

  const activeNotices = useMemo(
    () => announcements.filter((a) => a.active).slice(0, 4),
    [announcements]
  );

  return (
    <div className="flex flex-col">
      {/* Hero & Smart Search Section */}
      <section className="bg-white border-b border-[#C5C6D0]">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 md:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between gap-6">
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#2563EB]">
                <span>Vasantdada Patil Pratishthan&apos;s College of Engineering &amp; Visual Arts</span>
                <span aria-hidden="true">·</span>
                <span>Sion, Mumbai</span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#0B1D46] text-balance">
                Your Campus. One Connected Wayfinding System.
              </h1>

              <p className="text-base text-[#45464F] max-w-2xl">
                Search any classroom, laboratory, studio, library, or office across Ground to Sixth Floor. Select a checkpoint or scan a QR marker for accurate indoor walking directions.
              </p>
            </div>

            {/* Smart Search Bar */}
            <div className="relative">
              <div className="flex items-center bg-white border border-[#C5C6D0] rounded-xl p-1.5 focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-[#DBE1FF]">
                <Search className="w-5 h-5 text-[#45464F] ml-3 shrink-0" />
                <input
                  type="search"
                  value={queryText}
                  onChange={(e) => setQueryText(e.target.value)}
                  aria-label="Search classrooms, labs, offices, or facilities"
                  placeholder="Search Room 113, Library, Exam Section 003, Lab 305, Seminar Hall..."
                  className="w-full px-3 py-2.5 text-sm md:text-base text-[#191C1E] placeholder:text-[#75767F] bg-transparent border-0 focus:outline-none"
                />
                {queryText && (
                  <button
                    type="button"
                    onClick={() => setQueryText('')}
                    className="px-3 py-2 text-xs font-medium text-[#45464F] hover:text-[#0B1D46]"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Instant Search Results Dropdown */}
              {searchResults.length > 0 && (
                <div className="mt-2 bg-white border border-[#C5C6D0] rounded-xl shadow-lg divide-y divide-[#ECEEF0] overflow-hidden">
                  {searchResults.map((room) => (
                    <div
                      key={room.id}
                      className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F7F9FB]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-code text-xs font-bold text-[#2563EB]">
                            {room.roomNumber}
                          </span>
                          <span className="font-display text-sm font-semibold text-[#0B1D46] truncate">
                            {room.name}
                          </span>
                        </div>
                        <p className="text-xs text-[#45464F] mt-0.5">
                          {getFloorLabel(room.floor)} · Wing {room.wing}
                          {room.areaSqm ? ` · ${room.areaSqm} sq.m` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => inspectRoomOnFloor(room.id)}
                          className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#C5C6D0] bg-white text-xs font-medium text-[#0B1D46] hover:bg-[#F2F4F6]"
                        >
                          Floor Plan
                        </button>
                        <button
                          type="button"
                          onClick={() => startNavigationToRoom(room.id)}
                          className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-medium hover:bg-[#0051D5]"
                        >
                          Directions
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {queryText.trim().length > 0 && searchResults.length === 0 && (
                <div className="mt-2 bg-white border border-[#C5C6D0] rounded-xl p-4 text-sm text-[#45464F]">
                  No rooms matched &ldquo;{queryText}&rdquo;. Try searching by room number (e.g. 001, 113, 216, 411) or open the floor maps below.
                </div>
              )}
            </div>

            {/* Primary Actions */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveModule('indoor-map')}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-[#2563EB] text-white text-sm font-medium hover:bg-[#0051D5] transition-colors"
              >
                <Layers className="w-4 h-4" />
                <span>Explore Floor Maps</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveModule('campus-map')}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-white border border-[#C5C6D0] text-[#0B1D46] text-sm font-medium hover:bg-[#F2F4F6] transition-colors"
              >
                <Compass className="w-4 h-4 text-[#2563EB]" />
                <span>Campus Overview Map</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveModule('qr')}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0B1D46] text-white text-sm font-medium hover:bg-[#19326E] transition-colors"
              >
                <QrCode className="w-4 h-4 text-[#38BDF8]" />
                <span>Scan QR Checkpoint</span>
              </button>
            </div>
          </div>

          {/* Right Panel: Current Checkpoint + Quick Floor Jump */}
          <div className="lg:col-span-5 bg-[#F2F4F6] border border-[#C5C6D0] rounded-xl p-5 flex flex-col justify-between gap-5">
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#45464F]">Current Starting Point</span>
                <button
                  type="button"
                  onClick={() => setActiveModule('qr')}
                  className="text-xs font-medium text-[#2563EB] hover:underline"
                >
                  Update via QR / Manual
                </button>
              </div>
              <div className="bg-white border border-[#C5C6D0] rounded-lg p-3.5 flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#DBE1FF] text-[#0B1D46] flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5 text-[#2563EB]" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold text-[#0B1D46] truncate">
                    {startLabel}
                  </p>
                  <p className="text-xs text-[#45464F]">
                    Indoor positioning uses verified checkpoints &amp; manual selection
                  </p>
                </div>
              </div>
            </div>

            {/* 7-Floor Quick Jump Grid */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-bold text-[#0B1D46]">
                  Official Floor Plans (AICTE Blueprint)
                </h2>
                <span className="font-mono-code text-xs text-[#45464F] tabular-nums">
                  7 FLOORS
                </span>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-7 lg:grid-cols-4 gap-2">
                {FLOOR_METADATA.map((f) => (
                  <button
                    key={f.floor}
                    type="button"
                    onClick={() => {
                      setSelectedFloor(f.floor);
                      setActiveModule('indoor-map');
                    }}
                    className="min-h-[44px] px-2.5 py-2 rounded-lg bg-white border border-[#C5C6D0] hover:border-[#2563EB] hover:bg-[#EFF6FF] text-center transition-colors"
                  >
                    <span className="font-mono-code text-xs font-bold text-[#0B1D46] block">
                      {f.shortLabel}
                    </span>
                    <span className="text-[11px] text-[#45464F]">
                      {rooms.filter((r) => r.floor === f.floor).length} rms
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Digital Signage Link */}
            <button
              type="button"
              onClick={() => setActiveModule('signage')}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-white border border-[#C5C6D0] hover:border-[#2563EB] flex items-center justify-between text-left transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <MonitorPlay className="w-4 h-4 text-[#2563EB]" />
                <span className="text-sm font-medium text-[#0B1D46]">
                  Open Campus Digital Signage
                </span>
              </div>
              <ArrowRight className="w-4 h-4 text-[#45464F]" />
            </button>
          </div>
        </div>
      </section>

      {/* Recently Searched & Quick Landmarks */}
      <section className="max-w-7xl mx-auto w-full px-4 md:px-6 py-8 flex flex-col gap-8">
        {recentRooms.length > 0 && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 text-sm font-display font-bold text-[#0B1D46]">
              <Clock className="w-4 h-4 text-[#2563EB]" />
              <h2>Recently Viewed &amp; Searched</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {recentRooms.slice(0, 3).map((room) => (
                <div
                  key={room.id}
                  className="bg-white border border-[#C5C6D0] rounded-xl p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <span className="font-mono-code text-xs font-bold text-[#2563EB]">
                      {room.roomNumber} · {getFloorLabel(room.floor)}
                    </span>
                    <p className="font-display text-sm font-semibold text-[#0B1D46] truncate mt-0.5">
                      {room.name}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => startNavigationToRoom(room.id)}
                    className="shrink-0 min-h-[40px] px-3 py-1.5 rounded-lg bg-[#EFF6FF] text-[#2563EB] hover:bg-[#2563EB] hover:text-white text-xs font-medium transition-colors"
                  >
                    Navigate
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Important Campus Locations */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#0B1D46]">
                Important Campus Locations
              </h2>
              <p className="text-sm text-[#45464F]">
                Verified essential offices, libraries, seminar halls, and student facilities.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('navigation')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2563EB] hover:underline self-start sm:self-auto"
            >
              <span>Open Route Planner</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {locations.map((loc) => (
              <div
                key={loc.id}
                className="bg-white border border-[#C5C6D0] rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-[#2563EB] transition-colors"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-medium text-[#2563EB]">
                      {loc.category} · {getFloorLabel(loc.floor)}
                    </span>
                    <span className="font-mono-code text-xs font-bold text-[#0B1D46]">
                      {loc.code}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#0B1D46]">
                    {loc.name}
                  </h3>
                  <p className="text-sm text-[#45464F]">{loc.description}</p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-[#ECEEF0]">
                  <button
                    type="button"
                    onClick={() => startNavigationToRoom(loc.targetRoomId)}
                    className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-medium hover:bg-[#0051D5]"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>Get Directions</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => inspectRoomOnFloor(loc.targetRoomId)}
                    className="min-h-[42px] px-3 py-2 rounded-lg border border-[#C5C6D0] text-xs font-medium text-[#0B1D46] hover:bg-[#F2F4F6]"
                  >
                    View Map
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Categorized Campus Directory */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#0B1D46]">
                Departments, Labs, Library &amp; Facilities
              </h2>
              <p className="text-sm text-[#45464F]">
                Filter spaces extracted directly from the AICTE Architectural Plan.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORY_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDirectoryTab(tab.id)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    directoryTab === tab.id
                      ? 'bg-[#0B1D46] text-white'
                      : 'bg-white border border-[#C5C6D0] text-[#45464F] hover:text-[#0B1D46]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredRooms.map((room) => (
              <div
                key={room.id}
                className="bg-white border border-[#C5C6D0] rounded-xl p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#45464F]">
                    <span>
                      {getFloorLabel(room.floor)} · Wing {room.wing}
                    </span>
                    <span className="font-mono-code font-bold text-[#0B1D46]">
                      {room.roomNumber}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#0B1D46] mt-1">
                    {room.name}
                  </h3>
                  <p className="text-xs text-[#45464F] mt-1 line-clamp-2">
                    {room.description}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#ECEEF0]">
                  <span className="font-mono-code text-xs text-[#45464F] tabular-nums">
                    {room.areaSqm ? `${room.areaSqm} sq.m` : room.category}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => inspectRoomOnFloor(room.id)}
                      className="text-xs font-medium text-[#0B1D46] hover:underline"
                    >
                      Floor Plan
                    </button>
                    <button
                      type="button"
                      onClick={() => startNavigationToRoom(room.id)}
                      className="text-xs font-medium text-[#2563EB] hover:underline"
                    >
                      Directions
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Announcements & Digital Signage Preview */}
        <div className="bg-white border border-[#C5C6D0] rounded-xl p-5 md:p-6 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Bell className="w-5 h-5 text-[#2563EB]" />
              <div>
                <h2 className="font-display text-xl font-bold text-[#0B1D46]">
                  Campus Announcements &amp; Notices
                </h2>
                <p className="text-xs text-[#45464F]">
                  Synced live with Digital Signage · Sample campus notices shown until updated by Admin
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('signage')}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg bg-[#0B1D46] text-white text-xs font-medium hover:bg-[#2563EB] self-start sm:self-auto"
            >
              <MonitorPlay className="w-4 h-4" />
              <span>Full Signage Display</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {activeNotices.map((notice) => (
              <div
                key={notice.id}
                className="bg-[#F7F9FB] border border-[#C5C6D0] rounded-lg p-4 flex flex-col justify-between gap-2.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span
                      className={`font-semibold uppercase tracking-wide ${
                        notice.priority === 'urgent'
                          ? 'text-[#BA1A1A]'
                          : notice.priority === 'high'
                          ? 'text-[#B45309]'
                          : 'text-[#2563EB]'
                      }`}
                    >
                      {notice.category}
                      {notice.isSample ? ' · Sample' : ''}
                    </span>
                    {notice.eventDate && (
                      <span className="font-mono-code text-[#45464F]">
                        {notice.eventDate}
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-sm font-bold text-[#0B1D46] mt-1">
                    {notice.title}
                  </h3>
                  <p className="text-xs text-[#45464F] mt-1">{notice.body}</p>
                </div>
                {notice.locationLabel && (
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0] text-xs">
                    <span className="text-[#45464F] truncate">{notice.locationLabel}</span>
                    {notice.targetRoomId && (
                      <button
                        type="button"
                        onClick={() => startNavigationToRoom(notice.targetRoomId!)}
                        className="shrink-0 font-medium text-[#2563EB] hover:underline"
                      >
                        Navigate
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Visitor Assistance Banner */}
        <div className="bg-[#0B1D46] text-white rounded-xl p-6 md:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
          <div className="flex flex-col gap-2 max-w-2xl">
            <div className="flex items-center gap-2 text-[#89CEFF] text-xs font-medium">
              <Sparkles className="w-4 h-4" />
              <span>First-Time Visitor Guidance</span>
            </div>
            <h2 className="font-display text-xl md:text-2xl font-bold">
              Visiting VPPCOE &amp; VA for admissions, exams, or visual arts exhibitions?
            </h2>
            <p className="text-sm text-[#DAE1FF]">
              Start at the Main Gate Reception checkpoint for instant turn-by-turn routes to Admissions (012–013), Exam Section (003), Central Library (113), or Seminar Hall (216).
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => startNavigationToRoom('rm-012')}
              className="min-h-[44px] px-4 py-2.5 rounded-lg bg-[#2563EB] text-white text-sm font-medium hover:bg-[#0051D5]"
            >
              Directions to Admissions (012)
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('indoor-map')}
              className="min-h-[44px] px-4 py-2.5 rounded-lg bg-white text-[#0B1D46] text-sm font-medium hover:bg-[#F2F4F6]"
            >
              Browse All 7 Floors
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
