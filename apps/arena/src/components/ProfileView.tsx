import React, { useState } from 'react';
import {
  Check,
  Copy,
  Globe2,
  GraduationCap,
  Link2,
  LogOut,
  Save,
  User,
} from 'lucide-react';
import { getTrackStats } from '../data/questions';
import {
  getConfiguredScriptUrl,
  setConfiguredScriptUrl,
  syncPlayerProgress,
} from '../services/playerService';
import {
  TEACHER_SPECIALIZATIONS,
  getAgeGroupLabel,
  getRoleDisplayLabel,
  type PlayerProfile,
  type TeacherSpecialization,
  type UserRole,
} from '../types/game';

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
  const [scriptUrl, setScriptUrl] = useState(() => getConfiguredScriptUrl());
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  const [editAge, setEditAge] = useState(String(player.age));
  const [editRole, setEditRole] = useState<UserRole>(player.role);
  const [editSpec, setEditSpec] = useState<TeacherSpecialization>(
    player.specialization || 'العلوم'
  );
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  const track = getTrackStats(player);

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
    const updated: PlayerProfile = {
      ...player,
      age: parsedAge,
      role: editRole,
      specialization: editRole === 'teacher' ? editSpec : '',
      updatedAt: new Date().toISOString(),
    };
    await onPlayerUpdate(updated);
    setProfileMsg('تم تحديث العمر والتخصص بنجاح وسيتم اختيار الأسئلة وفقاً لهما.');
  };

  const handleSaveSheetConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMessage(null);
    setSyncing(true);
    try {
      setConfiguredScriptUrl(scriptUrl);
      const synced = await syncPlayerProgress(player);
      await onPlayerUpdate(synced);
      setSaveMessage('تم حفظ رابط Google Apps Script ومزامنة بياناتك بنجاح.');
    } catch {
      setSaveMessage('تعذّر إتمام المزامنة، يرجى التأكد من صحة الرابط.');
    } finally {
      setSyncing(false);
    }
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
              استخدم هذا المعرّف لاستعادة نقاطك وتقدّمك لاحقاً.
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

        {/* Stat Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-2xl bg-[#f6f3ec]">
            <div className="text-xs text-[#636369]">رصيد النقاط</div>
            <div className="text-2xl font-extrabold text-[#a88212] font-mono-num">
              {player.points}
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-[#f6f3ec]">
            <div className="text-xs text-[#636369]">أعلى نتيجة</div>
            <div className="text-2xl font-extrabold text-[#0b1f3a] font-mono-num">
              {player.bestScore}
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-[#f6f3ec]">
            <div className="text-xs text-[#636369]">مجموع النقاط</div>
            <div className="text-2xl font-extrabold text-[#0b1f3a] font-mono-num">
              {player.totalScore}
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-[#f6f3ec]">
            <div className="text-xs text-[#636369]">نسبة التقدّم</div>
            <div className="text-2xl font-extrabold text-[#0b1f3a] font-mono-num">
              {player.progress}%
            </div>
          </div>
        </div>

        {/* Track Progress Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
          <div className="p-4 rounded-2xl border border-[#0b1f3a]/10 flex items-center justify-between">
            <span className="text-[#636369]">مسار الأسئلة المنجز</span>
            <strong className="font-mono-num text-[#0b1f3a]">
              {track.completedInTrack} / {track.totalEligible}
            </strong>
          </div>
          <div className="p-4 rounded-2xl border border-[#0b1f3a]/10 flex items-center justify-between">
            <span className="text-[#636369]">مرات الفوز (10/10)</span>
            <strong className="font-mono-num text-[#0b1f3a]">
              {player.gamesWon} / {player.gamesPlayed}
            </strong>
          </div>
          <div className="p-4 rounded-2xl border border-[#0b1f3a]/10 flex items-center justify-between">
            <span className="text-[#636369]">الفئة العمرية</span>
            <strong className="text-xs text-[#0b1f3a]">{getAgeGroupLabel(player.age)}</strong>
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

      {/* Google Apps Script Connector Card */}
      <section className="bg-white rounded-3xl border border-[#0b1f3a]/10 p-5 sm:p-8 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5">
          <Link2 className="w-5 h-5 text-[#a88212]" />
          <h2 className="text-lg font-extrabold text-[#0b1f3a]">
            ربط جدول Google Sheet عبر Google Apps Script
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-[#636369] leading-relaxed">
          تُحفظ البيانات تلقائياً في المتصفح وفي الخادم الداخلي. ولربطها مباشرة بجدول Google Sheet، الصق رابط الويب (<span dir="ltr" className="font-mono-num">/exec</span>) هنا واضغط حفظ ومزامنة.
        </p>

        <form onSubmit={handleSaveSheetConfig} className="flex flex-col sm:flex-row gap-3">
          <input
            type="url"
            dir="ltr"
            value={scriptUrl}
            onChange={(e) => setScriptUrl(e.target.value)}
            placeholder="https://script.google.com/macros/s/.../exec"
            className="flex-1 min-h-[46px] px-4 py-2 rounded-2xl border border-[#0b1f3a]/20 bg-[#f6f3ec]/50 font-mono-num text-xs sm:text-sm text-[#1d1d1f] focus:outline-none focus:border-[#c9a227]"
          />
          <button
            type="submit"
            disabled={syncing}
            className="min-h-[46px] px-6 py-2 rounded-2xl bg-[#0b1f3a] hover:bg-[#132f55] text-white text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-60"
          >
            <Save className="w-4 h-4 text-[#c9a227]" />
            <span>{syncing ? 'جارٍ المزامنة...' : 'حفظ ومزامنة'}</span>
          </button>
        </form>

        {saveMessage && (
          <p className="text-xs sm:text-sm font-semibold text-emerald-700">{saveMessage}</p>
        )}
      </section>
    </div>
  );
};
