import { useEffect, useMemo, useState } from 'react';
import {
  Accessibility,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  CornerUpLeft,
  CornerUpRight,
  Flag,
  Footprints,
  MapPin,
  Navigation,
  QrCode,
  Search,
  Square,
  TrendingUp,
} from 'lucide-react';
import { FloorBlueprintSvg } from '../components/FloorBlueprintSvg';
import { useCampus } from '../context/CampusContext';
import { getFloorLabel } from '../data/campusBlueprint';
import type { RoutePreference } from '../data/navigationGraph';
import type { FloorLevel, RouteStep } from '../types/campus';

function StepIcon({ maneuver }: { maneuver: RouteStep['maneuver'] }) {
  switch (maneuver) {
    case 'left':
      return <CornerUpLeft className="w-6 h-6" />;
    case 'right':
      return <CornerUpRight className="w-6 h-6" />;
    case 'lift':
    case 'stairs':
      return <TrendingUp className="w-6 h-6" />;
    case 'arrive':
      return <Flag className="w-6 h-6" />;
    default:
      return <ArrowUpRight className="w-6 h-6" />;
  }
}

export function NavigationExperience() {
  const {
    rooms,
    checkpoints,
    startNodeId,
    startLabel,
    setStartNode,
    routePreference,
    setRoutePreference,
    activeRoute,
    isNavigating,
    currentStepIndex,
    setCurrentStepIndex,
    beginTurnByTurn,
    endNavigation,
    startNavigationToRoom,
    setActiveModule,
  } = useCampus();

  const [destSearch, setDestSearch] = useState('');
  const [mapFloor, setMapFloor] = useState<FloorLevel>(0);

  const currentStep = activeRoute?.steps[currentStepIndex] || activeRoute?.steps[0] || null;
  const arrived = currentStep?.maneuver === 'arrive';

  // Keep floor view synced to current step automatically when stepping through route
  useEffect(() => {
    if (currentStep) {
      setMapFloor(currentStep.floor);
    }
  }, [currentStep]);

  const filteredDestinations = useMemo(() => {
    const q = destSearch.trim().toLowerCase();
    if (!q) return rooms.slice(0, 12);
    return rooms
      .filter(
        (r) =>
          r.roomNumber.toLowerCase().includes(q) ||
          r.name.toLowerCase().includes(q) ||
          getFloorLabel(r.floor).toLowerCase().includes(q)
      )
      .slice(0, 15);
  }, [rooms, destSearch]);

  const routePointsForFloor = activeRoute?.floorPaths[mapFloor] || [];

  const destPoint =
    activeRoute && activeRoute.destinationRoom.floor === mapFloor
      ? {
          x: activeRoute.destinationRoom.geometry?.labelX ?? 750,
          y: activeRoute.destinationRoom.geometry?.labelY ?? 450,
        }
      : null;

  const activeMarker =
    currentStep && currentStep.floor === mapFloor
      ? { x: currentStep.x, y: currentStep.y, label: 'YOU' }
      : null;

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left Navigation Controls & Turn-by-Turn Panel */}
      <aside className="lg:col-span-5 xl:col-span-4 flex flex-col gap-4 order-2 lg:order-1">
        {/* Origin & Destination Card */}
        <section className="bg-white border border-[#C5C6D0] rounded-xl p-4 flex flex-col gap-3">
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="nav-start-cp" className="text-xs font-medium text-[#45464F]">
                Starting Point (Checkpoint / Entrance)
              </label>
              <button
                type="button"
                onClick={() => setActiveModule('qr')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:underline"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Scan QR</span>
              </button>
            </div>
            <select
              id="nav-start-cp"
              value={startNodeId}
              onChange={(e) => {
                const cp = checkpoints.find((c) => c.nodeId === e.target.value);
                setStartNode(
                  e.target.value,
                  cp ? cp.label : e.target.selectedOptions[0]?.text || 'Selected Node',
                  cp || null
                );
              }}
              className="mt-1 w-full min-h-[42px] px-3 py-2 rounded-lg border border-[#C5C6D0] bg-[#F7F9FB] text-sm text-[#0B1D46] font-medium"
            >
              {checkpoints.map((cp) => (
                <option key={cp.id} value={cp.nodeId}>
                  {cp.label} ({getFloorLabel(cp.floor)})
                </option>
              ))}
              {!checkpoints.some((c) => c.nodeId === startNodeId) && (
                <option value={startNodeId}>{startLabel}</option>
              )}
            </select>
          </div>

          <div>
            <label htmlFor="nav-dest-room" className="text-xs font-medium text-[#45464F]">
              Destination Room or Facility
            </label>
            <div className="mt-1 flex items-center bg-[#F7F9FB] border border-[#C5C6D0] rounded-lg px-2.5">
              <Search className="w-4 h-4 text-[#45464F] shrink-0" />
              <input
                type="search"
                value={destSearch}
                onChange={(e) => setDestSearch(e.target.value)}
                placeholder="Filter by room number or name..."
                className="w-full py-2 px-2 text-xs bg-transparent border-0 focus:outline-none text-[#191C1E]"
              />
            </div>
            <select
              id="nav-dest-room"
              value={activeRoute?.destinationRoom.id || ''}
              onChange={(e) => startNavigationToRoom(e.target.value)}
              className="mt-2 w-full min-h-[42px] px-3 py-2 rounded-lg border border-[#C5C6D0] bg-white text-sm font-display font-semibold text-[#0B1D46]"
            >
              {activeRoute &&
                !filteredDestinations.some((r) => r.id === activeRoute.destinationRoom.id) && (
                  <option value={activeRoute.destinationRoom.id}>
                    {activeRoute.destinationRoom.roomNumber} — {activeRoute.destinationRoom.name} ({getFloorLabel(activeRoute.destinationRoom.floor)})
                  </option>
                )}
              {filteredDestinations.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.roomNumber} — {r.name} ({getFloorLabel(r.floor)})
                </option>
              ))}
            </select>
          </div>

          {/* Route Mode Selector */}
          <div className="grid grid-cols-3 gap-1.5 pt-1">
            {(
              [
                { id: 'balanced', label: 'Fastest', icon: Footprints },
                { id: 'accessible', label: 'Use Lifts', icon: Accessibility },
                { id: 'stairs-only', label: 'Stairs Only', icon: TrendingUp },
              ] as { id: RoutePreference; label: string; icon: typeof Footprints }[]
            ).map((opt) => {
              const Icon = opt.icon;
              const active = routePreference === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRoutePreference(opt.id)}
                  className={`min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1 transition-colors ${
                    active
                      ? 'bg-[#0B1D46] text-white'
                      : 'bg-[#F2F4F6] text-[#45464F] hover:text-[#0B1D46]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Route Metrics + Start / End Navigation Controls */}
        {activeRoute && (
          <section className="bg-white border border-[#C5C6D0] rounded-xl p-4 flex flex-col gap-3">
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-[#F2F4F6] rounded-lg p-2.5">
                <span className="text-[11px] text-[#45464F] block">Est. Distance</span>
                <span className="font-mono-code text-sm font-bold text-[#0B1D46] tabular-nums">
                  {activeRoute.totalDistanceMeters} m
                </span>
              </div>
              <div className="bg-[#F2F4F6] rounded-lg p-2.5">
                <span className="text-[11px] text-[#45464F] block">Est. Walk</span>
                <span className="font-mono-code text-sm font-bold text-[#0B1D46] tabular-nums">
                  {activeRoute.estimatedMinutes} min
                </span>
              </div>
              <div className="bg-[#F2F4F6] rounded-lg p-2.5">
                <span className="text-[11px] text-[#45464F] block">Floors</span>
                <span className="font-mono-code text-sm font-bold text-[#2563EB] tabular-nums">
                  {activeRoute.floorsTraversed.length > 1
                    ? `${activeRoute.floorsTraversed[0]}→${activeRoute.floorsTraversed[activeRoute.floorsTraversed.length - 1]}`
                    : `Floor ${activeRoute.floorsTraversed[0]}`}
                </span>
              </div>
            </div>

            {!isNavigating ? (
              <button
                type="button"
                onClick={beginTurnByTurn}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#2563EB] text-white font-display text-base font-bold hover:bg-[#0051D5]"
              >
                <Navigation className="w-5 h-5" />
                <span>Start Navigation</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={endNavigation}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#BA1A1A] text-white font-display text-sm font-bold hover:bg-[#93000A]"
              >
                <Square className="w-4 h-4 fill-current" />
                <span>End Navigation</span>
              </button>
            )}
          </section>
        )}

        {/* Active Turn-by-Turn Instruction Card */}
        {activeRoute && currentStep && (
          <section
            className={`rounded-xl p-5 flex flex-col gap-4 ${
              arrived
                ? 'bg-[#DCFCE7] border border-[#15803D] text-[#14532D]'
                : 'bg-[#0B1D46] text-white'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`font-mono-code text-xs font-bold ${
                  arrived ? 'text-[#15803D]' : 'text-[#89CEFF]'
                }`}
              >
                STEP {currentStepIndex + 1} OF {activeRoute.steps.length}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-md text-xs font-medium ${
                  arrived ? 'bg-[#15803D] text-white' : 'bg-[#2563EB] text-white'
                }`}
              >
                {getFloorLabel(currentStep.floor)}
              </span>
            </div>

            <div className="flex items-start gap-3.5">
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                  arrived ? 'bg-[#15803D] text-white' : 'bg-[#2563EB] text-white'
                }`}
              >
                {arrived ? <CheckCircle2 className="w-6 h-6" /> : <StepIcon maneuver={currentStep.maneuver} />}
              </div>
              <div>
                <h2 className="font-display text-lg font-bold leading-snug">
                  {currentStep.title}
                </h2>
                <p
                  className={`text-sm mt-1 ${
                    arrived ? 'text-[#14532D]' : 'text-[#DAE1FF]'
                  }`}
                >
                  {currentStep.instruction}
                </p>
              </div>
            </div>

            {(currentStep.maneuver === 'lift' || currentStep.maneuver === 'stairs') && (
              <div className="bg-[#FEF3C7] text-[#78350F] rounded-lg p-3 text-xs font-medium">
                Floor Transition: {getFloorLabel(currentStep.fromFloor ?? 0)} →{' '}
                {getFloorLabel(currentStep.toFloor ?? 0)}
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/15">
              <button
                type="button"
                disabled={currentStepIndex === 0}
                onClick={() => setCurrentStepIndex(Math.max(0, currentStepIndex - 1))}
                className="min-h-[44px] px-3 py-2 rounded-lg inline-flex items-center gap-1.5 text-sm font-medium disabled:opacity-40 hover:bg-white/10"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              <button
                type="button"
                disabled={currentStepIndex >= activeRoute.steps.length - 1}
                onClick={() =>
                  setCurrentStepIndex(
                    Math.min(activeRoute.steps.length - 1, currentStepIndex + 1)
                  )
                }
                className={`min-h-[44px] px-4 py-2 rounded-lg inline-flex items-center gap-1.5 text-sm font-medium disabled:opacity-40 ${
                  arrived
                    ? 'bg-[#15803D] text-white'
                    : 'bg-[#2563EB] text-white hover:bg-[#0051D5]'
                }`}
              >
                <span>{currentStepIndex === activeRoute.steps.length - 2 ? 'Confirm Arrival' : 'Next'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        )}

        {/* Full Step Checklist */}
        {activeRoute && (
          <section className="bg-white border border-[#C5C6D0] rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-[#ECEEF0] flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-[#0B1D46]">
                Turn-by-Turn Steps
              </h3>
              <span className="text-xs text-[#45464F]">Tap any step to preview</span>
            </div>
            <ol className="divide-y divide-[#ECEEF0] max-h-[260px] overflow-y-auto">
              {activeRoute.steps.map((s, idx) => {
                const active = idx === currentStepIndex;
                return (
                  <li key={idx}>
                    <button
                      type="button"
                      onClick={() => setCurrentStepIndex(idx)}
                      className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 min-h-[44px] transition-colors ${
                        active ? 'bg-[#EFF6FF]' : 'hover:bg-[#F7F9FB]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#0B1D46] truncate">
                          {idx + 1}. {s.title}
                        </p>
                        <p className="text-[11px] text-[#45464F]">
                          {getFloorLabel(s.floor)}
                        </p>
                      </div>
                      <span className="font-mono-code text-xs text-[#45464F] shrink-0 tabular-nums">
                        {s.distanceMeters > 0 ? `${s.distanceMeters} m` : '—'}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
        )}
      </aside>

      {/* Right Interactive Route Map Canvas */}
      <section className="lg:col-span-7 xl:col-span-8 flex flex-col gap-3 order-1 lg:order-2">
        <div className="bg-white border border-[#C5C6D0] rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-medium text-[#0B1D46]">
            <MapPin className="w-4 h-4 text-[#2563EB]" />
            <span>
              Viewing Floor: <strong>{getFloorLabel(mapFloor)}</strong>
            </span>
          </div>

          {/* Floor Context Tabs (highlights floors used in this route) */}
          <div className="flex flex-wrap gap-1">
            {([0, 1, 2, 3, 4, 5, 6] as FloorLevel[]).map((f) => {
              const inRoute = activeRoute?.floorsTraversed.includes(f);
              const active = mapFloor === f;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => setMapFloor(f)}
                  className={`min-h-[36px] px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#0B1D46] text-white'
                      : inRoute
                      ? 'bg-[#DBE1FF] text-[#0B1D46]'
                      : 'bg-[#F2F4F6] text-[#45464F] hover:text-[#0B1D46]'
                  }`}
                >
                  {f === 0 ? 'G' : `${f}F`}
                </button>
              );
            })}
          </div>
        </div>

        <FloorBlueprintSvg
          floor={mapFloor}
          rooms={rooms}
          selectedRoomId={activeRoute?.destinationRoom.id}
          onSelectRoom={(rm) => startNavigationToRoom(rm.id)}
          routePoints={routePointsForFloor}
          activeMarker={activeMarker}
          destinationPoint={destPoint}
          checkpoints={checkpoints}
          showCheckpoints={true}
          heightClass="h-[380px] sm:h-[520px] lg:h-[620px]"
        />

        <p className="text-xs text-[#45464F]">
          Note: Indoor positioning does not rely on simulated GPS. Your position updates as you advance instructions or scan physical campus QR checkpoints.
        </p>
      </section>
    </div>
  );
}
