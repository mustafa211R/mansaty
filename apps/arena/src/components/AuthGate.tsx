import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpenCheck,
  Brain,
  Calculator,
  GraduationCap,
  KeyRound,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { loginWithUniqueId, registerNewPlayer } from '../services/playerService';
import {
  TEACHER_SPECIALIZATIONS,
  type PlayerProfile,
  type TeacherSpecialization,
  type UserRole,
} from '../types/game';

interface AuthGateProps {
  onAuthenticated: (player: PlayerProfile) => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [name, setName] = useState('');
  const [age, setAge] = useState('15');
  const [role, setRole] = useState<UserRole>('student');
  const [specialization, setSpecialization] = useState<TeacherSpecialization>('العلوم');
  const [uniqueId, setUniqueId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'register') {
        const parsedAge = Number(age);
        if (!Number.isFinite(parsedAge) || parsedAge < 6 || parsedAge > 100) {
          throw new Error('الحد الأدنى للعمر هو 6 سنوات (الرجاء إدخال عمر بين 6 و 100 سنة).');
        }
        const player = await registerNewPlayer({
          name,
          age: parsedAge,
          role,
          specialization: role === 'teacher' ? specialization : '',
        });
        onAuthenticated(player);
      } else {
        const player = await loginWithUniqueId(uniqueId);
        onAuthenticated(player);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ غير متوقع، حاول مرة أخرى.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f3ec]" dir="rtl">
      <header className="bg-[#0b1f3a] text-white border-b-2 border-[#c9a227]/40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 sm:py-10 flex flex-col items-center text-center">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-white p-1.5 border-2 border-[#c9a227] shadow-lg mb-4 overflow-hidden">
            <img
              src={`${import.meta.env.BASE_URL}assets/aistudio/logo_d654b549.png`}
              alt="شعار ميدان الذكاء - منصة طالب"
              className="w-full h-full object-contain rounded-full"
              referrerPolicy="no-referrer"
            />
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white max-w-2xl text-balance">
            ميدان الذكاء — منصة طالب
          </h1>
          <div className="gold-line w-32 my-3" />
          <p className="text-white/80 text-sm sm:text-base max-w-xl">
            تحدي الذكاء والمعرفة بأسلوب المسابقات الكبرى — أسئلة مخصصة حسب العمر والتخصص بإشراف الأستاذ مصطفى رحيم فندي
          </p>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Registration / Login Card */}
        <section className="lg:col-span-7 bg-white rounded-3xl border border-[#0b1f3a]/10 p-5 sm:p-8 shadow-sm flex flex-col justify-between">
          <div>
            {/* Card Tabs */}
            <div className="grid grid-cols-2 gap-2 p-1.5 bg-[#f6f3ec] rounded-2xl mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`min-h-[48px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 ${
                  mode === 'register'
                    ? 'bg-[#0b1f3a] text-white shadow-sm'
                    : 'text-[#0b1f3a]/75 hover:text-[#0b1f3a]'
                }`}
              >
                <UserPlus className="w-4 h-4 shrink-0" />
                <span>تسجيل مشارك جديد</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`min-h-[48px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 ${
                  mode === 'login'
                    ? 'bg-[#0b1f3a] text-white shadow-sm'
                    : 'text-[#0b1f3a]/75 hover:text-[#0b1f3a]'
                }`}
              >
                <KeyRound className="w-4 h-4 shrink-0" />
                <span>الدخول بالمعرّف الفريد</span>
              </button>
            </div>

            <h2 className="text-xl sm:text-2xl font-extrabold text-[#0b1f3a] mb-1.5">
              {mode === 'register' ? 'سجّل بياناتك لتخصيص الأسئلة' : 'استعادة ملفك الشخصي'}
            </h2>
            <p className="text-xs sm:text-sm text-[#636369] mb-6">
              {mode === 'register'
                ? 'تُختار الأسئلة وتتبع مسارات التقدّم بناءً على عمرك وصفتك وتخصصك، مع تحديد الدولة والمنطقة تلقائياً.'
                : 'أدخل المعرّف الفريد الخاص بك (مثال: TLB-482917) لاستعادة نقاطك وتقدّمك.'}
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' ? (
                <>
                  {/* Name + Age Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                    <div className="sm:col-span-8">
                      <label
                        htmlFor="playerName"
                        className="block text-xs sm:text-sm font-bold text-[#0b1f3a] mb-1.5"
                      >
                        الاسم الكامل
                      </label>
                      <input
                        id="playerName"
                        type="text"
                        required
                        minLength={2}
                        maxLength={60}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="مثال: أحمد علي محمد"
                        className="w-full min-h-[48px] px-4 py-3 rounded-2xl border border-[#0b1f3a]/20 bg-[#f6f3ec]/50 text-[#1d1d1f] placeholder:text-[#636369]/60 focus:outline-none focus:border-[#c9a227] focus:ring-2 focus:ring-[#c9a227]/30"
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <label
                        htmlFor="playerAge"
                        className="block text-xs sm:text-sm font-bold text-[#0b1f3a] mb-1.5"
                      >
                        العمر (6+ سنوات)
                      </label>
                      <input
                        id="playerAge"
                        type="number"
                        required
                        min={6}
                        max={100}
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        className="w-full min-h-[48px] px-4 py-3 rounded-2xl border border-[#0b1f3a]/20 bg-[#f6f3ec]/50 text-[#1d1d1f] font-mono-num focus:outline-none focus:border-[#c9a227] focus:ring-2 focus:ring-[#c9a227]/30"
                      />
                    </div>
                  </div>

                  {/* Role / Specialization Card Toggle */}
                  <div>
                    <span className="block text-xs sm:text-sm font-bold text-[#0b1f3a] mb-2">
                      الصفة / الدور التعليمي
                    </span>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setRole('student')}
                        className={`min-h-[54px] p-3 rounded-2xl border-2 text-right transition-all flex items-center gap-3 ${
                          role === 'student'
                            ? 'bg-[#0b1f3a] border-[#0b1f3a] text-white shadow-sm'
                            : 'bg-[#f6f3ec]/50 border-[#0b1f3a]/15 text-[#0b1f3a] hover:border-[#c9a227]'
                        }`}
                      >
                        <BookOpenCheck
                          className={`w-5 h-5 shrink-0 ${
                            role === 'student' ? 'text-[#c9a227]' : 'text-[#a88212]'
                          }`}
                        />
                        <div>
                          <div className="font-bold text-sm">طالب</div>
                          <div
                            className={`text-[11px] ${
                              role === 'student' ? 'text-white/75' : 'text-[#636369]'
                            }`}
                          >
                            مسار حسب الفئة العمرية
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setRole('teacher')}
                        className={`min-h-[54px] p-3 rounded-2xl border-2 text-right transition-all flex items-center gap-3 ${
                          role === 'teacher'
                            ? 'bg-[#0b1f3a] border-[#0b1f3a] text-white shadow-sm'
                            : 'bg-[#f6f3ec]/50 border-[#0b1f3a]/15 text-[#0b1f3a] hover:border-[#c9a227]'
                        }`}
                      >
                        <GraduationCap
                          className={`w-5 h-5 shrink-0 ${
                            role === 'teacher' ? 'text-[#c9a227]' : 'text-[#a88212]'
                          }`}
                        />
                        <div>
                          <div className="font-bold text-sm">أستاذ</div>
                          <div
                            className={`text-[11px] ${
                              role === 'teacher' ? 'text-white/75' : 'text-[#636369]'
                            }`}
                          >
                            أسئلة متخصصة بالمادة
                          </div>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Teacher Subject Dropdown */}
                  {role === 'teacher' && (
                    <div className="p-4 rounded-2xl bg-[#f6f3ec] border border-[#c9a227]/35">
                      <label
                        htmlFor="teacherSpec"
                        className="block text-xs sm:text-sm font-bold text-[#0b1f3a] mb-2"
                      >
                        اختر التخصص / المادة الدراسية للأستاذ
                      </label>
                      <select
                        id="teacherSpec"
                        value={specialization}
                        onChange={(e) =>
                          setSpecialization(e.target.value as TeacherSpecialization)
                        }
                        className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border border-[#0b1f3a]/20 bg-white text-[#0b1f3a] font-bold text-sm focus:outline-none focus:border-[#c9a227]"
                      >
                        {TEACHER_SPECIALIZATIONS.map((spec) => (
                          <option key={spec} value={spec}>
                            {spec}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </>
              ) : (
                <div>
                  <label
                    htmlFor="playerUniqueId"
                    className="block text-sm font-bold text-[#0b1f3a] mb-2"
                  >
                    المعرّف الفريد (ID)
                  </label>
                  <input
                    id="playerUniqueId"
                    type="text"
                    required
                    dir="ltr"
                    value={uniqueId}
                    onChange={(e) => setUniqueId(e.target.value.toUpperCase())}
                    placeholder="TLB-482917"
                    className="w-full min-h-[48px] px-4 py-3 rounded-2xl border border-[#0b1f3a]/20 bg-[#f6f3ec]/50 text-[#1d1d1f] font-mono-num text-left placeholder:text-[#636369]/60 focus:outline-none focus:border-[#c9a227] focus:ring-2 focus:ring-[#c9a227]/30"
                  />
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm font-medium"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[52px] rounded-2xl bg-[#c9a227] hover:bg-[#b8911f] text-white font-extrabold text-base shadow-md transition-all active:scale-[0.99] disabled:opacity-60 flex items-center justify-center gap-2"
              >
                <span>
                  {loading
                    ? 'جارٍ التحقق وتجهيز ملفك...'
                    : mode === 'register'
                      ? 'تسجيل والدخول إلى ميدان الذكاء'
                      : 'دخول واستعادة التقدّم'}
                </span>
                <ArrowLeft className="w-5 h-5" />
              </button>
            </form>
          </div>

          <div className="mt-6 pt-4 border-t border-[#0b1f3a]/10 flex items-center gap-2 text-xs text-[#636369]">
            <ShieldCheck className="w-4 h-4 text-[#a88212] shrink-0" />
            <span>
              يتم تحديد الدولة والمنطقة تلقائياً دون عرض عنوان IP، وتُحفظ نتائجك محلياً وفي سجل لوحة المتصدرين.
            </span>
          </div>
        </section>

        {/* Two Parts Cards */}
        <aside className="lg:col-span-5 flex flex-col gap-4 justify-between">
          <div className="bg-[#0b1f3a] text-white rounded-3xl p-6 flex-1 flex flex-col justify-between gap-5">
            <div>
              <p className="text-xs font-bold text-[#c9a227] mb-1.5">أقسام المسابقة</p>
              <h3 className="text-xl font-extrabold text-white mb-5">
                بنك يضم 1,100 سؤال عربي مصنّف
              </h3>

              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-white/10 border border-white/10 space-y-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#c9a227]/20 text-[#c9a227] flex items-center justify-center shrink-0">
                      <Brain className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm sm:text-base text-white">
                        الجزء الأول: من سيربح النقاط؟
                      </h4>
                      <p className="text-[11px] text-white/70">
                        مخصص حسب العمر (6+ سنوات) ودور الطالب أو تخصص الأستاذ
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-white/80 leading-relaxed">
                    10 أسئلة متدرجة الصعوبة (سهل · متوسط · صعب · خبير) مع سُلّم نقاط تصاعدي ووسيلتي مساعدة ومؤقت زمني.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white/10 text-[#c9a227] flex items-center justify-center shrink-0">
                      <Calculator className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm sm:text-base text-white">
                        الجزء الثاني: العقل الرياضي
                      </h4>
                      <p className="text-[11px] text-[#c9a227]">قيد التطوير للمرحلة القادمة</p>
                    </div>
                  </div>
                  <p className="text-xs text-white/75 leading-relaxed">
                    اختبارات متخصصة في الحساب الذهني والمتتاليات المنطقية والهندسة تُطلق في المرحلة الثانية.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 text-xs text-white/65">
              منصة طالب التعليمية — جميع الحقوق محفوظة
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
};
