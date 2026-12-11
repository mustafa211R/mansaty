import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Brain,
  ChevronLeft,
  Compass,
  Globe2,
  Lightbulb,
  RefreshCw,
  Search,
  Trophy,
} from 'lucide-react';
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

type ChartMetric = 'iq' | 'bestScore' | 'mindGames' | 'secrets' | 'articles';

const CHART_METRICS: { id: ChartMetric; label: string; color: string }[] = [
  { id: 'iq', label: 'مؤشر الذكاء (IQ)', color: '#c9a227' },
  { id: 'bestScore', label: 'أعلى جولة', color: '#2563eb' },
  { id: 'mindGames', label: 'ألعاب العقل', color: '#059669' },
  { id: 'secrets', label: 'الأسرار المكتشفة', color: '#7c3aed' },
  { id: 'articles', label: 'المقالات المقروءة', color: '#ea580c' },
];

function getMetricValue(entry: LeaderboardEntry, metric: ChartMetric): number {
  switch (metric) {
    case 'iq':
      return entry.estimatedIQ || 96;
    case 'bestScore':
      return entry.bestScore || 0;
    case 'mindGames':
      return entry.mindGamesWon || 0;
    case 'secrets':
      return entry.secretsDiscovered || 0;
    case 'articles':
      return entry.articlesRead || 0;
  }
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  entries,
  currentPlayer,
  loading,
  onRefresh,
  onSelectPlayer,
}) => {
  const [query, setQuery] = useState('');
  const [chartMetric, setChartMetric] = useState<ChartMetric>('iq');

  const sortedEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? entries.filter(
          (item) =>
            item.name.toLowerCase().includes(q) ||
            item.uniqueId.toLowerCase().includes(q) ||
            item.country.toLowerCase().includes(q) ||
            (item.thinkingStyle || '').toLowerCase().includes(q)
        )
      : [...entries];

    return list.sort((a, b) => {
      const diff = getMetricValue(b, chartMetric) - getMetricValue(a, chartMetric);
      if (diff !== 0) return diff;
      if (b.estimatedIQ !== a.estimatedIQ) return b.estimatedIQ - a.estimatedIQ;
      return b.bestScore - a.bestScore;
    });
  }, [entries, query, chartMetric]);

  const chartTop = useMemo(() => sortedEntries.slice(0, 7), [sortedEntries]);
  const maxVal = useMemo(() => {
    const rawMax = Math.max(
      1,
      ...chartTop.map((item) => getMetricValue(item, chartMetric))
    );
    return chartMetric === 'iq' ? Math.max(160, rawMax) : rawMax;
  }, [chartTop, chartMetric]);

  const summary = useMemo(() => {
    if (entries.length === 0) {
      return { topIQ: 96, totalMind: 0, totalSecrets: 0, totalArticles: 0 };
    }
    return {
      topIQ: Math.max(...entries.map((e) => e.estimatedIQ || 96)),
      totalMind: entries.reduce((acc, e) => acc + (e.mindGamesWon || 0), 0),
      totalSecrets: entries.reduce((acc, e) => acc + (e.secretsDiscovered || 0), 0),
      totalArticles: entries.reduce((acc, e) => acc + (e.articlesRead || 0), 0),
    };
  }, [entries]);

  const activeMetricMeta =
    CHART_METRICS.find((m) => m.id === chartMetric) || CHART_METRICS[0];

  return (
    <div className="space-y-5">
      {/* Analytics Graph & Summary Card */}
      <section className="rounded-3xl bg-[#0b1f3a] text-white border border-[#c9a227]/40 p-5 sm:p-7 shadow-md space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/10 text-[#c9a227] flex items-center justify-center shrink-0">
              <BarChart3 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-white">
                لوحة المتصدرين والملفات الذكية
              </h1>
              <p className="text-xs text-white/75">
                رسم بياني لمؤشر الذكاء، أنماط التفكير، ألعاب العقل، المقالات، والأسرار المكتشفة
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="min-h-[44px] px-5 py-2 rounded-2xl bg-[#c9a227] hover:bg-[#b8911f] text-[#0b1f3a] text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 whitespace-nowrap self-start sm:self-auto"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'جارٍ التحديث...' : 'تحديث البيانات'}</span>
          </button>
        </div>

        {/* 4 Compact Global Intelligence KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="rounded-2xl bg-white/10 border border-white/10 p-3">
            <div className="text-[11px] text-white/70">أعلى مؤشر ذكاء (IQ)</div>
            <div className="text-xl font-extrabold text-[#c9a227] font-mono-num mt-0.5">
              {summary.topIQ}
            </div>
          </div>
          <div className="rounded-2xl bg-white/10 border border-white/10 p-3">
            <div className="text-[11px] text-white/70">ألعاب عقل محلولة</div>
            <div className="text-xl font-extrabold text-white font-mono-num mt-0.5">
              {summary.totalMind}
            </div>
          </div>
          <div className="rounded-2xl bg-white/10 border border-white/10 p-3">
            <div className="text-[11px] text-white/70">الأسرار المكتشفة</div>
            <div className="text-xl font-extrabold text-emerald-300 font-mono-num mt-0.5">
              {summary.totalSecrets}
            </div>
          </div>
          <div className="rounded-2xl bg-white/10 border border-white/10 p-3">
            <div className="text-[11px] text-white/70">المقالات المقروءة</div>
            <div className="text-xl font-extrabold text-sky-300 font-mono-num mt-0.5">
              {summary.totalArticles}
            </div>
          </div>
        </div>

        {/* Metric Switcher */}
        <div className="flex flex-wrap gap-1.5">
          {CHART_METRICS.map((m) => {
            const active = chartMetric === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setChartMetric(m.id)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  active
                    ? 'bg-[#c9a227] text-[#0b1f3a]'
                    : 'bg-white/10 text-white/80 hover:bg-white/15'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        {/* Aesthetic Visual Bar Chart */}
        {chartTop.length > 0 && (
          <div className="rounded-2xl bg-[#081729] border border-white/10 p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between text-xs text-white/75">
              <span>توزيع أوائل المشاركين حسب: {activeMetricMeta.label}</span>
              <span>اضغط على أي شريط لعرض الملف الذهني</span>
            </div>

            <div className="space-y-2.5">
              {chartTop.map((entry, idx) => {
                const val = getMetricValue(entry, chartMetric);
                const pct =
                  chartMetric === 'iq'
                    ? Math.max(12, Math.min(100, Math.round(((val - 70) / (maxVal - 70)) * 100)))
                    : Math.max(8, Math.round((val / maxVal) * 100));
                const isSelf =
                  entry.uniqueId.toUpperCase() === currentPlayer.uniqueId.toUpperCase();

                return (
                  <button
                    key={entry.uniqueId}
                    type="button"
                    onClick={() => onSelectPlayer(entry)}
                    className="w-full text-right group block"
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-bold text-white group-hover:text-[#c9a227] truncate">
                        <span className="font-mono-num text-[#c9a227] ml-1.5">
                          #{idx + 1}
                        </span>
                        {entry.name}
                        {isSelf ? ' (أنت)' : ''}
                        <span className="text-[11px] font-normal text-white/60 mr-2">
                          · {entry.thinkingStyle}
                        </span>
                      </span>
                      <span className="font-mono-num font-extrabold text-[#c9a227] shrink-0">
                        {val}
                      </span>
                    </div>
                    <div className="h-3.5 w-full rounded-full bg-white/10 overflow-hidden p-0.5">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: isSelf ? '#c9a227' : activeMetricMeta.color,
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Search & Participant Directory */}
      <section className="bg-white rounded-3xl border border-[#0b1f3a]/10 p-4 sm:p-6 shadow-sm space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#636369] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث بالاسم، نمط التفكير، الدولة، أو المعرّف..."
            className="w-full min-h-[48px] pr-11 pl-4 py-2.5 rounded-2xl border border-[#0b1f3a]/15 bg-[#f6f3ec]/50 text-sm text-[#1d1d1f] placeholder:text-[#636369]/65 focus:outline-none focus:border-[#c9a227]"
          />
        </div>

        {sortedEntries.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#636369]">
            {entries.length === 0
              ? 'لا يوجد مشاركون مسجلون بعد.'
              : 'لا توجد نتائج مطابقة لبحثك.'}
          </div>
        ) : (
          <>
            {/* Mobile Card-Based Leaderboard */}
            <div className="grid grid-cols-1 gap-3 md:hidden">
              {sortedEntries.map((entry, idx) => {
                const isSelf =
                  entry.uniqueId.toUpperCase() === currentPlayer.uniqueId.toUpperCase();
                return (
                  <button
                    key={entry.uniqueId}
                    type="button"
                    onClick={() => onSelectPlayer(entry)}
                    className={`w-full p-4 rounded-2xl border text-right transition-all space-y-3 ${
                      isSelf
                        ? 'bg-[#fcf8ec] border-[#c9a227]'
                        : 'bg-[#f6f3ec]/40 border-[#0b1f3a]/10 hover:border-[#c9a227]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-[#0b1f3a] text-[#c9a227] font-mono-num font-extrabold text-sm flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="font-extrabold text-sm text-[#0b1f3a] truncate">
                            {entry.name}
                            {isSelf ? ' (أنت)' : ''}
                          </div>
                          <div className="text-[11px] text-[#a88212] font-bold truncate">
                            {entry.thinkingStyle} · {entry.age} سنة
                          </div>
                          <div className="text-[11px] text-[#636369] flex items-center gap-1">
                            <Globe2 className="w-3 h-3 shrink-0" />
                            <span className="truncate">
                              {entry.country} · {entry.region}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <div className="text-left">
                          <div className="font-mono-num font-extrabold text-base text-[#0b1f3a]">
                            IQ {entry.estimatedIQ}
                          </div>
                          <div className="text-[10px] text-[#a88212] font-mono-num">
                            أعلى جولة {entry.bestScore}
                          </div>
                        </div>
                        <ChevronLeft className="w-4 h-4 text-[#636369]" />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#0b1f3a]/10 text-[11px] text-[#636369] text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Compass className="w-3 h-3 text-[#059669]" />
                        <span className="font-mono-num font-bold text-[#0b1f3a]">
                          {entry.mindGamesWon}
                        </span>
                        <span>ألعاب</span>
                      </div>
                      <div className="flex items-center justify-center gap-1">
                        <BookOpen className="w-3 h-3 text-[#2563eb]" />
                        <span className="font-mono-num font-bold text-[#0b1f3a]">
                          {entry.articlesRead}
                        </span>
                        <span>مقالات</span>
                      </div>
                      <div className="flex items-center justify-center gap-1">
                        <Lightbulb className="w-3 h-3 text-[#7c3aed]" />
                        <span className="font-mono-num font-bold text-[#0b1f3a]">
                          {entry.secretsDiscovered}
                        </span>
                        <span>أسرار</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Desktop Intelligent Profile Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="border-b border-[#0b1f3a]/15 text-xs text-[#636369]">
                    <th className="py-3 px-2.5 font-bold">المركز</th>
                    <th className="py-3 px-2.5 font-bold">المشارك</th>
                    <th className="py-3 px-2.5 font-bold">نمط التفكير والدور</th>
                    <th className="py-3 px-2.5 font-bold">الدولة</th>
                    <th className="py-3 px-2.5 font-bold">مؤشر IQ</th>
                    <th className="py-3 px-2.5 font-bold">أعلى جولة</th>
                    <th className="py-3 px-2.5 font-bold">ألعاب العقل</th>
                    <th className="py-3 px-2.5 font-bold">مقالات</th>
                    <th className="py-3 px-2.5 font-bold">أسرار</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0b1f3a]/10 text-sm">
                  {sortedEntries.map((entry, idx) => {
                    const isSelf =
                      entry.uniqueId.toUpperCase() === currentPlayer.uniqueId.toUpperCase();
                    return (
                      <tr
                        key={entry.uniqueId}
                        className={isSelf ? 'bg-[#fcf8ec]' : 'hover:bg-[#f6f3ec]/40'}
                      >
                        <td className="py-3.5 px-2.5 font-mono-num font-extrabold text-[#0b1f3a]">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 px-2.5">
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
                        <td className="py-3.5 px-2.5 text-xs">
                          <div className="font-bold text-[#0b1f3a] inline-flex items-center gap-1">
                            <Brain className="w-3.5 h-3.5 text-[#a88212]" />
                            <span>{entry.thinkingStyle}</span>
                          </div>
                          <div className="text-[11px] text-[#636369]">
                            {entry.age} سنة · {getRoleDisplayLabel(entry.role, entry.specialization)}
                          </div>
                        </td>
                        <td className="py-3.5 px-2.5 text-xs text-[#1d1d1f]">
                          {entry.country} · {entry.region}
                        </td>
                        <td className="py-3.5 px-2.5 font-mono-num font-extrabold text-[#a88212]">
                          {entry.estimatedIQ}
                        </td>
                        <td className="py-3.5 px-2.5 font-mono-num font-bold text-[#0b1f3a]">
                          {entry.bestScore}
                        </td>
                        <td className="py-3.5 px-2.5 font-mono-num text-[#1d1d1f]">
                          {entry.mindGamesWon}/{entry.mindGamesPlayed}
                        </td>
                        <td className="py-3.5 px-2.5 font-mono-num text-[#1d1d1f]">
                          {entry.articlesRead}
                        </td>
                        <td className="py-3.5 px-2.5 font-mono-num text-[#1d1d1f]">
                          {entry.secretsDiscovered}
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
