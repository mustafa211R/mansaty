import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  FileText,
  Home,
  ListFilter,
  Menu,
  Moon,
  SlidersHorizontal,
  Sun,
  Table2,
  X,
} from 'lucide-react';

export type LabMobileTab = 'none' | 'controls' | 'readings' | 'explain' | 'notes';

export interface LabShellProps {
  title: string;
  subtitle?: string;
  accentBgClass: string;
  icon: React.ReactNode;
  dark: boolean;
  onToggleDark: () => void;
  onGoHome: () => void;
  headerControls?: React.ReactNode;
  mobileHeaderActions?: React.ReactNode;
  sideMenu?: React.ReactNode | ((closeMenu: () => void) => React.ReactNode);
  sideMenuTitle?: string;
  isCompleted?: boolean;
  onToggleComplete?: () => void;
  onOpenReport?: () => void;
  sideControls?: React.ReactNode;
  sideReadings?: React.ReactNode;
  sideExplain?: React.ReactNode;
  sideNotes?: React.ReactNode;
  hideDesktopAside?: boolean;
  stageRef?: React.RefObject<HTMLDivElement | null>;
  children: React.ReactNode;
}

export const LabShell: React.FC<LabShellProps> = ({
  title,
  subtitle,
  accentBgClass,
  icon,
  dark,
  onToggleDark,
  onGoHome,
  headerControls,
  mobileHeaderActions,
  sideMenu,
  sideMenuTitle = 'قائمة التجارب والصفوف',
  isCompleted,
  onToggleComplete,
  onOpenReport,
  sideControls,
  sideReadings,
  sideExplain,
  sideNotes,
  hideDesktopAside = false,
  stageRef,
  children,
}) => {
  const [desktopTab, setDesktopTab] = useState<'controls' | 'readings' | 'explain' | 'notes'>('controls');
  const [mobileDrawer, setMobileDrawer] = useState<LabMobileTab>('none');
  const [menuOpen, setMenuOpen] = useState<boolean>(false);

  const rawTabs: Array<{
    id: 'controls' | 'readings' | 'explain' | 'notes';
    label: string;
    icon: React.ReactNode;
    available: boolean;
  }> = [
    { id: 'controls', label: 'التحكم', icon: <SlidersHorizontal className="w-4 h-4" />, available: Boolean(sideControls) },
    { id: 'readings', label: 'القياسات', icon: <Table2 className="w-4 h-4" />, available: Boolean(sideReadings) },
    { id: 'explain', label: 'الشرح', icon: <BookOpen className="w-4 h-4" />, available: Boolean(sideExplain) },
    { id: 'notes', label: 'الملاحظات', icon: <FileText className="w-4 h-4" />, available: Boolean(sideNotes) },
  ];
  const tabs = rawTabs.filter((t) => t.available);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setMobileDrawer('none');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const renderTabBody = (tabId: 'controls' | 'readings' | 'explain' | 'notes') => {
    if (tabId === 'controls') return sideControls;
    if (tabId === 'readings') return sideReadings;
    if (tabId === 'explain') return sideExplain;
    return sideNotes;
  };

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Compact Single-Row Safe-Area Header */}
      <header
        className={`no-print safe-top-header flex min-h-12 shrink-0 items-center justify-between gap-2 text-white select-none shadow-xs ${accentBgClass}`}
      >
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          {sideMenu && (
            <button
              type="button"
              onClick={() => {
                setMobileDrawer('none');
                setMenuOpen((o) => !o);
              }}
              aria-label={sideMenuTitle}
              title={sideMenuTitle}
              className="flex h-9 min-w-[40px] items-center justify-center gap-1.5 rounded-lg bg-white/18 px-2.5 text-xs font-extrabold whitespace-nowrap transition-colors hover:bg-white/28 cursor-pointer shrink-0"
            >
              <Menu className="w-4 h-4" />
              <span className="hidden sm:inline">التجارب</span>
            </button>
          )}

          <button
            type="button"
            onClick={onGoHome}
            title="العودة إلى الرئيسية (office_lab)"
            className="flex h-9 min-w-[40px] items-center justify-center gap-1.5 rounded-lg bg-white/15 px-2.5 text-xs font-bold whitespace-nowrap transition-colors hover:bg-white/25 cursor-pointer shrink-0"
          >
            <Home className="w-4 h-4" />
            <span className="hidden md:inline">الرئيسية</span>
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <span className="hidden sm:flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 shrink-0">
              {icon}
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-xs sm:text-sm font-extrabold leading-tight">{title}</h1>
              {subtitle && (
                <div className="truncate text-[10.5px] sm:text-[11px] text-white/85 leading-tight max-w-[44vw] lg:max-w-[320px]">
                  {subtitle}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Desktop Header Controls + Action Buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          {headerControls && (
            <div className="hidden lg:flex items-center gap-1.5">{headerControls}</div>
          )}

          {mobileHeaderActions && (
            <div className="flex lg:hidden items-center gap-1">{mobileHeaderActions}</div>
          )}

          {onToggleComplete && (
            <button
              type="button"
              onClick={onToggleComplete}
              className={`inline-flex h-9 min-w-[38px] items-center justify-center gap-1 rounded-lg px-2.5 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                isCompleted
                  ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
              title="تسجيل التجربة كمُنجزة في متصفحك"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span className="hidden sm:inline">{isCompleted ? 'مُنجزة' : 'إتمام'}</span>
            </button>
          )}

          {onOpenReport && (
            <button
              type="button"
              onClick={onOpenReport}
              className="inline-flex h-9 min-w-[38px] items-center justify-center gap-1 rounded-lg bg-white/15 px-2.5 text-xs font-semibold whitespace-nowrap transition-colors hover:bg-white/25 cursor-pointer"
              title="تحرير وحفظ وطباعة تقرير التجربة"
            >
              <FileText className="w-4 h-4" />
              <span className="hidden sm:inline">التقرير</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleDark}
            aria-label={dark ? 'الوضع الفاتح' : 'الوضع الداكن'}
            title={dark ? 'الوضع الفاتح' : 'الوضع الداكن'}
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/12 transition-colors hover:bg-white/22 cursor-pointer shrink-0"
          >
            {dark ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Content Area: Stage + Desktop Side Panel */}
      <main className="relative flex flex-1 min-h-0 overflow-hidden">
        {/* Interactive Stage (scrollable vertically on mobile so details never clip) */}
        <section className="relative flex-1 min-w-0 min-h-0 bg-slate-50 dark:bg-slate-900">
          <div ref={stageRef} className="w-full h-full overflow-y-auto overflow-x-hidden xl-scroll">
            {children}
          </div>
        </section>

        {/* Desktop Side Panel (>= 1024px) */}
        {!hideDesktopAside && tabs.length > 0 && (
          <aside className="no-print hidden lg:flex w-[360px] xl:w-[390px] shrink-0 flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 min-h-0">
            <div className="flex shrink-0 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-1 gap-1">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDesktopTab(tab.id)}
                  className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 px-2 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    desktopTab === tab.id
                      ? 'bg-slate-900 text-white dark:bg-sky-600'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto xl-scroll p-3.5 space-y-3">
              {renderTabBody(desktopTab)}
            </div>
          </aside>
        )}
      </main>

      {/* Mobile / Tablet Bottom Thumb Bar (< 1024px) */}
      {(tabs.length > 0 || sideMenu) && (
        <nav className="no-print lg:hidden safe-bottom-bar flex shrink-0 items-center justify-around gap-1 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md pt-1">
          {sideMenu && (
            <button
              type="button"
              onClick={() => {
                setMobileDrawer('none');
                setMenuOpen((o) => !o);
              }}
              className={`flex flex-1 min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                menuOpen
                  ? 'bg-slate-900 text-white dark:bg-sky-600'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <ListFilter className="w-4 h-4" />
              <span>التجارب</span>
            </button>
          )}
          {tabs.map((tab) => {
            const active = mobileDrawer === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setMobileDrawer(active ? 'none' : tab.id);
                }}
                className={`flex flex-1 min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-sky-600'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Right Slide-Over Side Drawer: Experiments & Stages Menu */}
      {menuOpen && sideMenu && (
        <div className="no-print fixed inset-0 z-50 flex justify-start">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-[88vw] max-w-[350px] flex-col bg-white dark:bg-slate-900 shadow-2xl border-l border-slate-200 dark:border-slate-800 safe-top-offset safe-bottom-offset">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-4 py-3 shrink-0">
              <div className="flex items-center gap-2 font-extrabold text-sm text-slate-900 dark:text-white">
                <ListFilter className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                <span>{sideMenuTitle}</span>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                aria-label="إغلاق القائمة الجانبية"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto xl-scroll p-3.5 space-y-3">
              {typeof sideMenu === 'function' ? sideMenu(() => setMenuOpen(false)) : sideMenu}
            </div>
          </aside>
        </div>
      )}

      {/* Left Slide-Over Side Drawer (< 1024px): Full-Height Controls / Readings / Explain / Notes */}
      {mobileDrawer !== 'none' && tabs.length > 0 && (
        <div className="no-print lg:hidden fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileDrawer('none')}
          />
          <aside className="relative z-10 flex h-full w-[90vw] max-w-[390px] flex-col bg-white dark:bg-slate-900 shadow-2xl border-r border-slate-200 dark:border-slate-800 safe-top-offset safe-bottom-offset">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 px-3 py-2.5 shrink-0">
              <div className="flex items-center gap-1 overflow-x-auto xl-ribbon-scroll">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setMobileDrawer(tab.id)}
                    className={`inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer ${
                      mobileDrawer === tab.id
                        ? 'bg-slate-900 text-white dark:bg-sky-600'
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawer('none')}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
                aria-label="إغلاق اللوحة الجانبية"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto xl-scroll p-3.5 space-y-3">
              {renderTabBody(mobileDrawer as 'controls' | 'readings' | 'explain' | 'notes')}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
