import React from 'react';
import { Award, CheckCircle2, Globe2, GraduationCap, Trophy, User, X } from 'lucide-react';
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`ملف المتسابق ${entry.name}`}
      className="fixed inset-0 z-50 bg-[#0b1f3a]/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border border-[#0b1f3a]/15 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        dir="rtl"
      >
        {/* Mobile grab indicator */}
        <div className="sm:hidden pt-3 pb-1 bg-[#0b1f3a]">
          <div className="w-10 h-1.5 rounded-full bg-white/30 mx-auto" />
        </div>

        {/* Header */}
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
              <div className="text-xs text-[#c9a227] font-mono-num mt-0.5" dir="ltr">
                {entry.uniqueId}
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

        {/* Details Cards */}
        <div className="p-5 sm:p-6 space-y-5 bg-[#f6f3ec]/60">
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
              </div>
            </div>
          </div>

          {/* Numeric Stat Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="bg-white rounded-2xl border border-[#0b1f3a]/10 p-3.5">
              <div className="text-[11px] text-[#636369]">أعلى جولة</div>
              <div className="text-xl font-extrabold text-[#0b1f3a] font-mono-num">
                {entry.bestScore}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-[#0b1f3a]/10 p-3.5">
              <div className="text-[11px] text-[#636369]">مجموع النقاط</div>
              <div className="text-xl font-extrabold text-[#0b1f3a] font-mono-num">
                {entry.totalScore}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-[#0b1f3a]/10 p-3.5">
              <div className="text-[11px] text-[#636369]">الرصيد الحالي</div>
              <div className="text-xl font-extrabold text-[#a88212] font-mono-num">
                {entry.points}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-[#0b1f3a]/10 p-3.5">
              <div className="text-[11px] text-[#636369]">التقدّم</div>
              <div className="text-xl font-extrabold text-[#0b1f3a] font-mono-num">
                {entry.progress}%
              </div>
            </div>
          </div>

          {/* Secondary Performance Cards */}
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="bg-white rounded-2xl border border-[#0b1f3a]/10 p-3 flex flex-col items-center gap-1">
              <Trophy className="w-4 h-4 text-[#c9a227]" />
              <span className="text-[#636369]">الفوز الكامل</span>
              <strong className="font-mono-num text-sm text-[#0b1f3a]">
                {entry.gamesWon} / {entry.gamesPlayed}
              </strong>
            </div>
            <div className="bg-white rounded-2xl border border-[#0b1f3a]/10 p-3 flex flex-col items-center gap-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              <span className="text-[#636369]">إجابات صحيحة</span>
              <strong className="font-mono-num text-sm text-[#0b1f3a]">
                {entry.correctAnswers}
              </strong>
            </div>
            <div className="bg-white rounded-2xl border border-[#0b1f3a]/10 p-3 flex flex-col items-center gap-1">
              <Award className="w-4 h-4 text-[#0b1f3a]" />
              <span className="text-[#636369]">دقة الإجابة</span>
              <strong className="font-mono-num text-sm text-[#0b1f3a]">
                {accuracy}%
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
