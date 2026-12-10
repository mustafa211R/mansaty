import React from 'react';
import { Calculator, ArrowRight, Sigma, Compass, Cpu } from 'lucide-react';
import type { AppSection } from '../types/game';

interface MathMindViewProps {
  onNavigate: (section: AppSection) => void;
}

export const MathMindView: React.FC<MathMindViewProps> = ({ onNavigate }) => {
  return (
    <div className="space-y-4 sm:space-y-6">
      <section className="rounded-3xl bg-gradient-to-br from-[#0b1f3a] via-[#102b4f] to-[#0b1f3a] text-white p-5 sm:p-10 border border-[#c9a227]/40 shadow-md">
        <div className="max-w-3xl space-y-4">
          <div className="text-xs font-bold text-[#c9a227]">
            الجزء الثاني من ميدان الذكاء · المرحلة القادمة
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-white text-balance">
            قسم العقل الرياضي
          </h1>
          <div className="gold-line w-32" />
          <p className="text-white/85 text-sm sm:text-base leading-relaxed">
            يجري حالياً تطوير هذا القسم ليكون المرحلة الثانية من لعبة اختبار الذكاء على منصة طالب، بحيث يركز على التفكير الكمي، السرعة الحسابية، واستنتاج العلاقات الرياضية تحت ضغط الوقت.
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        <div className="bg-white rounded-3xl border border-[#0b1f3a]/10 p-5 sm:p-6 shadow-sm space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#f6f3ec] text-[#0b1f3a] flex items-center justify-center">
            <Calculator className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-extrabold text-[#0b1f3a]">الحساب الذهني السريع</h2>
          <p className="text-sm text-[#636369] leading-relaxed">
            جولات متسارعة لحل العمليات الحسابية المركبة والنسب المئوية دون آلة حاسبة مع نظام نقاط مضاعفة للسرعة.
          </p>
        </div>

        <div className="bg-white rounded-3xl border border-[#0b1f3a]/10 p-5 sm:p-6 shadow-sm space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#f6f3ec] text-[#0b1f3a] flex items-center justify-center">
            <Sigma className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-extrabold text-[#0b1f3a]">المتسلسلات والأنماط</h2>
          <p className="text-sm text-[#636369] leading-relaxed">
            تحديات لاكتشاف الحد المفقود في المتواليات العددية والمنطقية المتدرجة في الصعوبة.
          </p>
        </div>

        <div className="bg-white rounded-3xl border border-[#0b1f3a]/10 p-5 sm:p-6 shadow-sm space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#f6f3ec] text-[#0b1f3a] flex items-center justify-center">
            <Compass className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-extrabold text-[#0b1f3a]">الاستدلال الهندسي</h2>
          <p className="text-sm text-[#636369] leading-relaxed">
            مسائل بصرية في المساحات والزوايا والتماثل الهندسي مصممة لتنشيط التحليل الرياضي.
          </p>
        </div>
      </section>

      <section className="bg-white rounded-3xl border border-[#0b1f3a]/10 p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#c9a227]/15 text-[#a88212] flex items-center justify-center shrink-0">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-[#0b1f3a]">
              يمكنك الآن جمع النقاط من الجزء الأول استعداداً لإطلاق العقل الرياضي
            </div>
            <div className="text-xs text-[#636369]">
              يُحفظ رصيد نقاطك ومعرّفك الفريد تلقائياً عبر جميع مراحل المنصة.
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('quiz')}
          className="min-h-[48px] px-6 py-2.5 rounded-2xl bg-[#0b1f3a] hover:bg-[#132f55] text-white text-sm font-bold transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shadow-sm"
        >
          <ArrowRight className="w-4 h-4" />
          <span>الانتقال إلى تحدي المعرفة</span>
        </button>
      </section>
    </div>
  );
};
