import React, { useMemo, useRef, useState } from 'react';
import {
  Brain,
  CheckCircle2,
  Eye,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Wand2,
  Zap,
} from 'lucide-react';

type TrickId = 'princess' | 'binary-cubes' | 'denmark' | 'illusion-lab' | 'stroop';

const TRICKS_MENU: { id: TrickId; title: string; subtitle: string }[] = [
  { id: 'princess', title: 'اختفاء البطاقة السحرية', subtitle: 'خدعة قراءة التركيز' },
  { id: 'binary-cubes', title: 'عراف المكعبات (1–15)', subtitle: 'التنبؤ بالألوان والأرقام' },
  { id: 'denmark', title: 'التنبؤ المستحيل بالبلد', subtitle: 'التداعي النفسي السريع' },
  { id: 'illusion-lab', title: 'مختبر الوهم البصري', subtitle: 'خداع الظل والألوان' },
  { id: 'stroop', title: 'تحدي ستروب اللوني', subtitle: 'سرعة كبح الدماغ' },
];

const INITIAL_MAGIC_CARDS = [
  { id: 'c1', label: 'المكعب الذهبي', symbol: '◆', color: '#c9a227', bg: '#1e293b' },
  { id: 'c2', label: 'النجمة الياقوتية', symbol: '★', color: '#38bdf8', bg: '#0f172a' },
  { id: 'c3', label: 'المثلث القرمزي', symbol: '▲', color: '#f87171', bg: '#1e1b4b' },
  { id: 'c4', label: 'السداسي الزمردي', symbol: '⬢', color: '#34d399', bg: '#064e3b' },
  { id: 'c5', label: 'المعين البنفسجي', symbol: '❖', color: '#c084fc', bg: '#2e1065' },
  { id: 'c6', label: 'الدائرة المرجانية', symbol: '◉', color: '#fb923c', bg: '#431407' },
];

// Completely disjoint set of 5 visually similar geometric cards!
const SWAPPED_MAGIC_CARDS = [
  { id: 's1', label: 'البرج الفضي', symbol: '⬟', color: '#e2e8f0', bg: '#1e293b' },
  { id: 's2', label: 'الهلال الأزرق', symbol: '☾', color: '#60a5fa', bg: '#0c4a6e' },
  { id: 's3', label: 'المربع الوردي', symbol: '■', color: '#f472b6', bg: '#500724' },
  { id: 's4', label: 'المثلث المقلوب', symbol: '▼', color: '#4ade80', bg: '#052e16' },
  { id: 's5', label: 'الحلقة الكهرمانية', symbol: '◎', color: '#fbbf24', bg: '#451a03' },
];

const BINARY_PANELS = [
  {
    bit: 1,
    color: '#2563eb',
    title: 'لوحة المكعب الأزرق',
    nums: [1, 3, 5, 7, 9, 11, 13, 15],
  },
  {
    bit: 2,
    color: '#059669',
    title: 'لوحة المكعب الزمردي',
    nums: [2, 3, 6, 7, 10, 11, 14, 15],
  },
  {
    bit: 4,
    color: '#dc2626',
    title: 'لوحة المكعب القرمزي',
    nums: [4, 5, 6, 7, 12, 13, 14, 15],
  },
  {
    bit: 8,
    color: '#c9a227',
    title: 'لوحة المكعب الذهبي',
    nums: [8, 9, 10, 11, 12, 13, 14, 15],
  },
];

const STROOP_HUES = [
  { name: 'أحمر', hex: '#ef4444' },
  { name: 'أزرق', hex: '#3b82f6' },
  { name: 'أخضر', hex: '#10b981' },
  { name: 'ذهبي', hex: '#eab308' },
];

interface BrainMagicStageProps {
  onDiscoverSecret?: (secretKey: string) => void;
}

export const BrainMagicStage: React.FC<BrainMagicStageProps> = ({
  onDiscoverSecret,
}) => {
  const [activeTrick, setActiveTrick] = useState<TrickId>('princess');

  // Trick 1: Princess card vanish
  const [princessStep, setPrincessStep] = useState<'focus' | 'vanished'>('focus');
  const [princessRevealSecret, setPrincessRevealSecret] = useState(false);

  // Trick 2: Binary Cubes
  const [binPanelIdx, setBinPanelIdx] = useState(0);
  const [binSum, setBinSum] = useState(0);
  const [binDone, setBinDone] = useState(false);
  const [binSecretOpen, setBinSecretOpen] = useState(false);

  // Trick 3: Denmark cognitive priming
  const [denmarkStep, setDenmarkStep] = useState(0);
  const [denmarkSecretOpen, setDenmarkSecretOpen] = useState(false);

  // Trick 4: Illusion lab
  const [isolateChecker, setIsolateChecker] = useState(false);
  const [alignMuller, setAlignMuller] = useState(false);

  // Trick 5: Stroop test
  const [stroopRound, setStroopRound] = useState(0);
  const [stroopScore, setStroopScore] = useState(0);
  const [stroopTimes, setStroopTimes] = useState<number[]>([]);
  const [stroopRunning, setStroopRunning] = useState(false);
  const roundStartRef = useRef<number>(0);

  const stroopTrials = useMemo(() => {
    const pairs: { wordIdx: number; inkIdx: number }[] = [
      { wordIdx: 0, inkIdx: 1 },
      { wordIdx: 2, inkIdx: 3 },
      { wordIdx: 1, inkIdx: 0 },
      { wordIdx: 3, inkIdx: 2 },
      { wordIdx: 0, inkIdx: 2 },
      { wordIdx: 1, inkIdx: 3 },
      { wordIdx: 2, inkIdx: 0 },
      { wordIdx: 3, inkIdx: 1 },
    ];
    return pairs;
  }, []);

  const handleStartStroop = () => {
    setStroopRound(0);
    setStroopScore(0);
    setStroopTimes([]);
    setStroopRunning(true);
    roundStartRef.current = performance.now();
  };

  const handleStroopAnswer = (chosenHexIdx: number) => {
    if (!stroopRunning || stroopRound >= stroopTrials.length) return;
    const elapsed = Math.round(performance.now() - roundStartRef.current);
    const current = stroopTrials[stroopRound];
    if (chosenHexIdx === current.inkIdx) {
      setStroopScore((s) => s + 1);
    }
    setStroopTimes((prev) => [...prev, elapsed]);
    const next = stroopRound + 1;
    setStroopRound(next);
    if (next >= stroopTrials.length) {
      setStroopRunning(false);
      onDiscoverSecret?.('stroop-reflex');
    } else {
      roundStartRef.current = performance.now();
    }
  };

  const resetBinary = () => {
    setBinPanelIdx(0);
    setBinSum(0);
    setBinDone(false);
    setBinSecretOpen(false);
  };

  const handleBinaryChoice = (present: boolean) => {
    const bitVal = BINARY_PANELS[binPanelIdx].bit;
    const nextSum = present ? binSum + bitVal : binSum;
    setBinSum(nextSum);
    if (binPanelIdx + 1 >= BINARY_PANELS.length) {
      setBinDone(true);
    } else {
      setBinPanelIdx((i) => i + 1);
    }
  };

  const avgStroopMs =
    stroopTimes.length > 0
      ? Math.round(stroopTimes.reduce((a, b) => a + b, 0) / stroopTimes.length)
      : 0;

  return (
    <div className="space-y-5">
      {/* Interactive Trick Selector Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {TRICKS_MENU.map((trick) => {
          const active = activeTrick === trick.id;
          return (
            <button
              key={trick.id}
              type="button"
              onClick={() => setActiveTrick(trick.id)}
              className={`min-h-[62px] p-3 rounded-2xl border text-right transition-all flex flex-col justify-center gap-0.5 ${
                active
                  ? 'bg-[#0b1f3a] text-white border-[#c9a227] shadow-sm'
                  : 'bg-white text-[#0b1f3a] border-[#0b1f3a]/10 hover:border-[#c9a227]'
              }`}
            >
              <span className={`text-xs font-extrabold ${active ? 'text-[#c9a227]' : 'text-[#0b1f3a]'}`}>
                {trick.title}
              </span>
              <span className={`text-[11px] ${active ? 'text-white/75' : 'text-[#636369]'}`}>
                {trick.subtitle}
              </span>
            </button>
          );
        })}
      </div>

      {/* Stage Viewport Card */}
      <div className="rounded-3xl bg-[#0b1f3a] text-white border border-[#c9a227]/45 p-5 sm:p-8 shadow-md space-y-6">
        {activeTrick === 'princess' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <div className="text-xs font-bold text-[#c9a227] inline-flex items-center gap-1.5">
                  <Wand2 className="w-4 h-4" />
                  <span>تجربة «ألعاب العقل» · قراءة التركيز الصامت</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-white mt-1">
                  {princessStep === 'focus'
                    ? 'اختر بطاقة بعينيك فقط (دون لمسها)!'
                    : 'انظر جيداً... لقد سحبت بطاقتك من الشاشة!'}
                </h2>
              </div>
              {princessStep === 'vanished' && (
                <button
                  type="button"
                  onClick={() => {
                    setPrincessStep('focus');
                    setPrincessRevealSecret(false);
                  }}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 self-start"
                >
                  <RotateCcw className="w-4 h-4 text-[#c9a227]" />
                  <span>إعادة الخدعة</span>
                </button>
              )}
            </div>

            {princessStep === 'focus' ? (
              <>
                <p className="text-sm text-white/80 leading-relaxed">
                  ركّز نظرك لمدة 5 ثوانٍ على بطاقة هندسية واحدة فقط من البطاقات الست أدناه، واحفظ شكلها ولونها في ذهنك دون النقر عليها. عندما تثبت صورتها في عقلك، اضغط «اقرأ أفكاري الآن».
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {INITIAL_MAGIC_CARDS.map((card) => (
                    <div
                      key={card.id}
                      style={{ backgroundColor: card.bg, borderColor: card.color }}
                      className="rounded-2xl border-2 p-4 flex flex-col items-center justify-center gap-2 text-center min-h-[120px] shadow-sm transition-transform hover:-translate-y-0.5"
                    >
                      <span className="text-4xl leading-none" style={{ color: card.color }}>
                        {card.symbol}
                      </span>
                      <span className="text-xs font-bold text-white">{card.label}</span>
                    </div>
                  ))}
                </div>

                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => setPrincessStep('vanished')}
                    className="min-h-[48px] px-8 py-3 rounded-2xl bg-[#c9a227] hover:bg-[#b8911f] text-[#0b1f3a] font-extrabold text-sm inline-flex items-center gap-2 shadow-sm"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>اقرأ أفكاري الآن!</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-white/85 leading-relaxed">
                  ركّزت على بطاقة واحدة في عقلك، والآن أبقيت 5 بطاقات فقط... تفحّصها واحدة واحدة: بطاقتك السرية اختفت تماماً من القائمة!
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {SWAPPED_MAGIC_CARDS.map((card) => (
                    <div
                      key={card.id}
                      style={{ backgroundColor: card.bg, borderColor: card.color }}
                      className="rounded-2xl border-2 p-4 flex flex-col items-center justify-center gap-2 text-center min-h-[120px]"
                    >
                      <span className="text-4xl leading-none" style={{ color: card.color }}>
                        {card.symbol}
                      </span>
                      <span className="text-xs font-bold text-white">{card.label}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 flex flex-col items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const next = !princessRevealSecret;
                      setPrincessRevealSecret(next);
                      if (next) onDiscoverSecret?.('princess-blindness');
                    }}
                    className="min-h-[44px] px-6 py-2 rounded-2xl border border-[#c9a227] text-[#c9a227] hover:bg-[#c9a227]/15 text-xs sm:text-sm font-bold inline-flex items-center gap-2"
                  >
                    <Lightbulb className="w-4 h-4" />
                    <span>{princessRevealSecret ? 'إخفاء السر النفسي' : 'كيف قرأنا أفكارك؟ اكشف الخدعة!'}</span>
                  </button>

                  {princessRevealSecret && (
                    <div className="w-full rounded-2xl bg-white/10 border border-white/15 p-4 text-xs sm:text-sm text-white/90 leading-relaxed space-y-2">
                      <p>
                        <strong className="text-[#c9a227]">خدعة عمى التغيير (Change Blindness):</strong>{' '}
                        لم نستبدل بطاقتك وحدها، بل استبدلنا البطاقات الست جميعاً بـ 5 بطاقات مختلفة كلياً بألوان وأشكال شبيهة! لأننا طلبنا منك التركيز الشديد على بطاقة واحدة فقط، تعطّلت ذاكرتك عن حفظ الخمس الأخرى، فصُدِم دماغك باختفاء بطاقتك!
                      </p>
                      <p className="text-[#c9a227] font-semibold">
                        نصيحة التطبيق: عند استخدام خدع ورق اللعب أمام صديقك، أطلِب منه التركيز على ورقة واحدة طوال 4 ثوانٍ، فيُعمي انتباهه النفقي عن باقي الطاولة!
                      </p>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {activeTrick === 'binary-cubes' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <div className="text-xs font-bold text-[#c9a227]">
                  تحدي التخاطر الثنائي · 4 ألواح ملونة
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-white mt-1">
                  اختر سراً في ذهنك أي رقم من 1 إلى 15 دون النقر عليه!
                </h2>
              </div>
              <button
                type="button"
                onClick={resetBinary}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 self-start"
              >
                <RotateCcw className="w-4 h-4 text-[#c9a227]" />
                <span>البدء من جديد</span>
              </button>
            </div>

            {!binDone ? (
              <div className="space-y-5">
                <div className="flex items-center justify-between text-xs text-white/75">
                  <span>اللوحة {binPanelIdx + 1} من {BINARY_PANELS.length}</span>
                  <span>{BINARY_PANELS[binPanelIdx].title}</span>
                </div>

                <div
                  className="rounded-2xl p-5 border-2 grid grid-cols-4 gap-3"
                  style={{
                    borderColor: BINARY_PANELS[binPanelIdx].color,
                    backgroundColor: '#081729',
                  }}
                >
                  {BINARY_PANELS[binPanelIdx].nums.map((n) => (
                    <div
                      key={n}
                      className="rounded-xl py-4 text-center font-extrabold font-mono-num text-xl sm:text-2xl text-white border border-white/15"
                      style={{ backgroundColor: `${BINARY_PANELS[binPanelIdx].color}40` }}
                    >
                      {n}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleBinaryChoice(true)}
                    className="min-h-[50px] rounded-2xl bg-[#c9a227] hover:bg-[#b8911f] text-[#0b1f3a] font-extrabold text-sm"
                  >
                    نعم، رقمي السري موجود هنا
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBinaryChoice(false)}
                    className="min-h-[50px] rounded-2xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-extrabold text-sm"
                  >
                    لا، غير موجود في هذه اللوحة
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center space-y-5 py-4">
                <div className="text-xs text-[#c9a227] font-bold">
                  اكتملت قراءة الإشارات الذهنية
                </div>
                <div className="inline-flex flex-col items-center justify-center w-36 h-36 rounded-3xl bg-gradient-to-br from-[#c9a227] to-[#a88212] text-[#0b1f3a] shadow-lg">
                  <span className="text-xs font-bold">رقمك السري هو</span>
                  <span className="text-6xl font-extrabold font-mono-num">
                    {binSum === 0 ? 'لم تختر!' : binSum}
                  </span>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !binSecretOpen;
                      setBinSecretOpen(next);
                      if (next) onDiscoverSecret?.('binary-cubes');
                    }}
                    className="min-h-[44px] px-6 py-2 rounded-2xl border border-[#c9a227] text-[#c9a227] text-xs sm:text-sm font-bold inline-flex items-center gap-2"
                  >
                    <Lightbulb className="w-4 h-4" />
                    <span>{binSecretOpen ? 'إخفاء الخوارزمية' : 'اكشف خدعة المكعبات السرية'}</span>
                  </button>
                </div>

                {binSecretOpen && (
                  <div className="text-right rounded-2xl bg-white/10 border border-white/15 p-4 text-xs sm:text-sm text-white/90 leading-relaxed">
                    <strong className="text-[#c9a227]">سحر التمثيل الثنائي (1, 2, 4, 8):</strong>{' '}
                    أول رقم في الزاوية الأولى لكل لوحة هو (1، 2، 4، 8). كل ما فعله العقل الرياضي هو جمع الرقم الأول من كل لوحة قلتَ فيها «نعم»! مثلاً الرقم 13 يظهر في لوحات 8 و4 و1 (8 + 4 + 1 = 13).
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTrick === 'denmark' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <div className="text-xs font-bold text-[#c9a227]">
                  تجربة التنبؤ اللغوي · ألعاب العقل
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-white mt-1">
                  دعنا نقتحم تداعي أفكارك خطوة بخطوة!
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDenmarkStep(0);
                  setDenmarkSecretOpen(false);
                }}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-white/10 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4 text-[#c9a227]" />
                <span>إعادة</span>
              </button>
            </div>

            {denmarkStep < 4 ? (
              <div className="rounded-2xl bg-[#081729] border border-white/15 p-6 text-center space-y-5">
                <div className="text-xs text-[#c9a227] font-bold font-mono-num">
                  الخطوة {denmarkStep + 1} من 4
                </div>
                <p className="text-lg sm:text-2xl font-extrabold text-white leading-relaxed">
                  {denmarkStep === 0 && 'اختر سراً في ذهنك أي رقم صحيح من 1 إلى 9 (لا تنطقه).'}
                  {denmarkStep === 1 && 'اضرب رقمك السري في 9، ثم اجمع خانتَي الناتج معاً (مثلاً 36 ← 3 + 6 = 9).'}
                  {denmarkStep === 2 && 'الآن اطرح 5 من ناتج الجمع الأخير. خذ الرقم النهائي وحوّله إلى حرف عربي بترتيب: 1=أ، 2=ب، 3=ت، 4=د، 5=هـ.'}
                  {denmarkStep === 3 && 'بسرعة في 3 ثوانٍ: فكّر في اسم دولة تبدأ بذلك الحرف، ثم حيوان أو كائن بحري يبدأ بحرفها نفسه، وتخيل لونهما!'}
                </p>
                <button
                  type="button"
                  onClick={() => setDenmarkStep((s) => s + 1)}
                  className="min-h-[48px] px-8 py-3 rounded-2xl bg-[#c9a227] hover:bg-[#b8911f] text-[#0b1f3a] font-extrabold text-sm"
                >
                  {denmarkStep === 3 ? 'افتح المظروف المختوم!' : 'تم، الخطوة التالية'}
                </button>
              </div>
            ) : (
              <div className="rounded-2xl bg-white/10 border border-[#c9a227] p-6 text-center space-y-4">
                <div className="text-xs text-[#c9a227] font-bold">التنبؤ المختوم مسبقاً</div>
                <div className="text-2xl sm:text-3xl font-extrabold text-white">
                  الدنمارك · دلفين (أو دب) · رمادي!
                </div>
                <p className="text-xs sm:text-sm text-white/80 max-w-xl mx-auto">
                  إذا وقع اختيارك في الغالب على الدنمارك، فاعلم أن عقلك سلك المسار الجبري والإحصائي الأسرع!
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const next = !denmarkSecretOpen;
                    setDenmarkSecretOpen(next);
                    if (next) onDiscoverSecret?.('denmark-priming');
                  }}
                  className="min-h-[44px] px-6 py-2 rounded-2xl border border-[#c9a227] text-[#c9a227] text-xs font-bold inline-flex items-center gap-2"
                >
                  <Lightbulb className="w-4 h-4" />
                  <span>{denmarkSecretOpen ? 'إخفاء السر' : 'كيف تنفّذها مع أصدقائك؟'}</span>
                </button>
                {denmarkSecretOpen && (
                  <div className="text-right text-xs sm:text-sm text-white/90 bg-[#081729] rounded-xl p-4 leading-relaxed">
                    مجموع خانتي أي مضاعف للعدد 9 يساوي دائماً 9! وعند طرح 5 ينتج دائماً 4 (حرف د). في الاستجابة السريعة تحت ضغط 3 ثوانٍ، تقفز 85% من الأدمغة العربية نحو «الدنمارك» لأنها الدولة الأشهر بحرف الدال، ثم «دلفين» أو «دب»!
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTrick === 'illusion-lab' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Checker Shadow Proof */}
            <div className="rounded-2xl bg-[#081729] border border-white/15 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-extrabold text-white">
                  وهم رقعة الظل اللوني (Checker Shadow)
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    const next = !isolateChecker;
                    setIsolateChecker(next);
                    if (next) onDiscoverSecret?.('checker-shadow');
                  }}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#c9a227] text-[#0b1f3a] text-xs font-extrabold inline-flex items-center gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{isolateChecker ? 'إعادة الظلال' : 'عزل المربعين لإثبات التطابق'}</span>
                </button>
              </div>

              <svg viewBox="0 0 300 170" className="w-full h-44 rounded-xl bg-[#0b1f3a]">
                {!isolateChecker && (
                  <g>
                    {Array.from({ length: 4 }).map((_, r) =>
                      Array.from({ length: 5 }).map((__, c) => (
                        <rect
                          key={`${r}-${c}`}
                          x={35 + c * 46}
                          y={20 + r * 32}
                          width="46"
                          height="32"
                          fill={(r + c) % 2 === 0 ? '#e2e8f0' : '#475569'}
                        />
                      ))
                    )}
                    <ellipse cx="170" cy="85" rx="75" ry="48" fill="#0f172a" fillOpacity="0.45" />
                    <rect x="200" y="18" width="44" height="70" rx="18" fill="#10b981" fillOpacity="0.88" />
                  </g>
                )}
                {/* Both target squares share EXACT hex #788292 */}
                <rect x="81" y="52" width="46" height="32" fill="#788292" stroke="#c9a227" strokeWidth="2" />
                <rect x="173" y="84" width="46" height="32" fill="#788292" stroke="#c9a227" strokeWidth="2" />
                {isolateChecker && (
                  <rect x="127" y="52" width="46" height="64" fill="#788292" fillOpacity="0.85" />
                )}
                <text x="104" y="72" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="800">
                  A
                </text>
                <text x="196" y="104" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="800">
                  B
                </text>
              </svg>

              <p className="text-xs text-white/80 leading-relaxed">
                يبدو المربع <strong className="text-[#c9a227]">B</strong> أفتح من <strong className="text-[#c9a227]">A</strong> لأن دماغك يعوّض وجود الظل الأخضر. اضغط «عزل المربعين» لترى أنهما قطعة واحدة بنفس اللون <span dir="ltr" className="font-mono-num text-[#c9a227]">#788292</span> تماماً!
              </p>
            </div>

            {/* Muller-Lyer Line Illusion */}
            <div className="rounded-2xl bg-[#081729] border border-white/15 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-extrabold text-white">
                  خدعة الأسهم المتعاكسة (Müller-Lyer)
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    const next = !alignMuller;
                    setAlignMuller(next);
                    if (next) onDiscoverSecret?.('muller-lyer');
                  }}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#c9a227] text-[#0b1f3a] text-xs font-extrabold inline-flex items-center gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{alignMuller ? 'إخفاء المسطرة' : 'إثبات تساوي الطول'}</span>
                </button>
              </div>

              <svg viewBox="0 0 300 170" className="w-full h-44 rounded-xl bg-[#0b1f3a]">
                <line x1="75" y1="55" x2="225" y2="55" stroke="#38bdf8" strokeWidth="5" />
                <polyline points="95,38 75,55 95,72" fill="none" stroke="#c9a227" strokeWidth="3.5" />
                <polyline points="205,38 225,55 205,72" fill="none" stroke="#c9a227" strokeWidth="3.5" />

                <line x1="75" y1="115" x2="225" y2="115" stroke="#f43f5e" strokeWidth="5" />
                <polyline points="55,98 75,115 55,132" fill="none" stroke="#34d399" strokeWidth="3.5" />
                <polyline points="245,98 225,115 245,132" fill="none" stroke="#34d399" strokeWidth="3.5" />

                {alignMuller && (
                  <g>
                    <line x1="75" y1="22" x2="75" y2="148" stroke="#ffffff" strokeWidth="2" strokeDasharray="4 4" />
                    <line x1="225" y1="22" x2="225" y2="148" stroke="#ffffff" strokeWidth="2" strokeDasharray="4 4" />
                  </g>
                )}
              </svg>

              <p className="text-xs text-white/80 leading-relaxed">
                يبدو الخط الوردي السفلي أطول بصرياً لأن الزوائد المنفرجة توحي بزاوية غرفة غائرة بعيدة، رغم أن طوله يطابق الخط الأزرق بـ <span className="font-mono-num text-[#c9a227]">150px</span> تماماً!
              </p>
            </div>
          </div>
        )}

        {activeTrick === 'stroop' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <div className="text-xs font-bold text-[#c9a227] inline-flex items-center gap-1.5">
                  <Zap className="w-4 h-4" />
                  <span>تحدي ستروب العصبي (8 جولات)</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-white mt-1">
                  اضغط على «لون الحبر» وليس على الكلمة المكتوبة!
                </h2>
              </div>
              {!stroopRunning && (
                <button
                  type="button"
                  onClick={handleStartStroop}
                  className="min-h-[46px] px-6 py-2 rounded-2xl bg-[#c9a227] hover:bg-[#b8911f] text-[#0b1f3a] font-extrabold text-sm self-start"
                >
                  {stroopRound > 0 ? 'أعد الاختبار' : 'ابدأ الاختبار الآن'}
                </button>
              )}
            </div>

            {stroopRunning && stroopRound < stroopTrials.length ? (
              <div className="rounded-2xl bg-[#081729] border border-white/15 p-6 text-center space-y-6">
                <div className="text-xs text-white/70 font-mono-num">
                  المحاولة {stroopRound + 1} / {stroopTrials.length}
                </div>
                <div
                  className="text-5xl sm:text-6xl font-extrabold tracking-wide py-4"
                  style={{ color: STROOP_HUES[stroopTrials[stroopRound].inkIdx].hex }}
                >
                  {STROOP_HUES[stroopTrials[stroopRound].wordIdx].name}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-xl mx-auto">
                  {STROOP_HUES.map((h, idx) => (
                    <button
                      key={h.name}
                      type="button"
                      onClick={() => handleStroopAnswer(idx)}
                      className="min-h-[52px] rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-extrabold text-sm flex items-center justify-center gap-2"
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-white/50"
                        style={{ backgroundColor: h.hex }}
                      />
                      <span>{h.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : stroopRound >= stroopTrials.length ? (
              <div className="rounded-2xl bg-white/10 border border-[#c9a227] p-6 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-[#c9a227] mx-auto" />
                <div className="text-xl font-extrabold text-white">
                  النتيجة: <span className="font-mono-num text-[#c9a227]">{stroopScore} / {stroopTrials.length}</span> · متوسط الاستجابة:{' '}
                  <span className="font-mono-num text-[#c9a227]">{avgStroopMs} ms</span>
                </div>
                <p className="text-xs sm:text-sm text-white/85 max-w-xl mx-auto leading-relaxed">
                  لاحظت صراع القراءة الآلية مع إدراك اللون: هذا التمرين يدرّب قشرة الدماغ الجبهية على كبح الانطباع المتسرّع!
                </p>
              </div>
            ) : (
              <div className="rounded-2xl bg-[#081729] border border-white/15 p-6 text-center text-sm text-white/80 flex flex-col items-center gap-2">
                <Brain className="w-8 h-8 text-[#c9a227]" />
                <p>اضغط «ابدأ الاختبار الآن» لقياس سرعة استجابتك عند تعارض الكلمة مع لونها البصري.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
