import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  TIP_CATEGORY_META,
  TOTAL_MIND_TIPS,
  getMindTipByIndex,
  getMindTipsPage,
  type MindTipItem,
  type TipCategory,
} from '../data/mindTipsEngine';
import type { PlayerProfile } from '../types/game';
import { enrichCognitiveProfile } from '../utils/cognitiveMetrics';

interface MindTipsViewProps {
  player: PlayerProfile;
  onPlayerUpdate: (updated: PlayerProfile) => Promise<void>;
}

const TIPS_PAGE_SIZE = 8;
const SAVED_TIPS_KEY = 'talib_mind_saved_tips';
const READ_TIPS_KEY = 'talib_mind_read_tips';

export const MindTipsView: React.FC<MindTipsViewProps> = ({
  player,
  onPlayerUpdate,
}) => {
  const [tipFilter, setTipFilter] = useState<TipCategory | 'all'>('all');
  const [tipSearch, setTipSearch] = useState('');
  const [tipPage, setTipPage] = useState(0);
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [expandedIds, setExpandedIds] = useState<number[]>([]);

  const [savedTipIds, setSavedTipIds] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_TIPS_KEY);
      return raw ? (JSON.parse(raw) as number[]) : [];
    } catch {
      return [];
    }
  });

  const [readTipIds, setReadTipIds] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem(READ_TIPS_KEY);
      return raw ? (JSON.parse(raw) as number[]) : [];
    } catch {
      return [];
    }
  });

  const tipsResult = useMemo(() => {
    if (showSavedOnly) {
      const savedItems = savedTipIds.map((id) => getMindTipByIndex(id - 1));
      const filtered =
        tipFilter === 'all'
          ? savedItems
          : savedItems.filter((t) => t.category === tipFilter);
      return {
        items: filtered.slice(tipPage * TIPS_PAGE_SIZE, (tipPage + 1) * TIPS_PAGE_SIZE),
        totalMatching: filtered.length,
      };
    }
    return getMindTipsPage(tipPage, TIPS_PAGE_SIZE, tipFilter, tipSearch);
  }, [tipPage, tipFilter, tipSearch, showSavedOnly, savedTipIds]);

  const totalPages = Math.max(1, Math.ceil(tipsResult.totalMatching / TIPS_PAGE_SIZE));

  const toggleExpandAndRead = (tipId: number) => {
    const isExpanded = expandedIds.includes(tipId);
    setExpandedIds((prev) =>
      isExpanded ? prev.filter((id) => id !== tipId) : [...prev, tipId]
    );

    if (!isExpanded && !readTipIds.includes(tipId)) {
      const nextRead = [...readTipIds, tipId];
      setReadTipIds(nextRead);
      try {
        localStorage.setItem(READ_TIPS_KEY, JSON.stringify(nextRead));
      } catch {
        // Ignore storage errors
      }
      const nextArticlesCount = Math.max(player.articlesRead + 1, nextRead.length);
      const updated = enrichCognitiveProfile({
        ...player,
        articlesRead: nextArticlesCount,
        updatedAt: new Date().toISOString(),
      });
      void onPlayerUpdate(updated);
    }
  };

  const toggleSaveTip = (tipId: number) => {
    const exists = savedTipIds.includes(tipId);
    const next = exists ? savedTipIds.filter((x) => x !== tipId) : [tipId, ...savedTipIds];
    setSavedTipIds(next);
    try {
      localStorage.setItem(SAVED_TIPS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const handleRandomTip = () => {
    setShowSavedOnly(false);
    const tip = getMindTipByIndex(Math.floor(Math.random() * TOTAL_MIND_TIPS));
    setTipFilter('all');
    setTipPage(0);
    setTipSearch(`#${tip.id}`);
    setExpandedIds([tip.id]);
  };

  return (
    <div className="space-y-4">
      <section className="bg-white rounded-3xl border border-[#0b1f3a]/10 p-4 sm:p-6 shadow-sm space-y-4">
        {/* Clean Header + Metrics */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#0b1f3a]/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#0b1f3a] text-[#c9a227] flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-[#0b1f3a]">
                موسوعة النصائح والمقالات (21,600+)
              </h2>
              <p className="text-xs text-[#636369]">
                اضغط «اقرأ المقالة» لفتح التطبيق العملي وتوثيق القراءة في ملفك الذكي
              </p>
            </div>
          </div>
          <div className="text-xs font-bold text-[#0b1f3a] bg-[#f6f3ec] px-4 py-2.5 rounded-2xl self-start sm:self-auto">
            المقالات المقروءة:{' '}
            <span className="font-mono-num text-[#a88212]">{player.articlesRead}</span>
          </div>
        </div>

        {/* Filter Bar + Search */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setShowSavedOnly(false);
                setTipFilter('all');
                setTipPage(0);
              }}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                !showSavedOnly && tipFilter === 'all'
                  ? 'bg-[#0b1f3a] text-[#c9a227]'
                  : 'bg-[#f6f3ec] text-[#0b1f3a]'
              }`}
            >
              الكل (21,600)
            </button>
            {(Object.keys(TIP_CATEGORY_META) as TipCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setShowSavedOnly(false);
                  setTipFilter(cat);
                  setTipPage(0);
                }}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  !showSavedOnly && tipFilter === cat
                    ? 'bg-[#0b1f3a] text-[#c9a227]'
                    : 'bg-[#f6f3ec] text-[#0b1f3a]'
                }`}
              >
                {TIP_CATEGORY_META[cat].label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setShowSavedOnly((v) => !v);
                setTipPage(0);
              }}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
                showSavedOnly
                  ? 'bg-[#c9a227] text-[#0b1f3a]'
                  : 'bg-[#f6f3ec] text-[#0b1f3a]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>المحفوظة ({savedTipIds.length})</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative min-w-[200px]">
              <Search className="w-4 h-4 text-[#636369] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={tipSearch}
                onChange={(e) => {
                  setShowSavedOnly(false);
                  setTipSearch(e.target.value);
                  setTipPage(0);
                }}
                placeholder="ابحث بكلمة أو #رقم..."
                className="w-full min-h-[44px] pr-10 pl-3 py-2 rounded-2xl border border-[#0b1f3a]/15 bg-[#f6f3ec]/60 text-xs sm:text-sm focus:outline-none focus:border-[#c9a227]"
              />
            </div>
            <button
              type="button"
              onClick={handleRandomTip}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#0b1f3a] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 text-[#c9a227]" />
              <span>نصيحة عشوائية</span>
            </button>
          </div>
        </div>

        {/* Clean Expandable Cards */}
        {tipsResult.items.length === 0 ? (
          <div className="text-center py-8 text-sm text-[#636369]">
            {showSavedOnly
              ? 'لا توجد نصائح محفوظة بعد.'
              : 'لا توجد نصائح مطابقة لبحثك.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tipsResult.items.map((tip: MindTipItem) => {
              const isSaved = savedTipIds.includes(tip.id);
              const isExpanded = expandedIds.includes(tip.id);
              const isRead = readTipIds.includes(tip.id);

              return (
                <article
                  key={tip.id}
                  className="rounded-3xl border border-[#0b1f3a]/10 bg-[#f6f3ec]/45 p-5 space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs text-[#a88212] font-bold flex items-center gap-1.5">
                        <span>{tip.categoryLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">#{tip.id}</span>
                        {isRead && (
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-emerald-600"
                            aria-label="مقروءة"
                          />
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleSaveTip(tip.id)}
                        aria-label="حفظ النصيحة"
                        className={`min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center ${
                          isSaved
                            ? 'bg-[#c9a227] text-[#0b1f3a]'
                            : 'bg-white text-[#636369] border border-[#0b1f3a]/10'
                        }`}
                      >
                        <Bookmark className="w-4 h-4" />
                      </button>
                    </div>

                    <h3 className="text-base font-extrabold text-[#0b1f3a]">
                      {tip.title}
                    </h3>

                    <p className="text-xs sm:text-sm font-semibold text-[#0b1f3a] leading-relaxed">
                      {tip.hookPhrase}
                    </p>

                    {isExpanded && (
                      <div className="space-y-2.5 pt-1">
                        <div className="p-3 rounded-2xl bg-white border border-[#0b1f3a]/10 text-xs text-[#1d1d1f] leading-relaxed">
                          <strong className="text-[#0b1f3a]">عبارة التطبيق: </strong>
                          {tip.actionScript}
                        </div>
                        <p className="text-xs text-[#636369] leading-relaxed">
                          <strong className="text-[#0b1f3a]">التفسير العلمي: </strong>
                          {tip.whyItWorks}
                        </p>
                        <div className="pt-2 border-t border-[#0b1f3a]/10 text-[11px] text-[#0b1f3a]/85 leading-relaxed">
                          <strong className="text-[#a88212]">الوعي والحماية: </strong>
                          {tip.ethicalShield}
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleExpandAndRead(tip.id)}
                    className="w-full min-h-[42px] px-4 py-2 rounded-2xl bg-white hover:bg-[#0b1f3a] hover:text-white border border-[#0b1f3a]/15 text-[#0b1f3a] text-xs font-extrabold transition-colors"
                  >
                    {isExpanded ? 'إخفاء التفاصيل' : 'اقرأ المقالة والتطبيق الكامل'}
                  </button>
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#0b1f3a]/10 text-xs">
          <span className="text-[#636369] font-mono-num">
            صفحة {tipPage + 1} من {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={tipPage === 0}
              onClick={() => setTipPage((p) => Math.max(0, p - 1))}
              className="min-h-[40px] px-3.5 rounded-xl border border-[#0b1f3a]/15 font-bold disabled:opacity-40 inline-flex items-center gap-1"
            >
              <ChevronRight className="w-4 h-4" />
              <span>السابق</span>
            </button>
            <button
              type="button"
              disabled={tipPage + 1 >= totalPages}
              onClick={() => setTipPage((p) => Math.min(totalPages - 1, p + 1))}
              className="min-h-[40px] px-3.5 rounded-xl border border-[#0b1f3a]/15 font-bold disabled:opacity-40 inline-flex items-center gap-1"
            >
              <span>التالي</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
