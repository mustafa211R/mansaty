import React, { useState } from 'react';
import {
  BookOpen,
  Brain,
  Check,
  Compass,
  Copy,
  Globe2,
  GraduationCap,
  Lightbulb,
  LogOut,
  User,
} from 'lucide-react';
import { getTrackStats } from '../data/questions';
import {
  TEACHER_SPECIALIZATIONS,
  getAgeGroupLabel,
  getRoleDisplayLabel,
  type PlayerProfile,
  type TeacherSpecialization,
  type UserRole,
} from '../types/game';
import { enrichCognitiveProfile } from '../utils/cognitiveMetrics';

interface ProfileViewProps {
  player: PlayerProfile;
  onPlayerUpdate: (updated: PlayerProfile) => Promise<void>;
  onLogout: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  player,
  onPlayerUpdate,
  onLogout,
}) => {
  const [copied, setCopied] = useState(false);

  const [editAge, setEditAge] = useState(String(player.age));
  const [editRole, setEditRole] = useState<UserRole>(player.role);
  const [editSpec, setEditSpec] = useState<TeacherSpecialization>(
    player.specialization || 'العلوم'
  );
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  const track = getTrackStats(player);

  const accuracy =
    player.questionsAnswered > 0
      ? Math.round((player.correctAnswers / player.questionsAnswered) * 100)
      : 0;

  const cognitiveDimensions = [
    {
      label: 'الدقة المعرفية في المسابقات',
      val: `${accuracy}%`,
      pct: Math.max(10, accuracy),
      color: '#2563eb',
    },
    {
      label: 'ألعاب العقل والمنطق والهندسة',
      val: `${player.mindGamesWon} فوز من ${player.mindGamesPlayed}`,
      pct: Math.max(10, Math.min(100, player.mindGamesWon * 10)),
      color: '#059669',
    },
    {
      label: 'المقالات والنصائح النفسية المقروءة',
      val: `${player.articlesRead} مقالة`,
      pct: Math.max(10, Math.min(100, player.articlesRead * 6)),
      color: '#ea580c',
    },
    {
      label: 'الأسرار والخدع الذهنية المكتشفة',
      val: `${player.secretsDiscovered} سر`,
      pct: Math.max(10, Math.min(100, player.secretsDiscovered * 8)),
      color: '#c9a227',
    },
  ];

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(player.uniqueId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore
    }
  };

  const handleUpdateAgeRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    const parsedAge = Math.floor(Number(editAge));
    if (!Number.isFinite(parsedAge) || parsedAge < 6 || parsedAge > 100) {
      setProfileMsg('الحد الأدنى للعمر هو 6 سنوات.');
      return;
    }
    const updated = enrichCognitiveProfile({
      ...player,
      age: parsedAge,
      role: editRole,
      specialization: editRole === 'teacher' ? editSpec : '',
      updatedAt: new Date().toISOString(),
    });
    await onPlayerUpdate(updated);
    setProfileMsg('تم تحديث العمر والتخصص بنجاح وسيتم اختيار الأسئلة وفقاً لهما.');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Player Identity Card */}
      <section className="bg-white rounded-3xl border border-[#0b1f3a]/10 p-5 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#0b1f3a]/10 pb-5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#0b1f3a] text-[#c9a227] flex items-center justify-center shrink-0">
              <User className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#0b1f3a]">
                {player.name}
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#636369] mt-1">
                <span>{player.age} سنة</span>
                <span aria-hidden="true">·</span>
                <span>{getRoleDisplayLabel(player.role, player.specialization)}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[#0b1f3a] font-semibold">
                  <Globe2 className="w-3.5 h-3.5 text-[#a88212]" />
                  {player.country} ({player.region})
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="min-h-[46px] px-5 py-2.5 rounded-2xl border border-red-200 text-red-700 hover:bg-red-50 text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            <span>تسجيل الخروج</span>
          </button>
        </div>

        {/* Unique ID Card */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#0b1f3a] text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="text-xs text-[#c9a227] font-bold mb-1">
              معرّف الدخول الفريد الخاص بك
            </div>
            <p className="text-xs text-white/75">
              استخدم هذا المعرّف لاستعادة ملفك الذكي ونقاطك وتقدّمك لاحقاً.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span
              className="px-4 py-2 rounded-xl bg-white/10 font-mono-num text-base sm:text-lg font-extrabold tracking-wider text-[#c9a227]"
              dir="ltr"
            >
              {player.uniqueId}
            </span>
            <button
              type="button"
              onClick={() => void handleCopyId()}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#c9a227] hover:bg-[#b8911f] text-[#0b1f3a] text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'تم النسخ' : 'نسخ'}</span>
            </button>
          </div>
        </div>

        {/* Intelligent Cognitive Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-2xl bg-[#f6f3ec]">
            <div className="text-xs text-[#636369] flex items-center gap-1.5">
              <Brain className="w-3.5 h-3.5 text-[#a88212]" />
              <span>مؤشر الذكاء (IQ)</span>
            </div>
            <div className="text-2xl font-extrabold text-[#0b1f3a] font-mono-num mt-1">
              {player.estimatedIQ}
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-[#f6f3ec]">
            <div className="text-xs text-[#636369] flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-[#059669]" />
              <span>ألعاب العقل</span>
            </div>
            <div className="text-2xl font-extrabold text-[#0b1f3a] font-mono-num mt-1">
              {player.mindGamesWon}/{player.mindGamesPlayed}
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-[#f6f3ec]">
            <div className="text-xs text-[#636369] flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-[#2563eb]" />
              <span>المقالات المقروءة</span>
            </div>
            <div className="text-2xl font-extrabold text-[#0b1f3a] font-mono-num mt-1">
              {player.articlesRead}
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-[#f6f3ec]">
            <div className="text-xs text-[#636369] flex items-center gap-1.5">
              <Lightbulb className="w-3.5 h-3.5 text-[#7c3aed]" />
              <span>الأسرار المكتشفة</span>
            </div>
            <div className="text-2xl font-extrabold text-[#a88212] font-mono-num mt-1">
              {player.secretsDiscovered}
            </div>
          </div>
        </div>

        {/* Cognitive Strength Chart Card */}
        <div className="p-5 rounded-2xl border border-[#0b1f3a]/10 bg-[#f6f3ec]/40 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-extrabold text-[#0b1f3a]">
              الملف المعرفي الذكي ونمط التفكير
            </h2>
            <span className="text-xs font-extrabold text-[#a88212]">
              النمط السائد: {player.thinkingStyle}
            </span>
          </div>

          <div className="space-y-3">
            {cognitiveDimensions.map((dim) => (
              <div key={dim.label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-[#1d1d1f] font-semibold">{dim.label}</span>
                  <span className="font-mono-num font-bold text-[#0b1f3a]">{dim.val}</span>
                </div>
                <div className="h-2.5 rounded-full bg-white border border-[#0b1f3a]/10 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${dim.pct}%`, backgroundColor: dim.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Points & Track Progress Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
          <div className="p-3.5 rounded-2xl border border-[#0b1f3a]/10">
            <span className="text-xs text-[#636369] block">رصيد النقاط</span>
            <strong className="font-mono-num text-lg text-[#a88212]">
              {player.points}
            </strong>
          </div>
          <div className="p-3.5 rounded-2xl border border-[#0b1f3a]/10">
            <span className="text-xs text-[#636369] block">أعلى جولة</span>
            <strong className="font-mono-num text-lg text-[#0b1f3a]">
              {player.bestScore}
            </strong>
          </div>
          <div className="p-3.5 rounded-2xl border border-[#0b1f3a]/10">
            <span className="text-xs text-[#636369] block">مسار الأسئلة</span>
            <strong className="font-mono-num text-sm text-[#0b1f3a]">
              {track.completedInTrack} / {track.totalEligible}
            </strong>
          </div>
          <div className="p-3.5 rounded-2xl border border-[#0b1f3a]/10">
            <span className="text-xs text-[#636369] block">الفئة العمرية</span>
            <strong className="text-xs text-[#0b1f3a]">
              {getAgeGroupLabel(player.age)}
            </strong>
          </div>
        </div>
      </section>

      {/* Age & Specialization Settings Card */}
      <section className="bg-white rounded-3xl border border-[#0b1f3a]/10 p-5 sm:p-8 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5">
          <GraduationCap className="w-5 h-5 text-[#a88212]" />
          <h2 className="text-lg font-extrabold text-[#0b1f3a]">
            تخصيص العمر والدور التعليمي
          </h2>
        </div>

        <form onSubmit={handleUpdateAgeRole} className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end">
          <div className="sm:col-span-3">
            <label htmlFor="editAge" className="block text-xs font-bold text-[#0b1f3a] mb-1.5">
              العمر (6+ سنوات)
            </label>
            <input
              id="editAge"
              type="number"
              min={6}
              max={100}
              required
              value={editAge}
              onChange={(e) => setEditAge(e.target.value)}
              className="w-full min-h-[46px] px-4 py-2 rounded-2xl border border-[#0b1f3a]/20 bg-[#f6f3ec]/50 font-mono-num text-sm"
            />
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="editRole" className="block text-xs font-bold text-[#0b1f3a] mb-1.5">
              الصفة
            </label>
            <select
              id="editRole"
              value={editRole}
              onChange={(e) => setEditRole(e.target.value as UserRole)}
              className="w-full min-h-[46px] px-4 py-2 rounded-2xl border border-[#0b1f3a]/20 bg-[#f6f3ec]/50 text-sm font-bold"
            >
              <option value="student">طالب</option>
              <option value="teacher">أستاذ</option>
            </select>
          </div>

          <div className="sm:col-span-4">
            <label htmlFor="editSpec" className="block text-xs font-bold text-[#0b1f3a] mb-1.5">
              تخصص الأستاذ
            </label>
            <select
              id="editSpec"
              disabled={editRole !== 'teacher'}
              value={editSpec}
              onChange={(e) => setEditSpec(e.target.value as TeacherSpecialization)}
              className="w-full min-h-[46px] px-4 py-2 rounded-2xl border border-[#0b1f3a]/20 bg-[#f6f3ec]/50 text-sm font-bold disabled:opacity-50"
            >
              {TEACHER_SPECIALIZATIONS.map((spec) => (
                <option key={spec} value={spec}>
                  {spec}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full min-h-[46px] px-4 py-2 rounded-2xl bg-[#c9a227] hover:bg-[#b8911f] text-[#0b1f3a] font-extrabold text-sm transition-colors"
            >
              حفظ
            </button>
          </div>
        </form>

        {profileMsg && (
          <p className="text-xs sm:text-sm font-semibold text-[#0b1f3a]">{profileMsg}</p>
        )}
      </section>
    </div>
  );
};
