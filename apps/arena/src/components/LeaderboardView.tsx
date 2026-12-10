import React, { useMemo, useState } from 'react';
import { ChevronLeft, Globe2, RefreshCw, Search, Trophy } from 'lucide-react';
import {
  getRoleDisplayLabel,
  type LeaderboardEntry,
  type PlayerProfile,
} from '../types/game';

interface LeaderboardViewProps {
  entries: LeaderboardEntry[];
  currentPlayer: PlayerProfile;
  loading: boolean;
  onRefresh: () => void;
  onSelectPlayer: (entry: LeaderboardEntry) => void;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  entries,
  currentPlayer,
  loading,
  onRefresh,
  onSelectPlayer,
}) => {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.uniqueId.toLowerCase().includes(q) ||
        item.country.toLowerCase().includes(q)
    );
  }, [entries, query]);

  return (
    <div className="space-y-5">
      <section className="bg-white rounded-3xl border border-[#0b1f3a]/10 p-4 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#0b1f3a] text-[#c9a227] flex items-center justify-center shrink-0">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#0b1f3a]">
                لوحة المتصدرين
              </h1>
              <p className="text-xs sm:text-sm text-[#636369]">
                اضغط على اسم أي مشارك لعرض ملفه الشخصي وإحصائياته
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="min-h-[46px] px-5 py-2.5 rounded-2xl border border-[#0b1f3a]/15 hover:border-[#c9a227] text-[#0b1f3a] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'جارٍ التحديث...' : 'تحديث القائمة'}</span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#636369] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث بالاسم، الدولة، أو المعرّف (TLB-...)..."
            className="w-full min-h-[48px] pr-11 pl-4 py-2.5 rounded-2xl border border-[#0b1f3a]/15 bg-[#f6f3ec]/50 text-sm text-[#1d1d1f] placeholder:text-[#636369]/65 focus:outline-none focus:border-[#c9a227]"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#636369]">
            {entries.length === 0
              ? 'لا يوجد مشاركون مسجلون بعد. ابدأ اللعب لتظهر نتيجتك هنا.'
              : 'لا توجد نتائج مطابقة لبحثك.'}
          </div>
        ) : (
          <>
            {/* Mobile Card-Based Leaderboard */}
            <div className="grid grid-cols-1 gap-3 md:hidden">
              {filtered.map((entry, idx) => {
                const isSelf =
                  entry.uniqueId.toUpperCase() === currentPlayer.uniqueId.toUpperCase();
                return (
                  <button
                    key={entry.uniqueId}
                    type="button"
                    onClick={() => onSelectPlayer(entry)}
                    className={`w-full p-4 rounded-2xl border text-right transition-all flex items-center justify-between gap-3 ${
                      isSelf
                        ? 'bg-[#fcf8ec] border-[#c9a227]'
                        : 'bg-[#f6f3ec]/40 border-[#0b1f3a]/10 hover:border-[#c9a227]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-[#0b1f3a] text-[#c9a227] font-mono-num font-extrabold text-sm flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="font-extrabold text-sm text-[#0b1f3a] truncate">
                          {entry.name}
                          {isSelf ? ' (أنت)' : ''}
                        </div>
                        <div className="text-[11px] text-[#636369] truncate">
                          {entry.age} سنة · {getRoleDisplayLabel(entry.role, entry.specialization)}
                        </div>
                        <div className="text-[11px] text-[#636369] flex items-center gap-1 mt-0.5">
                          <Globe2 className="w-3 h-3 text-[#a88212] shrink-0" />
                          <span className="truncate">
                            {entry.country} · {entry.region}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-left">
                        <div className="font-mono-num font-extrabold text-base text-[#0b1f3a]">
                          {entry.bestScore}
                        </div>
                        <div className="text-[10px] text-[#a88212] font-mono-num">
                          رصيد {entry.points}
                        </div>
                      </div>
                      <ChevronLeft className="w-4 h-4 text-[#636369]" />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="border-b border-[#0b1f3a]/15 text-xs text-[#636369]">
                    <th className="py-3 px-3 font-bold">المركز</th>
                    <th className="py-3 px-3 font-bold">المشارك</th>
                    <th className="py-3 px-3 font-bold">العمر والدور</th>
                    <th className="py-3 px-3 font-bold">الدولة والمنطقة</th>
                    <th className="py-3 px-3 font-bold">أعلى جولة</th>
                    <th className="py-3 px-3 font-bold">مجموع النقاط</th>
                    <th className="py-3 px-3 font-bold">الرصيد</th>
                    <th className="py-3 px-3 font-bold">التقدّم</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0b1f3a]/10 text-sm">
                  {filtered.map((entry, idx) => {
                    const isSelf =
                      entry.uniqueId.toUpperCase() === currentPlayer.uniqueId.toUpperCase();
                    return (
                      <tr
                        key={entry.uniqueId}
                        className={isSelf ? 'bg-[#fcf8ec]' : 'hover:bg-[#f6f3ec]/40'}
                      >
                        <td className="py-3.5 px-3 font-mono-num font-extrabold text-[#0b1f3a]">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 px-3">
                          <button
                            type="button"
                            onClick={() => onSelectPlayer(entry)}
                            className="font-bold text-[#0b1f3a] hover:text-[#a88212] hover:underline text-right"
                          >
                            {entry.name}
                            {isSelf && (
                              <span className="text-xs font-semibold text-[#a88212] mr-1.5">
                                (أنت)
                              </span>
                            )}
                          </button>
                        </td>
                        <td className="py-3.5 px-3 text-xs text-[#636369]">
                          {entry.age} سنة · {getRoleDisplayLabel(entry.role, entry.specialization)}
                        </td>
                        <td className="py-3.5 px-3 text-xs text-[#1d1d1f]">
                          {entry.country} · {entry.region}
                        </td>
                        <td className="py-3.5 px-3 font-mono-num font-bold text-[#0b1f3a]">
                          {entry.bestScore}
                        </td>
                        <td className="py-3.5 px-3 font-mono-num text-[#1d1d1f]">
                          {entry.totalScore}
                        </td>
                        <td className="py-3.5 px-3 font-mono-num font-bold text-[#a88212]">
                          {entry.points}
                        </td>
                        <td className="py-3.5 px-3 font-mono-num text-[#1d1d1f]">
                          {entry.progress}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
};
