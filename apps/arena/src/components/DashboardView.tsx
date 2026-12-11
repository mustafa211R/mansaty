import React from 'react';
import {
  ArrowLeft,
  Brain,
  Calculator,
  Clock,
  Globe2,
  ShieldAlert,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { getTrackStats } from '../data/questions';
import {
  getRoleDisplayLabel,
  type AppSection,
  type LeaderboardEntry,
  type PlayerProfile,
} from '../types/game';

interface DashboardViewProps {
  player: PlayerProfile;
  topPlayers: LeaderboardEntry[];
  onNavigate: (section: AppSection) => void;
  onSelectLeaderboardPlayer: (entry: LeaderboardEntry) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  player,
  topPlayers,
  onNavigate,
  onSelectLeaderboardPlayer,
}) => {
  const track = getTrackStats(player);

  return (
    <div className="space-y-6">
      {/* Welcome Card */}
      <section className="rounded-3xl bg-gradient-to-br from-[#0b1f3a] to-[#132f55] text-white p-5 sm:p-8 border border-[#c9a227]/35 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#c9a227] font-semibold">
              <span>{player.name}</span>
              <span aria-hidden="true">·</span>
              <span>{player.age} سنة</span>
              <span aria-hidden="true">·</span>
              <span>{getRoleDisplayLabel(player.role, player.specialization)}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Globe2 className="w-3.5 h-3.5" />
                {player.country} ({player.region})
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white text-balance">
              أهلاً بك في ميدان الذكاء — منصة طالب
            </h1>
            <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
              تُعرض الأسئلة وتتبع مسارك من أصل {track.totalPoolSize} سؤال بناءً على عمرك ودورك ({track.completedInTrack} من {track.totalEligible} سؤال منجز في مسارك).
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 shrink-0">
            <div className="bg-white/10 rounded-2xl px-4 py-3 border border-white/15">
              <div className="text-[11px] text-white/75">رصيد النقاط</div>
              <div className="text-xl sm:text-2xl font-extrabold text-[#c9a227] font-mono-num">
                {player.points}
              </div>
            </div>
            <div className="bg-white/10 rounded-2xl px-4 py-3 border border-white/15">
              <div className="text-[11px] text-white/75">أعلى جولة</div>
              <div className="text-xl sm:text-2xl font-extrabold text-white font-mono-num">
                {player.bestScore}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Card-Based Two Game Parts */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-base sm:text-xl font-extrabold text-[#0b1f3a]">أقسام اللعبة</h2>
          <span className="text-xs text-[#636369]">بطاقات التحدي</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Part 1 Card */}
          <article className="lg:col-span-7 bg-white rounded-3xl border border-[#c9a227]/45 p-5 sm:p-7 shadow-sm flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-[#0b1f3a] text-[#c9a227] flex items-center justify-center shrink-0">
                  <Brain className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs text-[#a88212] font-bold">
                    الجزء الأول · بأسلوب من سيربح المليون
                  </p>
                  <h3 className="text-lg sm:text-xl font-extrabold text-[#0b1f3a]">
                    تحدي المعرفة والعلوم (1,100 سؤال)
                  </h3>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-[#636369] leading-relaxed">
                في كل جولة 10 أسئلة متدرجة الصعوبة مختارة لعمرك وتخصصك من بين العلوم، المعلومات العامة، التاريخ، الجغرافيا، الرياضيات، والفنون.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs text-[#1d1d1f]">
                <div className="p-3 rounded-2xl bg-[#f6f3ec] flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#a88212] shrink-0" />
                  <span>25ث – 60ث لكل سؤال</span>
                </div>
                <div className="p-3 rounded-2xl bg-[#f6f3ec] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#a88212] shrink-0" />
                  <span>وسيلتا مساعدة بالنقاط</span>
                </div>
                <div className="p-3 rounded-2xl bg-[#f6f3ec] flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-[#a88212] shrink-0" />
                  <span>حماية من الغش والتصوير</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-[#0b1f3a]/10">
              <div className="text-xs text-[#636369]">
                السُلّم التصاعدي: <span className="font-bold text-[#0b1f3a] font-mono-num">2 → 4 → 6 → 8 → 10</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('quiz')}
                className="w-full sm:w-auto min-h-[48px] px-7 py-3 rounded-2xl bg-[#c9a227] hover:bg-[#b8911f] text-white font-extrabold text-sm shadow-sm transition-all active:scale-[0.98] inline-flex items-center justify-center gap-2"
              >
                <span>ابدأ تحدي الأسئلة</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </article>

          {/* Part 2 Card */}
          <article className="lg:col-span-5 bg-white rounded-3xl border border-[#0b1f3a]/15 p-5 sm:p-7 shadow-sm flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-[#0b1f3a] text-[#c9a227] flex items-center justify-center shrink-0">
                  <Calculator className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs text-[#a88212] font-bold">
                    الجزء الثاني · الساحة الذهنية (3 بطاقات)
                  </p>
                  <h3 className="text-lg sm:text-xl font-extrabold text-[#0b1f3a]">
                    ألعاب العقل، النصائح، ومسرح الأفكار
                  </h3>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-[#636369] leading-relaxed">
                بوابة منظمة تضم تحدي ألعاب العقل بأسلوب «من سيربح المليون» وأكثر من 10,800 لغز، وبنك نصائح من 21,600+ سرّ، ومسرح خدع وأوهام بصرية يتكامل مع مؤشر IQ ولوحة الصدارة.
              </p>

              <div className="space-y-2 text-xs text-[#1d1d1f]">
                <div className="p-2.5 rounded-xl bg-[#f6f3ec]">01. بطاقة ألعاب العقل (10 مراحل بنظام المليون + 10,800 لغز)</div>
                <div className="p-2.5 rounded-xl bg-[#f6f3ec]">02. بطاقة بنك النصائح والمقالات (21,600+ سر ومقالة)</div>
                <div className="p-2.5 rounded-xl bg-[#f6f3ec]">03. بطاقة مسرح الأفكار (خدع وأوهام ناشيونال جيوغرافيك)</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('math-mind')}
              className="w-full min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#0b1f3a] hover:bg-[#132f55] text-white font-bold text-sm transition-colors inline-flex items-center justify-center gap-2"
            >
              <span>ادخل الساحة الذهنية</span>
              <ArrowLeft className="w-4 h-4 text-[#c9a227]" />
            </button>
          </article>
        </div>
      </section>

      {/* Top Participants Card List */}
      <section className="bg-white rounded-3xl border border-[#0b1f3a]/10 p-5 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-[#c9a227]" />
            <h2 className="text-base sm:text-lg font-extrabold text-[#0b1f3a]">
              أوائل المتصدرين
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('leaderboard')}
            className="min-h-[40px] px-3 text-xs sm:text-sm font-bold text-[#a88212] hover:underline"
          >
            القائمة الكاملة
          </button>
        </div>

        {topPlayers.length === 0 ? (
          <p className="text-sm text-[#636369] py-3">
            لم تُسجّل نتائج جولات بعد. ابدأ أول جولة لك لتتصدر القائمة!
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {topPlayers.slice(0, 6).map((entry, idx) => (
              <button
                key={entry.uniqueId}
                type="button"
                onClick={() => onSelectLeaderboardPlayer(entry)}
                className="p-3.5 rounded-2xl border border-[#0b1f3a]/10 bg-[#f6f3ec]/50 hover:border-[#c9a227] hover:bg-[#fcf8ec] text-right transition-all flex items-center justify-between gap-3 min-h-[64px]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-8 h-8 rounded-xl bg-[#0b1f3a] text-[#c9a227] font-bold font-mono-num text-sm flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-[#0b1f3a] truncate">
                      {entry.name}
                    </div>
                    <div className="text-[11px] text-[#636369] truncate">
                      {entry.age} سنة · {entry.country}
                    </div>
                  </div>
                </div>
                <div className="text-left shrink-0">
                  <div className="text-xs text-[#636369]">أعلى جولة</div>
                  <div className="font-extrabold font-mono-num text-sm text-[#a88212]">
                    {entry.bestScore}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
