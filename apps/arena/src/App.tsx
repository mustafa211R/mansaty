import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Brain,
  Calculator,
  Home,
  Menu,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { AuthGate } from './components/AuthGate';
import { DashboardView } from './components/DashboardView';
import { LeaderboardView } from './components/LeaderboardView';
import { MathMindView } from './components/MathMindView';
import { PlayerProfileModal } from './components/PlayerProfileModal';
import { ProfileView } from './components/ProfileView';
import { QuizArena } from './components/QuizArena';
import {
  clearActivePlayerFromLocal,
  fetchLeaderboard,
  loadActivePlayerFromLocal,
  loginWithUniqueId,
  syncPlayerProgress,
} from './services/playerService';
import type { AppSection, LeaderboardEntry, PlayerProfile } from './types/game';

const NAV_ITEMS: { id: AppSection; label: string }[] = [
  { id: 'dashboard', label: 'الرئيسية' },
  { id: 'quiz', label: 'تحدي المعرفة' },
  { id: 'math-mind', label: 'العقل الرياضي' },
  { id: 'leaderboard', label: 'المتصدرون' },
  { id: 'profile', label: 'ملفي' },
];

export function App() {
  const [player, setPlayer] = useState<PlayerProfile | null>(() =>
    loadActivePlayerFromLocal()
  );
  const [section, setSection] = useState<AppSection>('dashboard');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loadingBoard, setLoadingBoard] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isQuizActive, setIsQuizActive] = useState(false);
  const [pendingNavSection, setPendingNavSection] = useState<AppSection | null>(null);
  const [exitLossTrigger, setExitLossTrigger] = useState(0);
  const [exitNotice, setExitNotice] = useState<string | null>(null);
  const [inspectedEntry, setInspectedEntry] = useState<LeaderboardEntry | null>(null);

  const refreshLeaderboard = useCallback(async () => {
    setLoadingBoard(true);
    try {
      const { entries } = await fetchLeaderboard();
      setLeaderboard(entries);
    } finally {
      setLoadingBoard(false);
    }
  }, []);

  useEffect(() => {
    if (!player) return;
    let active = true;
    void loginWithUniqueId(player.uniqueId)
      .then((fresh) => {
        if (active) setPlayer(fresh);
      })
      .catch(() => {
        // Keep localStorage state if offline
      });
    void refreshLeaderboard();
    return () => {
      active = false;
    };
  }, [player?.uniqueId, refreshLeaderboard]);

  const handleAuthenticated = (authenticatedPlayer: PlayerProfile) => {
    setPlayer(authenticatedPlayer);
    setSection('dashboard');
    void refreshLeaderboard();
  };

  const handlePlayerUpdate = useCallback(
    async (updated: PlayerProfile) => {
      setPlayer(updated);
      const synced = await syncPlayerProgress(updated);
      setPlayer(synced);
      void refreshLeaderboard();
    },
    [refreshLeaderboard]
  );

  const handleRequestNavigation = (target: AppSection) => {
    setDrawerOpen(false);
    if (target === section) return;

    if (section === 'quiz' && isQuizActive) {
      setPendingNavSection(target);
      return;
    }

    setExitNotice(null);
    setSection(target);
    if (target === 'leaderboard' || target === 'dashboard') {
      void refreshLeaderboard();
    }
  };

  const handleConfirmExitWithLoss = () => {
    const dest = pendingNavSection;
    setPendingNavSection(null);
    setExitLossTrigger((n) => n + 1);
    setIsQuizActive(false);
    setExitNotice('تم تسجيل مغادرتك من الاختبار النشط كخسارة للجولة.');
    if (dest) {
      window.setTimeout(() => {
        setSection(dest);
        void refreshLeaderboard();
      }, 120);
    }
  };

  const handleLogout = () => {
    if (section === 'quiz' && isQuizActive) {
      setPendingNavSection('dashboard');
      return;
    }
    clearActivePlayerFromLocal();
    setPlayer(null);
    setSection('dashboard');
  };

  if (!player) {
    return <AuthGate onAuthenticated={handleAuthenticated} />;
  }

  const hideMobileBottomNav = section === 'quiz' && isQuizActive;

  return (
    <div
      className={`min-h-screen flex flex-col bg-[#f6f3ec] text-[#1d1d1f] ${
        hideMobileBottomNav ? '' : 'pb-20 md:pb-0'
      }`}
      dir="rtl"
    >
      {/* Top Bar (Static on mobile to keep mobile sticky height <8%, Sticky on desktop) */}
      <header className="md:sticky md:top-0 z-40 bg-[#0b1f3a] text-white border-b-2 border-[#c9a227]/40">
        <div className="max-w-6xl mx-auto h-14 sm:h-16 px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => handleRequestNavigation('dashboard')}
            className="flex items-center gap-2.5 text-base sm:text-lg font-extrabold text-white whitespace-nowrap shrink-0"
          >
            <img
              src={`${import.meta.env.BASE_URL}assets/aistudio/logo_d654b549.png`}
              alt="شعار منصة طالب"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white p-0.5 border border-[#c9a227] object-contain shrink-0"
              referrerPolicy="no-referrer"
            />
            <span>منصة طالب</span>
          </button>

          <nav
            aria-label="التنقل الرئيسي"
            className="hidden md:flex items-center gap-6 text-sm font-semibold"
          >
            {NAV_ITEMS.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleRequestNavigation(item.id)}
                  className={`py-1.5 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    active
                      ? 'text-[#c9a227] border-[#c9a227]'
                      : 'text-white/80 border-transparent hover:text-white hover:border-white/40'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                handleRequestNavigation(section === 'quiz' ? 'dashboard' : 'quiz')
              }
              className="hidden md:inline-flex min-h-[40px] px-5 py-2 rounded-2xl bg-[#c9a227] hover:bg-[#b8911f] text-[#0b1f3a] font-extrabold text-xs sm:text-sm whitespace-nowrap shrink-0 transition-colors"
            >
              {section === 'quiz' ? 'العودة للرئيسية' : 'ابدأ التحدي'}
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="فتح القائمة"
              className="md:hidden min-w-[44px] min-h-[44px] rounded-2xl bg-white/10 text-white flex items-center justify-center"
            >
              <Menu className="w-5 h-5 text-[#c9a227]" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Drawer (Card Style) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-[#0b1f3a]/60 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="absolute top-0 bottom-0 right-0 w-72 bg-white shadow-2xl flex flex-col">
            <div className="bg-[#0b1f3a] text-white px-4 py-4 flex items-center justify-between border-b-2 border-[#c9a227]">
              <span className="font-extrabold text-base">أقسام منصة طالب</span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="إغلاق القائمة"
                className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 flex flex-col gap-2.5">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleRequestNavigation(item.id)}
                  className={`min-h-[48px] px-4 rounded-2xl text-right text-sm font-bold transition-colors border ${
                    section === item.id
                      ? 'bg-[#0b1f3a] text-[#c9a227] border-[#0b1f3a]'
                      : 'bg-[#f6f3ec] text-[#0b1f3a] border-[#0b1f3a]/10'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </aside>
        </div>
      )}

      {/* Navigation-Exit Loss Confirmation Modal */}
      {pendingNavSection && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#0b1f3a]/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-3xl border border-[#0b1f3a]/15 max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-3 text-red-700">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h2 className="text-lg font-extrabold text-[#0b1f3a]">
                تنبيه مغادرة الاختبار
              </h2>
            </div>
            <p className="text-sm text-[#636369] leading-relaxed">
              لا يُسمح بمغادرة صفحة الاختبار قبل إنهائه. في حال الخروج الآن، ستُحتسب هذه الجولة <strong className="text-red-700">خسارة فورية</strong>.
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPendingNavSection(null)}
                className="min-h-[46px] px-5 py-2 rounded-2xl bg-[#0b1f3a] text-white text-sm font-bold"
              >
                البقاء وإكمال الاختبار
              </button>
              <button
                type="button"
                onClick={handleConfirmExitWithLoss}
                className="min-h-[46px] px-5 py-2 rounded-2xl border border-red-300 text-red-700 hover:bg-red-50 text-sm font-bold"
              >
                مغادرة وتسجيل خسارة
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Leaderboard Player Profile Modal */}
      <PlayerProfileModal
        entry={inspectedEntry}
        isCurrentUser={
          Boolean(inspectedEntry) &&
          inspectedEntry!.uniqueId.toUpperCase() === player.uniqueId.toUpperCase()
        }
        onClose={() => setInspectedEntry(null)}
      />

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-3.5 sm:px-6 py-5 sm:py-8">
        {exitNotice && (
          <div
            role="status"
            className="mb-5 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm font-semibold flex items-center justify-between gap-4"
          >
            <span>{exitNotice}</span>
            <button
              type="button"
              onClick={() => setExitNotice(null)}
              className="text-xs underline shrink-0"
            >
              إغلاق
            </button>
          </div>
        )}

        {section === 'dashboard' && (
          <DashboardView
            player={player}
            topPlayers={leaderboard}
            onNavigate={handleRequestNavigation}
            onSelectLeaderboardPlayer={setInspectedEntry}
          />
        )}

        {section === 'quiz' && (
          <QuizArena
            player={player}
            onPlayerUpdate={handlePlayerUpdate}
            onActiveStateChange={setIsQuizActive}
            onNavigate={handleRequestNavigation}
            externalExitLossTrigger={exitLossTrigger}
          />
        )}

        {section === 'math-mind' && (
          <MathMindView
            player={player}
            onPlayerUpdate={handlePlayerUpdate}
            onNavigate={handleRequestNavigation}
          />
        )}

        {section === 'leaderboard' && (
          <LeaderboardView
            entries={leaderboard}
            currentPlayer={player}
            loading={loadingBoard}
            onRefresh={() => void refreshLeaderboard()}
            onSelectPlayer={setInspectedEntry}
          />
        )}

        {section === 'profile' && (
          <ProfileView
            player={player}
            onPlayerUpdate={handlePlayerUpdate}
            onLogout={handleLogout}
          />
        )}
      </main>

      <footer className="bg-[#081729] text-white/75 py-5 px-4 text-center text-xs">
        <div className="gold-line w-28 mx-auto mb-3" />
        <p>© {new Date().getFullYear()} منصة طالب — ميدان الذكاء · إشراف الأستاذ مصطفى رحيم فندي</p>
      </footer>

      {/* Mobile Thumb-Zone Bottom Card Navigation (only sticky bar on mobile = ~7% height) */}
      {!hideMobileBottomNav && (
        <nav
          aria-label="التنقل السريع للهاتف"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#0b1f3a]/10 px-2 py-1"
        >
          <div className="grid grid-cols-5 gap-1 h-14 items-center">
            <button
              type="button"
              onClick={() => handleRequestNavigation('dashboard')}
              className={`min-h-[46px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
                section === 'dashboard' ? 'bg-[#0b1f3a] text-[#c9a227]' : 'text-[#0b1f3a]/75'
              }`}
            >
              <Home className="w-4 h-4" />
              <span>الرئيسية</span>
            </button>
            <button
              type="button"
              onClick={() => handleRequestNavigation('quiz')}
              className={`min-h-[46px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
                section === 'quiz' ? 'bg-[#0b1f3a] text-[#c9a227]' : 'text-[#0b1f3a]/75'
              }`}
            >
              <Brain className="w-4 h-4" />
              <span>التحدي</span>
            </button>
            <button
              type="button"
              onClick={() => handleRequestNavigation('math-mind')}
              className={`min-h-[46px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
                section === 'math-mind' ? 'bg-[#0b1f3a] text-[#c9a227]' : 'text-[#0b1f3a]/75'
              }`}
            >
              <Calculator className="w-4 h-4" />
              <span>الرياضي</span>
            </button>
            <button
              type="button"
              onClick={() => handleRequestNavigation('leaderboard')}
              className={`min-h-[46px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
                section === 'leaderboard' ? 'bg-[#0b1f3a] text-[#c9a227]' : 'text-[#0b1f3a]/75'
              }`}
            >
              <Trophy className="w-4 h-4" />
              <span>المتصدرون</span>
            </button>
            <button
              type="button"
              onClick={() => handleRequestNavigation('profile')}
              className={`min-h-[46px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
                section === 'profile' ? 'bg-[#0b1f3a] text-[#c9a227]' : 'text-[#0b1f3a]/75'
              }`}
            >
              <User className="w-4 h-4" />
              <span>ملفي</span>
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}

export default App;
