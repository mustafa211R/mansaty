import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  HelpCircle,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import type { AppSection, PlayerProfile } from '../types/game';
import { enrichCognitiveProfile } from '../utils/cognitiveMetrics';
import { BrainMagicStage } from './BrainMagicStage';
import { MindMillionaireArena } from './MindMillionaireArena';
import { MindTipsView } from './MindTipsView';

interface MathMindViewProps {
  player: PlayerProfile;
  onPlayerUpdate: (updated: PlayerProfile) => Promise<void>;
  onNavigate: (section: AppSection) => void;
}

type ArenaCardId = 'mind-games' | 'tips' | 'theater';

interface CardGuideInfo {
  id: ArenaCardId;
  kicker: string;
  title: string;
  shortDesc: string;
  ctaLabel: string;
  purpose: string;
  howToPlay: string[];
  profileImpact: string;
}

const ARENA_CARDS: CardGuideInfo[] = [
  {
    id: 'mind-games',
    kicker: 'البطاقة الأولى · تحدي المراحل العشر',
    title: 'ألعاب العقل',
    shortDesc:
      'تحديات هندسية بمكعبات ملونة وألغاز فلسفية ومنطقية وخيالية بأسلوب «من سيربح المليون».',
    ctaLabel: 'ابدأ ألعاب العقل',
    purpose:
      'قياس وتدريب الذكاء التحليلي والبصري عبر تحديات غير تقليدية تدمج الهندسة ثلاثية الأبعاد والفلسفة والمنطق الجانبي بأسلوب تشويقي تصاعدي.',
    howToPlay: [
      'اختر «جولة المليون الذهنية» (10 مراحل متدرجة بمؤقت ووسيلتي مساعدة) أو «التحدي الحر» لتصفح أكثر من 10,800 لعبة.',
      'تأمل الشكل الهندسي أو المكعبات الملونة على المسرح، ويمكنك الضغط على «فحص الحقيقة» لكشف الزوايا المخفية.',
      'بعد كل إجابة سيظهر «السر الخفي وحقيقة الخدعة» مع نصيحة لتطبيقها أمام أصدقائك.',
    ],
    profileImpact:
      'يرفع مؤشر الذكاء التقديري (IQ)، يحدّد نمط تفكيرك السائد، ويسجل نتائجك في لوحة المتصدرين وجدول Google Sheet.',
  },
  {
    id: 'tips',
    kicker: 'البطاقة الثانية · موسوعة 21,600+ بطاقة',
    title: 'بنك النصائح والمقالات',
    shortDesc:
      'دليل تطبيقي منظم في علم النفس المعرفي وعلم الاجتماع والهندسة الاجتماعية وقراءة لغة الجسد.',
    ctaLabel: 'تصفح النصائح والمقالات',
    purpose:
      'تمكينك بأدوات حوارية ونفسية عملية («إذا أردت أن تقرأ أفكار صديقك، اسأله هذا...») مع درع وعي يحميك من التلاعب والاستدراج الاجتماعي.',
    howToPlay: [
      'اختر التخصص المطلوب من شريط التصنيف أو ابحث بكلمة أو رقم مقالة مثل #12500.',
      'اضغط «اقرأ المقالة والتطبيق الكامل» داخل أي بطاقة لعرض عبارة التطبيق والتفسير العلمي ودرع الحماية.',
      'احفظ نصائحك المفضلة في قائمة «المحفوظة» للرجوع إليها في أي وقت.',
    ],
    profileImpact:
      'كل مقالة تقرأ تفاصيلها تُوثّق في رصيد «المقالات المقروءة» بملفك الذكي ولوحة المتصدرين وترفع مؤشر وعيك.',
  },
  {
    id: 'theater',
    kicker: 'البطاقة الثالثة · تجارب «ألعاب العقل» الحية',
    title: 'مسرح الأفكار',
    shortDesc:
      'عروض سحرية تفاعلية لقراءة الأفكار، اختفاء البطاقات، والأوهام البصرية وتضارب الألوان.',
    ctaLabel: 'ادخل مسرح الأفكار',
    purpose:
      'جعل المشاهد يعيش خدع الإدراك بنفسه كما في برنامج Brain Games؛ حيث تكتشف كيف يملأ الدماغ الفراغات ويقع في عمى التغيير ووهم الظل.',
    howToPlay: [
      'اختر أحد العروض التفاعلية الخمسة في أعلى المسرح (مثل اختفاء البطاقة أو عرّاف المكعبات 1–15 أو تحدي ستروب).',
      'نفّذ التجربة بعينيك وذهنك قبل كشف السر لتختبر الدهشة الحقيقية أولاً.',
      'اضغط زر كشف السر أو إثبات التطابق البصري لتسجيل السر المكتشف في رصيدك.',
    ],
    profileImpact:
      'كل سر جديد تكتشفه يضيف نقطة إلى «الأسرار المكتشفة» ويعزز تصنيفك كعقلية استكشافية في لوحة المتصدرين.',
  },
];

const SECRETS_DISCOVERED_KEY = 'talib_theater_secrets_set';

export const MathMindView: React.FC<MathMindViewProps> = ({
  player,
  onPlayerUpdate,
  onNavigate,
}) => {
  const [activeCard, setActiveCard] = useState<ArenaCardId | null>(null);
  const [guideCard, setGuideCard] = useState<CardGuideInfo | null>(null);
  const [discoveredKeys, setDiscoveredKeys] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(SECRETS_DISCOVERED_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const handleDiscoverSecret = (secretKey: string) => {
    if (discoveredKeys.includes(secretKey)) return;
    const next = [...discoveredKeys, secretKey];
    setDiscoveredKeys(next);
    try {
      localStorage.setItem(SECRETS_DISCOVERED_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
    const updated = enrichCognitiveProfile({
      ...player,
      secretsDiscovered: Math.max(player.secretsDiscovered + 1, next.length),
      updatedAt: new Date().toISOString(),
    });
    void onPlayerUpdate(updated);
  };

  const renderCardIcon = (id: ArenaCardId) => {
    if (id === 'mind-games') return <Compass className="w-6 h-6" />;
    if (id === 'tips') return <BookOpen className="w-6 h-6" />;
    return <Wand2 className="w-6 h-6" />;
  };

  const currentCardInfo = activeCard
    ? ARENA_CARDS.find((c) => c.id === activeCard) || null
    : null;

  return (
    <div className="space-y-5">
      {/* Pop-up Card Guide Modal */}
      {guideCard && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`دليل ${guideCard.title}`}
          className="fixed inset-0 z-50 bg-[#0b1f3a]/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setGuideCard(null)}
        >
          <div
            className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border border-[#0b1f3a]/15 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
            dir="rtl"
          >
            <div className="bg-[#0b1f3a] text-white px-5 py-4 flex items-center justify-between gap-3 border-b-2 border-[#c9a227]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/10 text-[#c9a227] flex items-center justify-center shrink-0">
                  {renderCardIcon(guideCard.id)}
                </div>
                <div>
                  <div className="text-[11px] font-bold text-[#c9a227]">دليل وشرح البطاقة</div>
                  <h2 className="text-lg font-extrabold text-white">{guideCard.title}</h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGuideCard(null)}
                aria-label="إغلاق الدليل"
                className="min-w-[42px] min-h-[42px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4 bg-[#f6f3ec]/55 max-h-[75vh] overflow-y-auto">
              <div className="bg-white rounded-2xl border border-[#0b1f3a]/10 p-4 space-y-1">
                <div className="text-xs font-extrabold text-[#a88212]">الهدف والغاية</div>
                <p className="text-xs sm:text-sm text-[#1d1d1f] leading-relaxed">
                  {guideCard.purpose}
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-[#0b1f3a]/10 p-4 space-y-2">
                <div className="text-xs font-extrabold text-[#0b1f3a]">طريقة الاستخدام واللعب</div>
                <ol className="space-y-1.5 text-xs sm:text-sm text-[#636369] leading-relaxed">
                  {guideCard.howToPlay.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="font-mono-num font-extrabold text-[#a88212]">
                        {idx + 1}.
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="bg-[#0b1f3a] text-white rounded-2xl p-4 space-y-1">
                <div className="text-xs font-extrabold text-[#c9a227] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>الترابط مع ملفك الذكي ولوحة المتصدرين</span>
                </div>
                <p className="text-xs text-white/85 leading-relaxed">
                  {guideCard.profileImpact}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const target = guideCard.id;
                    setGuideCard(null);
                    setActiveCard(target);
                  }}
                  className="flex-1 min-h-[48px] rounded-2xl bg-[#c9a227] hover:bg-[#b8911f] text-[#0b1f3a] font-extrabold text-sm"
                >
                  {guideCard.ctaLabel}
                </button>
                <button
                  type="button"
                  onClick={() => setGuideCard(null)}
                  className="min-h-[48px] px-5 rounded-2xl border border-[#0b1f3a]/20 bg-white text-[#0b1f3a] font-bold text-sm"
                >
                  إغلاق
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 1: CLEAN 3-CARD HUB UPON ENTERING MENTAL ARENA */}
      {!activeCard && (
        <div className="space-y-6">
          <section className="rounded-3xl bg-[#0b1f3a] text-white p-6 sm:p-8 border border-[#c9a227]/40 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[#c9a227]">
                الساحة الذهنية · العقل الرياضي
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                اختر مسارك الذهني
              </h1>
              <p className="text-xs sm:text-sm text-white/80">
                ثلاث بوابات منظمة لبناء ملفك المعرفي الذكي؛ اضغط زر الدليل (?) على أي بطاقة لمعرفة طريقة اللعب والهدف.
              </p>
            </div>
            <div className="flex items-center gap-4 bg-white/10 border border-white/15 rounded-2xl px-4 py-3 text-xs shrink-0">
              <div>
                <div className="text-white/70">مؤشر الذكاء</div>
                <div className="text-lg font-extrabold text-[#c9a227] font-mono-num">
                  {player.estimatedIQ}
                </div>
              </div>
              <div className="h-8 w-px bg-white/15" />
              <div>
                <div className="text-white/70">النمط الذهني</div>
                <div className="text-xs font-extrabold text-white mt-0.5">
                  {player.thinkingStyle}
                </div>
              </div>
            </div>
          </section>

          {/* The Three Structured Cards */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
            {ARENA_CARDS.map((card) => (
              <article
                key={card.id}
                className="bg-white rounded-3xl border border-[#0b1f3a]/15 p-6 shadow-sm flex flex-col justify-between gap-6 transition-all hover:border-[#c9a227]"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-[#0b1f3a] text-[#c9a227] flex items-center justify-center shrink-0">
                      {renderCardIcon(card.id)}
                    </div>
                    <button
                      type="button"
                      onClick={() => setGuideCard(card)}
                      aria-label={`دليل ${card.title}`}
                      className="min-h-[40px] px-3 rounded-xl bg-[#f6f3ec] hover:bg-[#ece5d5] text-[#0b1f3a] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <HelpCircle className="w-4 h-4 text-[#a88212]" />
                      <span>دليل</span>
                    </button>
                  </div>

                  <div>
                    <div className="text-xs font-bold text-[#a88212] mb-1">
                      {card.kicker}
                    </div>
                    <h2 className="text-xl font-extrabold text-[#0b1f3a]">
                      {card.title}
                    </h2>
                  </div>

                  <p className="text-xs sm:text-sm text-[#636369] leading-relaxed">
                    {card.shortDesc}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveCard(card.id)}
                  className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#0b1f3a] hover:bg-[#132f55] text-white font-extrabold text-sm transition-colors"
                >
                  {card.ctaLabel}
                </button>
              </article>
            ))}
          </section>
        </div>
      )}

      {/* VIEW 2: FOCUSED SUB-VIEW WHEN A CARD IS SELECTED */}
      {activeCard && currentCardInfo && (
        <div className="space-y-4">
          {/* Clean Top Sub-Navigation Strip */}
          <div className="bg-white rounded-2xl border border-[#0b1f3a]/10 px-4 py-3 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveCard(null)}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#f6f3ec] hover:bg-[#ebe4d4] text-[#0b1f3a] text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5"
              >
                <ArrowRight className="w-4 h-4 text-[#a88212]" />
                <span>العودة إلى البطاقات الثلاث</span>
              </button>
              <span className="text-sm sm:text-base font-extrabold text-[#0b1f3a]">
                {currentCardInfo.title}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setGuideCard(currentCardInfo)}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[#0b1f3a]/15 text-[#0b1f3a] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <HelpCircle className="w-4 h-4 text-[#a88212]" />
              <span>دليل القسم</span>
            </button>
          </div>

          {activeCard === 'mind-games' && (
            <MindMillionaireArena
              player={player}
              onPlayerUpdate={onPlayerUpdate}
              onNavigate={onNavigate}
            />
          )}

          {activeCard === 'tips' && (
            <MindTipsView player={player} onPlayerUpdate={onPlayerUpdate} />
          )}

          {activeCard === 'theater' && (
            <BrainMagicStage onDiscoverSecret={handleDiscoverSecret} />
          )}
        </div>
      )}
    </div>
  );
};
