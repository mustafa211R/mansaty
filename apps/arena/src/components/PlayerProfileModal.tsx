import React from 'react';
import {
  BookOpen,
  Brain,
  CheckCircle2,
  Compass,
  Globe2,
  GraduationCap,
  Lightbulb,
  Trophy,
  User,
  X,
} from 'lucide-react';
import {
  getAgeGroupLabel,
  getRoleDisplayLabel,
  type LeaderboardEntry,
} from '../types/game';

interface PlayerProfileModalProps {
  entry: LeaderboardEntry | null;
  isCurrentUser: boolean;
  onClose: () => void;
}

export const PlayerProfileModal: React.FC<PlayerProfileModalProps> = ({
  entry,
  isCurrentUser,
  onClose,
}) => {
  if (!entry) return null;

  const accuracy =
    entry.questionsAnswered > 0
      ? Math.round((entry.correctAnswers / entry.questionsAnswered) * 100)
      : 0;

  const cognitiveBars = [
    {
      label: 'الدقة المعرفية',
      value: `${accuracy}%`,
      pct: Math.max(8, accuracy),
      color: '#2563eb',
    },
    {
      label: 'إتقان ألعاب العقل',
      value: `${entry.mindGamesWon}`,
      pct: Math.max(8, Math.min(100, entry.mindGamesWon * 10)),
      color: '#059669',
    },
    {
      label: 'المقالات المقروءة',
      value: `${entry.articlesRead}`,
      pct: Math.max(8, Math.min(100, entry.articlesRead * 6)),
      color: '#ea580c',
    },
    {
      label: 'الأسرار المكتشفة',
      value: `${entry.secretsDiscovered}`,
      pct: Math.max(8, Math.min(100, entry.secretsDiscovered * 8)),
      color: '#c9a227',
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`ملف المتسابق ${entry.name}`}
      className="fixed inset-0 z-50 bg-[#0b1f3a]/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl border border-[#0b1f3a]/15 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        dir="rtl"
      >
        <div className="sm:hidden pt-3 pb-1 bg-[#0b1f3a]">
          <div className="w-10 h-1.5 rounded-full bg-white/30 mx-auto" />
        </div>

        <div className="bg-[#0b1f3a] text-white px-5 py-5 flex items-start justify-between gap-4 border-b-2 border-[#c9a227]">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-white/10 border border-[#c9a227]/50 text-[#c9a227] flex items-center justify-center shrink-0">
              <User className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-extrabold text-white truncate">
                {entry.name}
                {isCurrentUser ? ' (أنت)' : ''}
              </h2>
              <div className="text-xs text-[#c9a227] font-bold mt-0.5">
                {entry.thinkingStyle} · <span className="font-mono-num">IQ {entry.estimatedIQ}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة الملف الشخصي"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4 bg-[#f6f3ec]/60 max-h-[80vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-white rounded-2xl border border-[#0b1f3a]/10 p-3.5 flex items-center gap-3">
              <GraduationCap className="w-5 h-5 text-[#a88212] shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] text-[#636369]">الصفة والعمر</div>
                <div className="text-sm font-bold text-[#0b1f3a] truncate">
                  {getRoleDisplayLabel(entry.role, entry.specialization)} · {entry.age} سنة
                </div>
                <div className="text-[11px] text-[#636369] truncate">
                  {getAgeGroupLabel(entry.age)}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#0b1f3a]/10 p-3.5 flex items-center gap-3">
              <Globe2 className="w-5 h-5 text-[#a88212] shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] text-[#636369]">الدولة والمنطقة</div>
                <div className="text-sm font-bold text-[#0b1f3a] truncate">
                  {entry.country} · {entry.region}
                </div>
                <div className="text-[11px] text-[#636369] font-mono-num" dir="ltr">
                  {entry.uniqueId}
                </div>
              </div>
            </div>
          </div>

          {/* Intelligent Profile Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
            <div className="bg-white rounded-2xl border border-[#0b1f3a]/10 p-3">
              <Brain className="w-4 h-4 text-[#a88212] mx-auto mb-1" />
              <div className="text-[11px] text-[#636369]">مؤشر الذكاء</div>
              <div className="text-lg font-extrabold text-[#0b1f3a] font-mono-num">
                {entry.estimatedIQ}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-[#0b1f3a]/10 p-3">
              <Compass className="w-4 h-4 text-[#059669] mx-auto mb-1" />
              <div className="text-[11px] text-[#636369]">ألعاب العقل</div>
              <div className="text-lg font-extrabold text-[#0b1f3a] font-mono-num">
                {entry.mindGamesWon}/{entry.mindGamesPlayed}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-[#0b1f3a]/10 p-3">
              <BookOpen className="w-4 h-4 text-[#2563eb] mx-auto mb-1" />
              <div className="text-[11px] text-[#636369]">مقالات مقروءة</div>
              <div className="text-lg font-extrabold text-[#0b1f3a] font-mono-num">
                {entry.articlesRead}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-[#0b1f3a]/10 p-3">
              <Lightbulb className="w-4 h-4 text-[#7c3aed] mx-auto mb-1" />
              <div className="text-[11px] text-[#636369]">أسرار مكتشفة</div>
              <div className="text-lg font-extrabold text-[#0b1f3a] font-mono-num">
                {entry.secretsDiscovered}
              </div>
            </div>
          </div>

          {/* Cognitive Strength Bars */}
          <div className="bg-white rounded-2xl border border-[#0b1f3a]/10 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-extrabold text-[#0b1f3a]">
              <span>الخريطة الذهنية للمشارك</span>
              <span className="text-[#a88212]">{entry.thinkingStyle}</span>
            </div>
            <div className="space-y-2.5">
              {cognitiveBars.map((bar) => (
                <div key={bar.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#636369]">{bar.label}</span>
                    <span className="font-mono-num font-bold text-[#0b1f3a]">
                      {bar.value}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#f6f3ec] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${bar.pct}%`, backgroundColor: bar.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Classic Quiz Summary */}
          <div className="grid grid-cols-3 gap-2.5 text-xs text-center">
            <div className="bg-white rounded-2xl border border-[#0b1f3a]/10 p-3">
              <Trophy className="w-4 h-4 text-[#c9a227] mx-auto mb-1" />
              <div className="text-[#636369]">أعلى جولة</div>
              <strong className="font-mono-num text-sm text-[#0b1f3a]">
                {entry.bestScore}
              </strong>
            </div>
            <div className="bg-white rounded-2xl border border-[#0b1f3a]/10 p-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 mx-auto mb-1" />
              <div className="text-[#636369]">إجابات صحيحة</div>
              <strong className="font-mono-num text-sm text-[#0b1f3a]">
                {entry.correctAnswers}
              </strong>
            </div>
            <div className="bg-white rounded-2xl border border-[#0b1f3a]/10 p-3">
              <div className="text-[#636369] mt-5">الرصيد</div>
              <strong className="font-mono-num text-sm text-[#a88212]">
                {entry.points}
              </strong>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[48px] rounded-2xl bg-[#0b1f3a] hover:bg-[#132f55] text-white font-bold text-sm transition-colors"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
