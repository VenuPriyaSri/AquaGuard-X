import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Bell,
  FlaskConical,
  HeartPulse,
  History,
  Home,
  Layers,
  MoreHorizontal,
  PhoneCall,
  Settings,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import { useAquaGuard } from '../../context/AquaGuardContext';
import type { AlertLanguage, PageRoute } from '../../types/aquaguard';
import { BrandLogo } from '../common/BrandLogo';

const MORE_SUBPAGES: { route: PageRoute; label: string; icon: React.FC<{ className?: string }> }[] = [
  { route: 'alert-calls', label: 'Alert Calls', icon: PhoneCall },
  { route: 'alert-history', label: 'Alert History', icon: History },
  { route: 'pond-management', label: 'Pond Management', icon: Layers },
  { route: 'ml-predictions', label: 'ML Predictions', icon: TrendingUp },
  { route: 'settings', label: 'Settings', icon: Settings },
  { route: 'range-configuration', label: 'Sensor Range Configuration', icon: SlidersHorizontal },
];

const PRIMARY_TABS: {
  route: Exclude<PageRoute, 'alert-calls' | 'alert-history' | 'pond-management' | 'ml-predictions' | 'settings' | 'range-configuration'>;
  label: string;
  mobileLabel: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { route: 'home', label: 'Home', mobileLabel: 'Home', icon: Home },
  { route: 'sensor-monitoring', label: 'Sensor Monitoring', mobileLabel: 'Sensors', icon: Activity },
  { route: 'manual-testing', label: 'Manual Test Entry', mobileLabel: 'Manual', icon: FlaskConical },
  { route: 'pond-health', label: 'Pond Health', mobileLabel: 'Health', icon: HeartPulse },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { state, currentPage, setCurrentPage, updateSettings, activeEscalation, dismissEscalation } =
    useAquaGuard();
  const [moreOpen, setMoreOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const isMoreChildActive = MORE_SUBPAGES.some((s) => s.route === currentPage);

  const navigateTo = (route: PageRoute) => {
    setCurrentPage(route);
    setMoreOpen(false);
    setNotifOpen(false);
  };

  const recentAlerts = state.alertHistory.slice(0, 5);
  const criticalAlertCount = state.alertHistory.filter((a) => a.severity === 'Critical').slice(0, 9).length;

  return (
    <div className="min-h-screen bg-white text-slate-800 flex flex-col">
      {/* Top Header */}
      <header className="h-14 sm:h-16 bg-white border-b border-slate-200 px-3 sm:px-6 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto h-full flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <BrandLogo variant="dark" />
            <span className="hidden md:inline-block text-sm font-medium text-slate-500 truncate pl-4 border-l border-slate-200">
              {state.settings.farmName}
            </span>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Language Selection */}
            <select
              aria-label="Language selection"
              value={state.settings.language}
              onChange={(e) =>
                updateSettings({
                  ...state.settings,
                  language: e.target.value as AlertLanguage,
                })
              }
              className="h-8 sm:h-9 px-2 sm:px-2.5 bg-white border border-slate-300 rounded-md text-[11px] sm:text-xs font-semibold text-[#102A43] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            >
              <option value="English">English</option>
              <option value="Telugu">Telugu</option>
              <option value="Hindi">Hindi</option>
            </select>

            {/* Notification Icon */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((p) => !p);
                  setMoreOpen(false);
                }}
                aria-label="Notifications"
                className="relative p-2 sm:p-2.5 rounded-md text-slate-600 hover:text-[#102A43] hover:bg-slate-100 transition-colors"
              >
                <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
                {criticalAlertCount > 0 && (
                  <span className="absolute top-1 right-1 sm:top-1.5 sm:right-1.5 min-w-[15px] h-3.5 sm:h-4 px-1 rounded-full bg-[#DC2626] text-white text-[9px] sm:text-[10px] font-semibold flex items-center justify-center tabular-nums">
                    {criticalAlertCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-[calc(100vw-1.5rem)] sm:w-80 max-w-xs sm:max-w-none bg-white border border-slate-200 rounded-lg shadow-lg z-40">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#102A43]">Recent Alerts</span>
                    <button
                      type="button"
                      onClick={() => navigateTo('alert-history')}
                      className="text-xs font-medium text-[#0D9488] hover:underline"
                    >
                      View all
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                    {recentAlerts.length === 0 ? (
                      <p className="px-4 py-6 text-xs text-slate-500 text-center">No recent alerts.</p>
                    ) : (
                      recentAlerts.map((alert) => (
                        <div key={alert.id} className="px-4 py-2.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#102A43] truncate">{alert.pondName}</span>
                            <span
                              className={`font-semibold ${
                                alert.severity === 'Critical' ? 'text-[#DC2626]' : 'text-[#D97706]'
                              }`}
                            >
                              {alert.severity}
                            </span>
                          </div>
                          <div className="mt-0.5 text-slate-600">
                            {alert.parameterLabel}:{' '}
                            <span className="font-mono-num font-medium">
                              {alert.value} {alert.unit}
                            </span>
                          </div>
                          <div className="mt-0.5 text-slate-400 tabular-nums">
                            {alert.date} · {alert.time} · {alert.callStatus}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Settings Icon */}
            <button
              type="button"
              onClick={() => navigateTo('settings')}
              aria-label="Settings"
              className={`p-2 sm:p-2.5 rounded-md transition-colors ${
                currentPage === 'settings'
                  ? 'text-[#0D9488] bg-slate-100'
                  : 'text-slate-600 hover:text-[#102A43] hover:bg-slate-100'
              }`}
            >
              <Settings className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Live Critical Escalation Banner when active */}
      {activeEscalation && (
        <div className="bg-red-50 border-b border-red-200 px-4 sm:px-6 py-3">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="text-xs sm:text-sm text-[#102A43]">
              <span className="font-bold text-[#DC2626]">Critical Alert Escalation (Simulated): </span>
              <span className="font-semibold">{activeEscalation.pondName}</span> — {activeEscalation.parameterLabel}{' '}
              at{' '}
              <span className="font-mono-num font-semibold">
                {activeEscalation.currentValue} {activeEscalation.unit}
              </span>
              .{' '}
              {activeEscalation.step === 'waiting_confirmation' && (
                <span>
                  SMS delivered. Voice call in{' '}
                  <span className="font-mono-num font-semibold">{activeEscalation.remainingWaitSeconds}s</span>.
                </span>
              )}
              {activeEscalation.step === 'voice_calling' && (
                <span>Initiating automated {activeEscalation.language} voice call to assigned workers...</span>
              )}
              {activeEscalation.step === 'completed' && (
                <span>Automated {activeEscalation.language} voice dispatch completed.</span>
              )}
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => navigateTo('alert-calls')}
                className="text-xs font-semibold text-[#0D9488] hover:underline whitespace-nowrap"
              >
                View Call Status
              </button>
              <button
                type="button"
                onClick={dismissEscalation}
                className="text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Page Content with bottom clearance for fixed bottom bar */}
      <main className="flex-1 bg-white pb-20 sm:pb-24">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6">{children}</div>
      </main>

      {/* Fixed Bottom Navigation Bar */}
      <div ref={moreRef} className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 pb-[env(safe-area-inset-bottom)]">
        <div className="relative max-w-6xl mx-auto">
          {/* Vertical More Submenu positioned directly ABOVE the bottom navigation bar */}
          {moreOpen && (
            <div
              role="menu"
              aria-label="More Navigation Options"
              className="absolute bottom-full right-2 mb-2 w-56 sm:w-64 bg-white border border-slate-200 rounded-lg shadow-lg py-1 sm:py-1.5 z-40"
            >
              {MORE_SUBPAGES.map((item) => {
                const Icon = item.icon;
                const isSelected = currentPage === item.route;
                return (
                  <button
                    key={item.route}
                    type="button"
                    role="menuitem"
                    onClick={() => navigateTo(item.route)}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-colors text-left ${
                      isSelected
                        ? 'bg-[#102A43] text-white'
                        : 'text-[#102A43] hover:bg-slate-50 hover:text-[#0D9488]'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${isSelected ? 'text-[#0D9488]' : 'text-slate-500'}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          <nav aria-label="Bottom Navigation" className="grid grid-cols-5 h-[60px] sm:h-[68px]">
          {PRIMARY_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = currentPage === tab.route;
            return (
              <button
                key={tab.route}
                type="button"
                onClick={() => navigateTo(tab.route)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-0.5 sm:gap-1 px-1 min-h-[44px] transition-colors ${
                  isActive
                    ? 'text-[#0D9488] font-semibold'
                    : 'text-[#102A43]/70 hover:text-[#102A43] font-medium'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 inset-x-3 sm:inset-x-8 h-0.5 bg-[#0D9488] rounded-b"
                  />
                )}
                <Icon className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 ${isActive ? 'text-[#0D9488]' : 'text-[#102A43]/75'}`} />
                <span className="text-[10px] sm:text-xs leading-tight text-center">
                  <span className="sm:hidden">{tab.mobileLabel}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                </span>
              </button>
            );
          })}

          {/* More Button */}
          <button
            type="button"
            onClick={() => setMoreOpen((prev) => !prev)}
            aria-expanded={moreOpen}
            aria-haspopup="menu"
            className={`relative flex flex-col items-center justify-center gap-0.5 sm:gap-1 px-1 min-h-[44px] transition-colors ${
              moreOpen || isMoreChildActive
                ? 'text-[#0D9488] font-semibold'
                : 'text-[#102A43]/70 hover:text-[#102A43] font-medium'
            }`}
          >
            {(moreOpen || isMoreChildActive) && (
              <span
                aria-hidden="true"
                className="absolute top-0 inset-x-3 sm:inset-x-8 h-0.5 bg-[#0D9488] rounded-b"
              />
            )}
            <MoreHorizontal
              className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 ${
                moreOpen || isMoreChildActive ? 'text-[#0D9488]' : 'text-[#102A43]/75'
              }`}
            />
            <span className="text-[10px] sm:text-xs leading-tight text-center">More</span>
          </button>
          </nav>
        </div>
      </div>
    </div>
  );
};
