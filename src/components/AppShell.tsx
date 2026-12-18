import React from 'react';
import {
  Compass,
  Layers,
  LayoutDashboard,
  Map as MapIcon,
  MonitorPlay,
  Navigation,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import type { AppModule } from '../types/campus';

const DESKTOP_NAV: { id: AppModule; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'campus-map', label: 'Campus Map', icon: MapIcon },
  { id: 'indoor-map', label: 'Indoor Floors', icon: Layers },
  { id: 'navigation', label: 'Navigate', icon: Navigation },
  { id: 'qr', label: 'QR Scan', icon: QrCode },
  { id: 'signage', label: 'Signage', icon: MonitorPlay },
];

const MOBILE_TABS: { id: AppModule; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
  { id: 'campus-map', label: 'Campus', icon: MapIcon },
  { id: 'indoor-map', label: 'Floors', icon: Layers },
  { id: 'navigation', label: 'Navigate', icon: Compass },
  { id: 'qr', label: 'QR Scan', icon: QrCode },
];

export function AppShell({
  children,
  fullscreenSignage = false,
}: {
  children: React.ReactNode;
  fullscreenSignage?: boolean;
}) {
  const { activeModule, setActiveModule, isAdmin } = useCampus();

  if (fullscreenSignage) {
    return <div className="min-h-screen bg-[#0B1D46] text-white">{children}</div>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FB] text-[#191C1E] overflow-x-hidden">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#C5C6D0] h-14 md:h-16">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-full flex items-center justify-between gap-4">
          {/* Zone 1: Brand Mark */}
          <button
            type="button"
            onClick={() => setActiveModule('dashboard')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#2563EB] rounded-lg"
          >
            <svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
              <rect width="36" height="36" rx="8" fill="#0B1D46" />
              <path d="M18 7L27 12.2V22.8L18 28L9 22.8V12.2L18 7Z" stroke="#2563EB" strokeWidth="2" />
              <path d="M18 11L23 23L18 20.5L13 23L18 11Z" fill="#FFFFFF" />
              <circle cx="18" cy="11" r="2" fill="#38BDF8" />
            </svg>
            <span className="font-display text-lg font-bold tracking-tight text-[#0B1D46]">
              CAMPUSVERSE
            </span>
          </button>

          {/* Zone 2: Desktop Navigation */}
          <nav aria-label="Primary" className="hidden lg:flex items-center gap-1">
            {DESKTOP_NAV.map((item) => {
              const Icon = item.icon;
              const active = activeModule === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveModule(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#DBE1FF] text-[#0B1D46]'
                      : 'text-[#45464F] hover:text-[#0B1D46] hover:bg-[#F2F4F6]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Signage (mobile quick button) + Admin Access */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveModule('signage')}
              className={`lg:hidden inline-flex items-center justify-center min-h-[40px] min-w-[40px] px-2.5 rounded-lg text-xs font-medium border transition-colors ${
                activeModule === 'signage'
                  ? 'bg-[#DBE1FF] border-[#2563EB] text-[#0B1D46]'
                  : 'bg-white border-[#C5C6D0] text-[#0B1D46]'
              }`}
              aria-label="Digital Signage"
            >
              <MonitorPlay className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setActiveModule('admin')}
              className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                activeModule === 'admin'
                  ? 'bg-[#0B1D46] text-white'
                  : 'bg-[#2563EB] text-white hover:bg-[#0051D5]'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{isAdmin ? 'Admin Console' : 'Admin'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-20 lg:pb-8">{children}</main>

      {/* Desktop Footer */}
      <footer className="hidden lg:block bg-white border-t border-[#C5C6D0]">
        <div className="max-w-7xl mx-auto px-6 py-6 flex items-center justify-between gap-6">
          <div>
            <p className="font-display text-sm font-bold text-[#0B1D46]">
              CAMPUSVERSE — Vasantdada Patil Pratishthan&apos;s College of Engineering &amp; Visual Arts
            </p>
            <p className="text-xs text-[#45464F] mt-0.5">
              Eastern Express Highway, Padmabhushan Vasantdada Patil Marg, Sion, Mumbai 400022 · Official AICTE Plan (Ground – 6th Floor)
            </p>
          </div>
          <div className="flex items-center gap-5 text-xs font-medium text-[#45464F]">
            <button type="button" onClick={() => setActiveModule('indoor-map')} className="hover:text-[#0B1D46]">
              Floor Plans
            </button>
            <button type="button" onClick={() => setActiveModule('qr')} className="hover:text-[#0B1D46]">
              QR Checkpoints
            </button>
            <button type="button" onClick={() => setActiveModule('signage')} className="hover:text-[#0B1D46]">
              Digital Signage
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#C5C6D0]"
      >
        <div className="grid grid-cols-5 h-16">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeModule === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveModule(tab.id)}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors ${
                  active ? 'text-[#2563EB]' : 'text-[#45464F]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-medium leading-none">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
