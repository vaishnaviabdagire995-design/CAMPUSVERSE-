import { useEffect, useMemo, useState } from 'react';
import {
  AlertOctagon,
  Calendar,
  Maximize2,
  Minimize2,
  MonitorPlay,
  Navigation,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import type { AnnouncementCategory } from '../types/campus';

const CATEGORY_LABELS: Record<'all' | AnnouncementCategory, string> = {
  all: 'All Notices',
  emergency: 'Emergency',
  exam: 'Examination',
  event: 'Upcoming Events',
  department: 'Department',
  announcement: 'Announcements',
  info: 'Important Info',
};

export function DigitalSignage({
  fullscreen,
  onToggleFullscreen,
}: {
  fullscreen: boolean;
  onToggleFullscreen: (val: boolean) => void;
}) {
  const { announcements, startNavigationToRoom } = useCampus();
  const [filter, setFilter] = useState<'all' | AnnouncementCategory>('all');
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [clock, setClock] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setClock(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  const signageItems = useMemo(
    () => announcements.filter((a) => a.active && a.showOnSignage),
    [announcements]
  );

  const urgentAlerts = useMemo(
    () => signageItems.filter((a) => a.priority === 'urgent' || a.category === 'emergency'),
    [signageItems]
  );

  const filteredItems = useMemo(() => {
    if (filter === 'all') return signageItems;
    return signageItems.filter((a) => a.category === filter);
  }, [signageItems, filter]);

  // Rotate featured notice in large-screen display mode every 8 seconds
  useEffect(() => {
    if (!fullscreen || signageItems.length <= 1) return;
    const timer = setInterval(() => {
      setSpotlightIndex((prev) => (prev + 1) % signageItems.length);
    }, 8000);
    return () => clearInterval(timer);
  }, [fullscreen, signageItems.length]);

  const timeString = clock.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateString = clock.toLocaleDateString([], {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  if (fullscreen) {
    const spotlight = signageItems[spotlightIndex] || signageItems[0];
    return (
      <div className="min-h-screen bg-[#0B1D46] text-white p-6 md:p-10 flex flex-col justify-between gap-6">
        {/* Top Kiosk Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/15">
          <div className="flex items-center gap-3">
            <MonitorPlay className="w-8 h-8 text-[#38BDF8]" />
            <div>
              <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
                CAMPUSVERSE DIGITAL SIGNAGE
              </h1>
              <p className="text-xs md:text-sm text-[#DAE1FF]">
                Vasantdada Patil Pratishthan&apos;s College of Engineering &amp; Visual Arts, Mumbai
              </p>
            </div>
          </div>

          <div className="flex items-center gap-5">
            <div className="text-right">
              <div className="font-mono-code text-2xl font-bold tabular-nums">{timeString}</div>
              <div className="text-xs text-[#DAE1FF]">{dateString}</div>
            </div>
            <button
              type="button"
              onClick={() => onToggleFullscreen(false)}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm font-medium inline-flex items-center gap-2"
            >
              <Minimize2 className="w-4 h-4" />
              <span>Exit Display Mode</span>
            </button>
          </div>
        </header>

        {/* Urgent Banner */}
        {urgentAlerts.length > 0 && (
          <div className="bg-[#BA1A1A] text-white rounded-xl p-4 flex items-center gap-3">
            <AlertOctagon className="w-6 h-6 shrink-0" />
            <div className="text-sm md:text-base font-medium">
              <strong>{urgentAlerts[0].title}:</strong> {urgentAlerts[0].body}
            </div>
          </div>
        )}

        {/* Spotlight + Notice Board Grid */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {spotlight && (
            <div className="lg:col-span-7 bg-[#13295E] border border-[#2563EB] rounded-2xl p-6 md:p-8 flex flex-col justify-between gap-6">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between text-xs font-mono-code text-[#89CEFF]">
                  <span>
                    {CATEGORY_LABELS[spotlight.category].toUpperCase()}
                    {spotlight.isSample ? ' · SAMPLE DATA' : ''}
                  </span>
                  {spotlight.eventDate && <span>{spotlight.eventDate}</span>}
                </div>
                <h2 className="font-display text-2xl md:text-4xl font-bold text-balance leading-tight">
                  {spotlight.title}
                </h2>
                <p className="text-base md:text-xl text-[#DAE1FF] leading-relaxed">
                  {spotlight.body}
                </p>
              </div>

              {spotlight.locationLabel && (
                <div className="pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono-code text-sm text-[#89CEFF]">
                    LOCATION: {spotlight.locationLabel}
                  </span>
                  <div className="flex gap-1.5">
                    {signageItems.map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setSpotlightIndex(i)}
                        aria-label={`Show notice ${i + 1}`}
                        className={`h-2 rounded-full transition-all ${
                          i === spotlightIndex ? 'w-8 bg-[#38BDF8]' : 'w-2 bg-white/30'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="lg:col-span-5 flex flex-col gap-3">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#89CEFF]">
              Campus Notice Feed
            </h3>
            <div className="flex flex-col gap-3">
              {signageItems.slice(0, 5).map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSpotlightIndex(idx)}
                  className={`text-left rounded-xl p-4 border transition-colors ${
                    idx === spotlightIndex
                      ? 'bg-[#2563EB] border-[#38BDF8]'
                      : 'bg-[#13295E] border-white/10 hover:border-white/30'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-[#DAE1FF]">
                    <span>{CATEGORY_LABELS[item.category]}</span>
                    {item.eventDate && <span className="font-mono-code">{item.eventDate}</span>}
                  </div>
                  <p className="font-display text-base font-bold mt-1">{item.title}</p>
                  {item.locationLabel && (
                    <p className="text-xs text-[#DAE1FF] mt-1">{item.locationLabel}</p>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 flex flex-col gap-6">
      {/* Header */}
      <div className="bg-white border border-[#C5C6D0] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#0B1D46] text-white flex items-center justify-center shrink-0">
            <MonitorPlay className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-xl md:text-2xl font-bold text-[#0B1D46]">
              Digital Signage &amp; Campus Notices
            </h1>
            <p className="text-sm text-[#45464F]">
              Live announcements, exam notices, events, and room alerts synced from Firestore. Sample notices are clearly marked until updated by Admin.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onToggleFullscreen(true)}
          className="min-h-[44px] px-4 py-2.5 rounded-lg bg-[#0B1D46] text-white text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[#2563EB] shrink-0"
        >
          <Maximize2 className="w-4 h-4" />
          <span>Large-Screen Display Mode</span>
        </button>
      </div>

      {/* Urgent Alert Banner */}
      {urgentAlerts.map((alert) => (
        <div
          key={alert.id}
          className="bg-[#FFDAD6] border border-[#BA1A1A] text-[#93000A] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertOctagon className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-display text-sm font-bold">{alert.title}</p>
              <p className="text-xs mt-0.5">{alert.body}</p>
            </div>
          </div>
          {alert.targetRoomId && (
            <button
              type="button"
              onClick={() => startNavigationToRoom(alert.targetRoomId!)}
              className="shrink-0 min-h-[40px] px-3 py-1.5 rounded-lg bg-[#BA1A1A] text-white text-xs font-medium"
            >
              View Location
            </button>
          )}
        </div>
      ))}

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {(Object.keys(CATEGORY_LABELS) as ('all' | AnnouncementCategory)[]).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filter === cat
                ? 'bg-[#2563EB] text-white'
                : 'bg-white border border-[#C5C6D0] text-[#45464F] hover:text-[#0B1D46]'
            }`}
          >
            {CATEGORY_LABELS[cat]}
          </button>
        ))}
      </div>

      {/* Notice Cards Grid */}
      {filteredItems.length === 0 ? (
        <div className="bg-white border border-[#C5C6D0] rounded-xl p-8 text-center text-sm text-[#45464F]">
          No active notices in this category.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => (
            <article
              key={item.id}
              className="bg-white border border-[#C5C6D0] rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`font-semibold uppercase tracking-wide ${
                      item.priority === 'urgent'
                        ? 'text-[#BA1A1A]'
                        : item.priority === 'high'
                        ? 'text-[#B45309]'
                        : 'text-[#2563EB]'
                    }`}
                  >
                    {CATEGORY_LABELS[item.category]}
                    {item.isSample ? ' · Sample' : ''}
                  </span>
                  {item.eventDate && (
                    <span className="font-mono-code text-[#45464F] inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {item.eventDate}
                    </span>
                  )}
                </div>

                <h2 className="font-display text-lg font-bold text-[#0B1D46]">
                  {item.title}
                </h2>
                <p className="text-sm text-[#45464F]">{item.body}</p>
              </div>

              <div className="pt-3 border-t border-[#ECEEF0] flex items-center justify-between gap-2">
                <span className="text-xs text-[#45464F] truncate">
                  {item.locationLabel || 'Campus-wide'}
                </span>
                {item.targetRoomId && (
                  <button
                    type="button"
                    onClick={() => startNavigationToRoom(item.targetRoomId!)}
                    className="shrink-0 min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EFF6FF] text-[#2563EB] hover:bg-[#2563EB] hover:text-white text-xs font-medium transition-colors"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>Directions</span>
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
