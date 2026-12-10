import {
  getAgeGroup,
  type AgeGroup,
  type PlayerProfile,
  type QuestionCategory,
  type QuestionDifficulty,
  type QuizQuestion,
  type TeacherSpecialization,
} from '../types/game';
import { EXTENDED_QUESTIONS } from './extendedQuestions';

interface RawBaseQuestion {
  id: number;
  category: QuestionCategory;
  difficulty: QuestionDifficulty;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
}

const BASE_RAW_QUESTIONS: RawBaseQuestion[] = [
  // ================= EASY (1 - 25) =================
  {
    id: 1,
    category: 'العلوم',
    difficulty: 'easy',
    question: 'ما هو الغاز الأكثر وفرة في الغلاف الجوي للأرض؟',
    options: ['الأكسجين', 'النيتروجين', 'ثاني أكسيد الكربون', 'الهيدروجين'],
    correctIndex: 1,
  },
  {
    id: 2,
    category: 'العلوم',
    difficulty: 'easy',
    question: 'ما هو الكوكب الأقرب إلى الشمس في المجموعة الشمسية؟',
    options: ['الزهرة', 'المريخ', 'عطارد', 'المشتري'],
    correctIndex: 2,
  },
  {
    id: 3,
    category: 'العلوم',
    difficulty: 'easy',
    question: 'كم عدد أرجل العنكبوت؟',
    options: ['ست أرجل', 'ثماني أرجل', 'عشر أرجل', 'أربع أرجل'],
    correctIndex: 1,
  },
  {
    id: 4,
    category: 'العلوم',
    difficulty: 'easy',
    question: 'ما العضو المسؤول عن ضخ الدم في جسم الإنسان؟',
    options: ['الرئتان', 'الكبد', 'القلب', 'المعدة'],
    correctIndex: 2,
  },
  {
    id: 5,
    category: 'العلوم',
    difficulty: 'easy',
    question: 'ما الرمز الكيميائي لعنصر الأكسجين؟',
    options: ['O', 'Ox', 'C', 'H'],
    correctIndex: 0,
  },
  {
    id: 6,
    category: 'المعلومات العامة',
    difficulty: 'easy',
    question: 'كم يوماً في السنة الكبيسة؟',
    options: ['364 يوماً', '365 يوماً', '366 يوماً', '360 يوماً'],
    correctIndex: 2,
  },
  {
    id: 7,
    category: 'المعلومات العامة',
    difficulty: 'easy',
    question: 'ما هي اللغة الرسمية في البرازيل؟',
    options: ['الإسبانية', 'البرتغالية', 'الفرنسية', 'الإيطالية'],
    correctIndex: 1,
  },
  {
    id: 8,
    category: 'المعلومات العامة',
    difficulty: 'easy',
    question: 'كم عدد ألوان قوس قزح الأساسية؟',
    options: ['خمسة ألوان', 'ستة ألوان', 'سبعة ألوان', 'ثمانية ألوان'],
    correctIndex: 2,
  },
  {
    id: 9,
    category: 'المعلومات العامة',
    difficulty: 'easy',
    question: 'ما الحيوان الذي يُلقب بسفينة الصحراء؟',
    options: ['الحصان', 'الجمل', 'الفيل', 'الزرافة'],
    correctIndex: 1,
  },
  {
    id: 10,
    category: 'التاريخ',
    difficulty: 'easy',
    question: 'من هو أول خليفة في الإسلام؟',
    options: ['عمر بن الخطاب', 'عثمان بن عفان', 'أبو بكر الصديق', 'علي بن أبي طالب'],
    correctIndex: 2,
  },
  {
    id: 11,
    category: 'التاريخ',
    difficulty: 'easy',
    question: 'في أي دولة تقع أهرامات الجيزة الشهيرة؟',
    options: ['العراق', 'مصر', 'الأردن', 'السودان'],
    correctIndex: 1,
  },
  {
    id: 12,
    category: 'التاريخ',
    difficulty: 'easy',
    question: 'من بنى مدينة بغداد في العصر العباسي؟',
    options: ['هارون الرشيد', 'أبو جعفر المنصور', 'المأمون', 'المعتصم بالله'],
    correctIndex: 1,
  },
  {
    id: 13,
    category: 'التاريخ',
    difficulty: 'easy',
    question: 'ما الحضارة القديمة التي عُرفت بالكتابة المسمارية؟',
    options: ['الحضارة السومرية', 'الحضارة الإغريقية', 'الحضارة الرومانية', 'حضارة المايا'],
    correctIndex: 0,
  },
  {
    id: 14,
    category: 'الجغرافيا',
    difficulty: 'easy',
    question: 'ما هو أكبر محيطات العالم مساحةً؟',
    options: ['المحيط الأطلسي', 'المحيط الهندي', 'المحيط الهادئ', 'المحيط المتجمد الشمالي'],
    correctIndex: 2,
  },
  {
    id: 15,
    category: 'الجغرافيا',
    difficulty: 'easy',
    question: 'ما هي عاصمة المملكة الأردنية الهاشمية؟',
    options: ['إربد', 'عمّان', 'الزرقاء', 'العقبة'],
    correctIndex: 1,
  },
  {
    id: 16,
    category: 'الجغرافيا',
    difficulty: 'easy',
    question: 'في أي قارة تقع دولة اليابان؟',
    options: ['أوروبا', 'آسيا', 'أفريقيا', 'أستراليا'],
    correctIndex: 1,
  },
  {
    id: 17,
    category: 'الجغرافيا',
    difficulty: 'easy',
    question: 'ما هي أكبر قارة في العالم من حيث المساحة؟',
    options: ['أفريقيا', 'أمريكا الشمالية', 'أوروبا', 'آسيا'],
    correctIndex: 3,
  },
  {
    id: 18,
    category: 'الرياضيات',
    difficulty: 'easy',
    question: 'كم يساوي ناتج ضرب 12 × 9؟',
    options: ['96', '104', '108', '112'],
    correctIndex: 2,
  },
  {
    id: 19,
    category: 'الرياضيات',
    difficulty: 'easy',
    question: 'ما مجموع قياسات زوايا المثلث الداخلية؟',
    options: ['90 درجة', '180 درجة', '270 درجة', '360 درجة'],
    correctIndex: 1,
  },
  {
    id: 20,
    category: 'الرياضيات',
    difficulty: 'easy',
    question: 'ما هو الجذر التربيعي للعدد 144؟',
    options: ['11', '12', '13', '14'],
    correctIndex: 1,
  },
  {
    id: 21,
    category: 'الرياضيات',
    difficulty: 'easy',
    question: 'كم ضلعاً للشكل السداسي؟',
    options: ['خمسة أضلاع', 'ستة أضلاع', 'سبعة أضلاع', 'ثمانية أضلاع'],
    correctIndex: 1,
  },
  {
    id: 22,
    category: 'الفنون',
    difficulty: 'easy',
    question: 'من هو الرسام الإيطالي الذي رسم لوحة الموناليزا؟',
    options: ['مايكل أنجلو', 'ليوناردو دا فينشي', 'رافاييل', 'بابلو بيكاسو'],
    correctIndex: 1,
  },
  {
    id: 23,
    category: 'الفنون',
    difficulty: 'easy',
    question: 'كم عدد الأوتار القياسية في آلة الكمان الكلاسيكية؟',
    options: ['أربعة أوتار', 'خمسة أوتار', 'ستة أوتار', 'ثمانية أوتار'],
    correctIndex: 0,
  },
  {
    id: 24,
    category: 'الفنون',
    difficulty: 'easy',
    question: 'ما اللون الناتج عن مزج اللونين الأزرق والأصفر في الرسم؟',
    options: ['البنفسجي', 'البرتقالي', 'الأخضر', 'البني'],
    correctIndex: 2,
  },
  {
    id: 25,
    category: 'الفنون',
    difficulty: 'easy',
    question: 'أيّ من التالي يُعد من الفنون البصرية التقليدية؟',
    options: ['النحت', 'الشعر', 'السباحة', 'الفلك'],
    correctIndex: 0,
  },

  // ================= MEDIUM (26 - 50) =================
  {
    id: 26,
    category: 'العلوم',
    difficulty: 'medium',
    question: 'ما هو الفيتامين الذي يُنتجه جسم الإنسان عند التعرض لأشعة الشمس؟',
    options: ['فيتامين A', 'فيتامين C', 'فيتامين D', 'فيتامين K'],
    correctIndex: 2,
  },
  {
    id: 27,
    category: 'العلوم',
    difficulty: 'medium',
    question: 'ما هي وحدة قياس شدة التيار الكهربائي؟',
    options: ['الفولت', 'الأمبير', 'الأوم', 'الواط'],
    correctIndex: 1,
  },
  {
    id: 28,
    category: 'العلوم',
    difficulty: 'medium',
    question: 'كم عدد عظام جسم الإنسان البالغ؟',
    options: ['196 عظمة', '206 عظمات', '216 عظمة', '226 عظمة'],
    correctIndex: 1,
  },
  {
    id: 29,
    category: 'العلوم',
    difficulty: 'medium',
    question: 'ما اسم العملية التي تصنع بها النباتات غذاءها باستخدام ضوء الشمس؟',
    options: ['التنفس الخلوي', 'النتح', 'البناء الضوئي', 'التخمر'],
    correctIndex: 2,
  },
  {
    id: 30,
    category: 'العلوم',
    difficulty: 'medium',
    question: 'أي معدن يكون في الحالة السائلة عند درجة حرارة الغرفة؟',
    options: ['الرصاص', 'الزئبق', 'الألمنيوم', 'النحاس'],
    correctIndex: 1,
  },
  {
    id: 31,
    category: 'المعلومات العامة',
    difficulty: 'medium',
    question: 'ما هي العملة الرسمية لدولة اليابان؟',
    options: ['اليوان', 'الين', 'الوون', 'البات'],
    correctIndex: 1,
  },
  {
    id: 32,
    category: 'المعلومات العامة',
    difficulty: 'medium',
    question: 'في أي سنة انطلقت أول نسخة من كأس العالم لكرة القدم؟',
    options: ['1924', '1930', '1938', '1950'],
    correctIndex: 1,
  },
  {
    id: 33,
    category: 'المعلومات العامة',
    difficulty: 'medium',
    question: 'كم عدد اللاعبين الأساسيين لفريق كرة السلة داخل الملعب؟',
    options: ['5 لاعبين', '6 لاعبين', '7 لاعبين', '9 لاعبين'],
    correctIndex: 0,
  },
  {
    id: 34,
    category: 'المعلومات العامة',
    difficulty: 'medium',
    question: 'ما هو أصلب معدن طبيعي معروف على مقياس موهس؟',
    options: ['الكوارتز', 'الياقوت', 'الألماس', 'التوباز'],
    correctIndex: 2,
  },
  {
    id: 35,
    category: 'التاريخ',
    difficulty: 'medium',
    question: 'في أي عام فتح القائد صلاح الدين الأيوبي مدينة القدس؟',
    options: ['1099م', '1187م', '1258م', '1453م'],
    correctIndex: 1,
  },
  {
    id: 36,
    category: 'التاريخ',
    difficulty: 'medium',
    question: 'من هو العالم العربي الذي أسس علم البصريات وكتب كتاب المناظر؟',
    options: ['ابن سينا', 'الحسن بن الهيثم', 'جابر بن حيان', 'البيروني'],
    correctIndex: 1,
  },
  {
    id: 37,
    category: 'التاريخ',
    difficulty: 'medium',
    question: 'ما الاسم الذي أطلقه المسلمون على شبه الجزيرة الإيبيرية؟',
    options: ['الأندلس', 'خراسان', 'بلاد الشام', 'المغرب الأوسط'],
    correctIndex: 0,
  },
  {
    id: 38,
    category: 'التاريخ',
    difficulty: 'medium',
    question: 'من هو الملك البابلي الذي اشتهر بوضع مسلة القوانين الشهيرة؟',
    options: ['نبوخذ نصر', 'حمورابي', 'آشور بانيبال', 'سرجون الأكدي'],
    correctIndex: 1,
  },
  {
    id: 39,
    category: 'الجغرافيا',
    difficulty: 'medium',
    question: 'ما هو أطول نهر في قارة أمريكا الجنوبية؟',
    options: ['نهر الأورينوكو', 'نهر بارانا', 'نهر الأمازون', 'نهر ساو فرانسيسكو'],
    correctIndex: 2,
  },
  {
    id: 40,
    category: 'الجغرافيا',
    difficulty: 'medium',
    question: 'ما المضيق الذي يفصل بين قارتي آسيا وأمريكا الشمالية؟',
    options: ['مضيق جبل طارق', 'مضيق بيرنغ', 'مضيق هرمز', 'مضيق ملقا'],
    correctIndex: 1,
  },
  {
    id: 41,
    category: 'الجغرافيا',
    difficulty: 'medium',
    question: 'ما هي أكبر دولة في قارة أفريقيا من حيث المساحة؟',
    options: ['مصر', 'السودان', 'الجزائر', 'ليبيا'],
    correctIndex: 2,
  },
  {
    id: 42,
    category: 'الجغرافيا',
    difficulty: 'medium',
    question: 'ما هي عاصمة دولة كندا؟',
    options: ['تورونتو', 'فانكوفر', 'مونتريال', 'أوتاوا'],
    correctIndex: 3,
  },
  {
    id: 43,
    category: 'الرياضيات',
    difficulty: 'medium',
    question: 'ما هو العدد الأولي الوحيد الزوجي؟',
    options: ['0', '2', '4', '6'],
    correctIndex: 1,
  },
  {
    id: 44,
    category: 'الرياضيات',
    difficulty: 'medium',
    question: 'إذا كان محيط مربع يساوي 36 سم، فكم تبلغ مساحته؟',
    options: ['36 سم²', '64 سم²', '81 سم²', '144 سم²'],
    correctIndex: 2,
  },
  {
    id: 45,
    category: 'الرياضيات',
    difficulty: 'medium',
    question: 'كم يساوي 15% من العدد 200؟',
    options: ['20', '25', '30', '35'],
    correctIndex: 2,
  },
  {
    id: 46,
    category: 'الرياضيات',
    difficulty: 'medium',
    question: 'ما قيمة x في المعادلة: 3x + 7 = 22؟',
    options: ['3', '4', '5', '6'],
    correctIndex: 2,
  },
  {
    id: 47,
    category: 'الفنون',
    difficulty: 'medium',
    question: 'من رسم لوحة "ليلة النجوم" الشهيرة عام 1889؟',
    options: ['كلود مونيه', 'فينسنت فان جوخ', 'سلفادور دالي', 'إدغار ديغا'],
    correctIndex: 1,
  },
  {
    id: 48,
    category: 'الفنون',
    difficulty: 'medium',
    question: 'كم عدد مفاتيح البيانو القياسي الحديث؟',
    options: ['76 مفتاحاً', '84 مفتاحاً', '88 مفتاحاً', '92 مفتاحاً'],
    correctIndex: 2,
  },
  {
    id: 49,
    category: 'الفنون',
    difficulty: 'medium',
    question: 'ما نوع الخط العربي الذي يُعرف بجمال استدارته ويُكتب به المصحف الشريف غالباً؟',
    options: ['الخط الكوفي', 'خط النسخ', 'خط الرقعة', 'الخط الديواني'],
    correctIndex: 1,
  },
  {
    id: 50,
    category: 'الفنون',
    difficulty: 'medium',
    question: 'من هو النحات العراقي البارز صاحب نصب الحرية في بغداد؟',
    options: ['فائق حسن', 'جواد سليم', 'محمد غني حكمت', 'شاكر حسن آل سعيد'],
    correctIndex: 1,
  },

  // ================= HARD (51 - 75) =================
  {
    id: 51,
    category: 'العلوم',
    difficulty: 'hard',
    question: 'ما هو العضو الذي يفرز هرمون الإنسولين في جسم الإنسان؟',
    options: ['الكبد', 'البنكرياس', 'الغدة الدرقية', 'الطحال'],
    correctIndex: 1,
  },
  {
    id: 52,
    category: 'العلوم',
    difficulty: 'hard',
    question: 'ما السرعة التقريبية للضوء في الفراغ؟',
    options: ['300,000 كم/ساعة', '300,000 كم/ثانية', '150,000 كم/ثانية', '30,000 كم/ثانية'],
    correctIndex: 1,
  },
  {
    id: 53,
    category: 'العلوم',
    difficulty: 'hard',
    question: 'ما الرمز الكيميائي لعنصر التنغستن في الجدول الدوري؟',
    options: ['Tg', 'Tn', 'W', 'Tu'],
    correctIndex: 2,
  },
  {
    id: 54,
    category: 'العلوم',
    difficulty: 'hard',
    question: 'ما اسم الجسيم دون الذري الذي يحمل شحنة سالبة؟',
    options: ['البروتون', 'النيوترون', 'الإلكترون', 'البوزيترون'],
    correctIndex: 2,
  },
  {
    id: 55,
    category: 'العلوم',
    difficulty: 'hard',
    question: 'أي كوكب يمتلك أكبر عدد من الأقمار المؤكدة في المجموعة الشمسية حالياً؟',
    options: ['المشتري', 'زحل', 'أورانوس', 'نبتون'],
    correctIndex: 1,
  },
  {
    id: 56,
    category: 'المعلومات العامة',
    difficulty: 'hard',
    question: 'ما هي أقدم جامعة ما تزال تمنح درجات علمية في العالم حسب اليونسكو؟',
    options: ['جامعة الأزهر', 'جامعة القرويين', 'جامعة بولونيا', 'جامعة أكسفورد'],
    correctIndex: 1,
  },
  {
    id: 57,
    category: 'المعلومات العامة',
    difficulty: 'hard',
    question: 'من هو الأديب العربي الوحيد الحائز على جائزة نوبل في الأدب؟',
    options: ['طه حسين', 'توفيق الحكيم', 'نجيب محفوظ', 'جبران خليل جبران'],
    correctIndex: 2,
  },
  {
    id: 58,
    category: 'المعلومات العامة',
    difficulty: 'hard',
    question: 'كم عدد دول العالم التي تقع بالكامل داخل دولة أخرى (دول حبيسة داخل دولة واحدة) غير الفاتيكان؟',
    options: ['دولتان (سان مارينو وليسوتو)', 'دولة واحدة (ليسوتو)', 'ثلاث دول', 'أربع دول'],
    correctIndex: 0,
  },
  {
    id: 59,
    category: 'المعلومات العامة',
    difficulty: 'hard',
    question: 'ما الجهاز الذي يُستخدم لقياس الضغط الجوي؟',
    options: ['الأنيمومتر', 'البارومتر', 'الهيغرومتر', 'السيسموغراف'],
    correctIndex: 1,
  },
  {
    id: 60,
    category: 'التاريخ',
    difficulty: 'hard',
    question: 'في أي عام سقطت مدينة القسطنطينية على يد السلطان محمد الفاتح؟',
    options: ['1389م', '1453م', '1492م', '1517م'],
    correctIndex: 1,
  },
  {
    id: 61,
    category: 'التاريخ',
    difficulty: 'hard',
    question: 'من هو المؤرخ ومؤسس علم الاجتماع الذي ألّف كتاب "المقدمة"؟',
    options: ['المسعودي', 'الطبري', 'ابن خلدون', 'ابن بطوطة'],
    correctIndex: 2,
  },
  {
    id: 62,
    category: 'التاريخ',
    difficulty: 'hard',
    question: 'أي معركة وقعت عام 658 هـ (1260م) وأوقفت التوسع المغولي نحو مصر والشام؟',
    options: ['حطين', 'عين جالوت', 'القادسية', 'ملاذكرد'],
    correctIndex: 1,
  },
  {
    id: 63,
    category: 'التاريخ',
    difficulty: 'hard',
    question: 'من هو مؤسس بيت الحكمة في بغداد في صورته المزدهرة الأولى؟',
    options: ['هارون الرشيد', 'عمر بن عبد العزيز', 'عبد الملك بن مروان', 'صلاح الدين الأيوبي'],
    correctIndex: 0,
  },
  {
    id: 64,
    category: 'الجغرافيا',
    difficulty: 'hard',
    question: 'ما هي أعمق نقطة معروفة في محيطات الأرض؟',
    options: ['خندق تونغا', 'خندق جاوة', 'تشالنجر ديب في خندق ماريانا', 'خندق بورتوريكو'],
    correctIndex: 2,
  },
  {
    id: 65,
    category: 'الجغرافيا',
    difficulty: 'hard',
    question: 'ما هي الدولة التي تمتلك أطول خط ساحلي في العالم؟',
    options: ['روسيا', 'إندونيسيا', 'أستراليا', 'كندا'],
    correctIndex: 3,
  },
  {
    id: 66,
    category: 'الجغرافيا',
    difficulty: 'hard',
    question: 'أي بحر في العالم يتميز بعدم وجود أي شواطئ برية تحده؟',
    options: ['بحر سارغاسو', 'بحر قزوين', 'بحر أرال', 'البحر الميت'],
    correctIndex: 0,
  },
  {
    id: 67,
    category: 'الجغرافيا',
    difficulty: 'hard',
    question: 'ما هي أعلى هضبة في العالم وتُعرف بسقف العالم؟',
    options: ['هضبة الأناضول', 'هضبة الدكن', 'هضبة التبت', 'هضبة نجد'],
    correctIndex: 2,
  },
  {
    id: 68,
    category: 'الرياضيات',
    difficulty: 'hard',
    question: 'ما قيمة مضروب العدد 5 (!5)؟',
    options: ['60', '100', '120', '150'],
    correctIndex: 2,
  },
  {
    id: 69,
    category: 'الرياضيات',
    difficulty: 'hard',
    question: 'في المثلث القائم الزاوية، إذا كان طولا ضلعي القائمة 6 و8، فكم طول الوتر؟',
    options: ['9', '10', '12', '14'],
    correctIndex: 1,
  },
  {
    id: 70,
    category: 'الرياضيات',
    difficulty: 'hard',
    question: 'ما هو الحد الثامن في متتالية فيبوناتشي التي تبدأ بـ (1، 1، 2، 3، 5، ...)؟',
    options: ['13', '18', '21', '34'],
    correctIndex: 2,
  },
  {
    id: 71,
    category: 'الرياضيات',
    difficulty: 'hard',
    question: 'ما مجموع الأعداد الصحيحة من 1 إلى 20؟',
    options: ['190', '200', '210', '220'],
    correctIndex: 2,
  },
  {
    id: 72,
    category: 'الفنون',
    difficulty: 'hard',
    question: 'من هو المؤلف الموسيقي الذي أبدع السيمفونية التاسعة رغم إصابته بالصمم؟',
    options: ['موتسارت', 'لودفيج فان بيتهوفن', 'يوهان سباستيان باخ', 'فريديريك شوبان'],
    correctIndex: 1,
  },
  {
    id: 73,
    category: 'الفنون',
    difficulty: 'hard',
    question: 'ما اسم المدرسة الفنية التي أسسها بابلو بيكاسو وجورج براك في مطلع القرن العشرين؟',
    options: ['السريالية', 'التكعيبية', 'الانطباعية', 'التعبيرية'],
    correctIndex: 1,
  },
  {
    id: 74,
    category: 'الفنون',
    difficulty: 'hard',
    question: 'في أي متحف في باريس تُعرض لوحة الموناليزا؟',
    options: ['متحف أورسيه', 'مركز بومبيدو', 'متحف اللوفر', 'متحف رودان'],
    correctIndex: 2,
  },
  {
    id: 75,
    category: 'الفنون',
    difficulty: 'hard',
    question: 'من وضع القواعد الهندسية والنسب الفاضلة للخط العربي في العصر العباسي؟',
    options: ['ياقوت المستعصمي', 'ابن مقلة', 'زرياب', 'الفارابي'],
    correctIndex: 1,
  },

  // ================= EXPERT (76 - 100) =================
  {
    id: 76,
    category: 'العلوم',
    difficulty: 'expert',
    question: 'ما اسم الجسيم الذي تنبأت به النسبية العامة وتم رصد موجاته التثاقلية لأول مرة عام 2015؟',
    options: ['بوزون هيغز', 'موجات الجاذبية (عبر مرصد LIGO)', 'الكوارك القمي', 'النيوترينو العقيم'],
    correctIndex: 1,
  },
  {
    id: 77,
    category: 'العلوم',
    difficulty: 'expert',
    question: 'في الكيمياء الحيوية، أي إنزيم مسؤول عن فك التفاف شريطي الحمض النووي DNA أثناء التضاعف؟',
    options: ['الهيليكاز (Helicase)', 'الليغاز (Ligase)', 'البوليميراز', 'الترانسفيراز'],
    correctIndex: 0,
  },
  {
    id: 78,
    category: 'العلوم',
    difficulty: 'expert',
    question: 'ما اسم المبدأ الفيزيائي الذي ينص على استحالة تحديد موقع وزخم الجسيم بدقة متناهية في آن واحد؟',
    options: ['مبدأ باولي للاستبعاد', 'مبدأ عدم اليقين لهايزنبرغ', 'تأثير دوبلر', 'قانون بلانك'],
    correctIndex: 1,
  },
  {
    id: 79,
    category: 'العلوم',
    difficulty: 'expert',
    question: 'ما هو العنصر الكيميائي الذي يمتلك أعلى درجة انصهار بين جميع الفلزات النقية؟',
    options: ['التيتانيوم', 'البلاتين', 'التنغستن', 'الأوزميوم'],
    correctIndex: 2,
  },
  {
    id: 80,
    category: 'العلوم',
    difficulty: 'expert',
    question: 'ما الاسم العلمي لطبقة الغلاف الجوي التي تحتوي على معظم غاز الأوزون؟',
    options: ['التروبوسفير', 'الستراتوسفير', 'الميزوسفير', 'الثرموسفير'],
    correctIndex: 1,
  },
  {
    id: 81,
    category: 'المعلومات العامة',
    difficulty: 'expert',
    question: 'من هو العالم المسلم الذي قاس محيط الأرض بدقة مذهلة في القرن الحادي عشر الميلادي باستخدام جبل في الهند؟',
    options: ['الخوارزمي', 'أبو الريحان البيروني', 'عمر الخيام', 'نصير الدين الطوسي'],
    correctIndex: 1,
  },
  {
    id: 82,
    category: 'المعلومات العامة',
    difficulty: 'expert',
    question: 'ما هي اللغات الست الرسمية المعتمدة في منظمة الأمم المتحدة؟',
    options: [
      'العربية، الإنجليزية، الفرنسية، الإسبانية، الروسية، الصينية',
      'العربية، الإنجليزية، الفرنسية، الألمانية، الروسية، الصينية',
      'الإسبانية، البرتغالية، الإنجليزية، الفرنسية، العربية، الهندية',
      'العربية، الإنجليزية، الإيطالية، الإسبانية، الروسية، اليابانية',
    ],
    correctIndex: 0,
  },
  {
    id: 83,
    category: 'المعلومات العامة',
    difficulty: 'expert',
    question: 'في علم المنطق، ما اسم المغالطة التي تهاجم شخص المتحدث بدلاً من تفنيد حجته؟',
    options: ['رجل القش', 'الشخصنة (Ad Hominem)', 'الاحتكام للجهل', 'المصادرة على المطلوب'],
    correctIndex: 1,
  },
  {
    id: 84,
    category: 'المعلومات العامة',
    difficulty: 'expert',
    question: 'أي عالمة فازت بجائزتي نوبل في مجالين علميين مختلفين (الفيزياء والكيمياء)؟',
    options: ['روزاليند فرانكلين', 'ماري كوري', 'أدا لوفليس', 'ليز مايتنر'],
    correctIndex: 1,
  },
  {
    id: 85,
    category: 'التاريخ',
    difficulty: 'expert',
    question: 'ما هي أقدم معاهدة سلام مدوّنة ومكتوبة معروفة في التاريخ البشري؟',
    options: [
      'صلح الحديبية',
      'معاهدة قادش بين رمسيس الثاني والحيثيين',
      'معاهدة وستفاليا',
      'وثيقة الماغنا كارتا',
    ],
    correctIndex: 1,
  },
  {
    id: 86,
    category: 'التاريخ',
    difficulty: 'expert',
    question: 'في أي سنة تم فك رموز حجر رشيد على يد العالم الفرنسي جان فرانسوا شامبليون؟',
    options: ['1799م', '1812م', '1822م', '1845م'],
    correctIndex: 2,
  },
  {
    id: 87,
    category: 'التاريخ',
    difficulty: 'expert',
    question: 'ما اسم المكتبة الملكية الآشورية الشهيرة التي تأسست في نينوى في القرن السابع قبل الميلاد؟',
    options: ['مكتبة الإسكندرية', 'مكتبة آشور بانيبال', 'مكتبة برغامون', 'مكتبة أوغاريت'],
    correctIndex: 1,
  },
  {
    id: 88,
    category: 'التاريخ',
    difficulty: 'expert',
    question: 'من هو العالم الأندلسي الذي يُعرف في الغرب بـ Averroes وكتب شروحاً موسوعة لأرسطو؟',
    options: ['ابن طفيل', 'ابن باجة', 'ابن رشد', 'ابن حزم'],
    correctIndex: 2,
  },
  {
    id: 89,
    category: 'الجغرافيا',
    difficulty: 'expert',
    question: 'ما هي الدولة الوحيدة في العالم التي تحدها 14 دولة، وإلى جانبها دولة أخرى تشاركها الرقم نفسه؟',
    options: ['الصين وروسيا', 'البرازيل والهند', 'ألمانيا وفرنسا', 'تركيا وإيران'],
    correctIndex: 0,
  },
  {
    id: 90,
    category: 'الجغرافيا',
    difficulty: 'expert',
    question: 'ما هي أكبر بحيرة في العالم من حيث المساحة والحجم (تُصنف علمياً كبحيرة مالحة مغلقة)؟',
    options: ['بحيرة سوبيريور', 'بحيرة فيكتوريا', 'بحر قزوين', 'بحيرة بايكال'],
    correctIndex: 2,
  },
  {
    id: 91,
    category: 'الجغرافيا',
    difficulty: 'expert',
    question: 'أي مدينة تُعد أعلى عاصمة وطنية إدارية في العالم ارتفاعاً عن سطح البحر؟',
    options: ['كيتو', 'لاباز', 'بوغوتا', 'أديس أبابا'],
    correctIndex: 1,
  },
  {
    id: 92,
    category: 'الجغرافيا',
    difficulty: 'expert',
    question: 'كم يبلغ عدد المناطق الزمنية الرسمية المطبّقة في أراضي البر الرئيسي لدولة الصين؟',
    options: ['منطقة زمنية واحدة', 'ثلاث مناطق زمنية', 'خمس مناطق زمنية', 'ست مناطق زمنية'],
    correctIndex: 0,
  },
  {
    id: 93,
    category: 'الرياضيات',
    difficulty: 'expert',
    question: 'ما قيمة لوغاريتم العدد 1000 للأساس 10؟',
    options: ['2', '3', '4', '10'],
    correctIndex: 1,
  },
  {
    id: 94,
    category: 'الرياضيات',
    difficulty: 'expert',
    question: 'ما قيمة النهاية الرياضية: lim (x → 0) لـ sin(x) / x بالتقدير الدائري؟',
    options: ['0', '1', 'π', 'غير معرّفة'],
    correctIndex: 1,
  },
  {
    id: 95,
    category: 'الرياضيات',
    difficulty: 'expert',
    question: 'كم عدد الأقطار في المضلع الثماني المنتظم؟',
    options: ['16 قطراً', '20 قطراً', '24 قطراً', '28 قطراً'],
    correctIndex: 1,
  },
  {
    id: 96,
    category: 'الرياضيات',
    difficulty: 'expert',
    question: 'في متطابقة أويلر الشهيرة e^(iπ) + 1 = 0، ما القيمة التقريبية للعدد النيبيري e؟',
    options: ['2.418', '2.718', '3.141', '1.618'],
    correctIndex: 1,
  },
  {
    id: 97,
    category: 'الفنون',
    difficulty: 'expert',
    question: 'من هو المعماري العراقي-البريطاني الذي صمم مركز حيدر علييف في باكو؟',
    options: ['رفعة الجادرجي', 'زها حديد', 'محمد مكية', 'قحطان عوني'],
    correctIndex: 1,
  },
  {
    id: 98,
    category: 'الفنون',
    difficulty: 'expert',
    question: 'في الموسيقى العربية، كم عدد الأرباع (الأصوات المرجعية الأساسية) في الأوكتاف الشرقي التقليدي ذي 24 ربعاً؟',
    options: ['12 نصف درجة', '24 ربع درجة', '8 مقامات', '16 درجة'],
    correctIndex: 1,
  },
  {
    id: 99,
    category: 'الفنون',
    difficulty: 'expert',
    question: 'ما اسم اللوحة الجدارية الشهيرة التي رسمها بابلو بيكاسو عام 1937 تعبيراً عن مأساة الحرب؟',
    options: ['آنسات أفينيون', 'غيرنيكا (Guernica)', 'الحلم', 'المرأة الباكية'],
    correctIndex: 1,
  },
  {
    id: 100,
    category: 'الفنون',
    difficulty: 'expert',
    question: 'أي قصر أندلسي في غرناطة يُعد ذروة العمارة الإسلامية في تناسق الزخارف الجصية والمقرنصات؟',
    options: ['قصر الجعفرية', 'قصر الحمراء', 'قصر المورق', 'مدينة الزهراء'],
    correctIndex: 1,
  },
];

function inferAgeGroups(diff: QuestionDifficulty): AgeGroup[] {
  if (diff === 'easy') return ['child', 'teen', 'adult'];
  if (diff === 'medium') return ['teen', 'adult'];
  if (diff === 'hard') return ['teen', 'adult'];
  return ['adult'];
}

function inferSpecializations(cat: QuestionCategory): TeacherSpecialization[] {
  switch (cat) {
    case 'العلوم':
      return ['العلوم', 'الفيزياء والكيمياء', 'الأحياء'];
    case 'الرياضيات':
      return ['الرياضيات'];
    case 'التاريخ':
      return ['التاريخ'];
    case 'الجغرافيا':
      return ['الجغرافيا'];
    case 'الفنون':
      return ['الفنون'];
    default:
      return ['المعلومات العامة', 'اللغة العربية'];
  }
}

const BASE_QUESTIONS: QuizQuestion[] = BASE_RAW_QUESTIONS.map((q) => ({
  ...q,
  ageGroups: inferAgeGroups(q.difficulty),
  roles: ['student', 'teacher'],
  specializations: inferSpecializations(q.category),
}));

export const QUESTION_POOL: QuizQuestion[] = [
  ...BASE_QUESTIONS,
  ...EXTENDED_QUESTIONS,
];

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getEligibleQuestionsForPlayer(player: PlayerProfile): QuizQuestion[] {
  const ageGroup = getAgeGroup(player.age);
  const spec = player.role === 'teacher' ? player.specialization : '';

  const matchesAge = QUESTION_POOL.filter((q) => q.ageGroups.includes(ageGroup));

  if (spec) {
    const specMatches = matchesAge.filter((q) => q.specializations.includes(spec));
    if (specMatches.length >= 20) {
      return specMatches;
    }
  }

  return matchesAge.length > 0 ? matchesAge : QUESTION_POOL;
}

export function getTrackStats(player: PlayerProfile): {
  totalEligible: number;
  completedInTrack: number;
  totalPoolSize: number;
} {
  const eligible = getEligibleQuestionsForPlayer(player);
  const answeredSet = new Set(player.answeredQuestionIds || []);
  const completedInTrack = eligible.filter((q) => answeredSet.has(q.id)).length;
  return {
    totalEligible: eligible.length,
    completedInTrack,
    totalPoolSize: QUESTION_POOL.length,
  };
}

/**
 * Selects 10 randomized questions spanning all 4 difficulty tiers
 * tailored to the user's age group and role/specialization, prioritizing
 * questions the user has not answered yet.
 * 2 Easy -> 3 Medium -> 3 Hard -> 2 Expert
 */
export function buildQuizRoundQuestions(player?: PlayerProfile | null): QuizQuestion[] {
  const ageGroup: AgeGroup = player ? getAgeGroup(player.age) : 'teen';
  const role = player?.role || 'student';
  const spec = role === 'teacher' && player?.specialization ? player.specialization : null;
  const seenIds = new Set<number>(player?.answeredQuestionIds || []);

  const pickForDifficulty = (diff: QuestionDifficulty, count: number): QuizQuestion[] => {
    const allForDiff = QUESTION_POOL.filter((q) => q.difficulty === diff);

    // Tier 1: Matches specialization (if teacher) + ageGroup + unseen
    const tier1 = spec
      ? allForDiff.filter(
          (q) =>
            q.specializations.includes(spec) &&
            q.ageGroups.includes(ageGroup) &&
            !seenIds.has(q.id)
        )
      : [];

    // Tier 2: Matches specialization (any age) + unseen (for teachers)
    const tier2 = spec
      ? allForDiff.filter((q) => q.specializations.includes(spec) && !seenIds.has(q.id))
      : [];

    // Tier 3: Matches ageGroup + unseen
    const tier3 = allForDiff.filter(
      (q) => q.ageGroups.includes(ageGroup) && !seenIds.has(q.id)
    );

    // Tier 4: Matches ageGroup (even if seen) or any unseen
    const tier4 = allForDiff.filter((q) => q.ageGroups.includes(ageGroup));
    const tier5 = allForDiff;

    const chosen: QuizQuestion[] = [];
    const chosenIds = new Set<number>();

    const addFrom = (pool: QuizQuestion[]) => {
      for (const item of shuffleArray(pool)) {
        if (chosen.length >= count) break;
        if (!chosenIds.has(item.id)) {
          chosenIds.add(item.id);
          chosen.push(item);
        }
      }
    };

    if (spec) {
      addFrom(tier1);
      addFrom(tier2);
    }
    addFrom(tier3);
    addFrom(tier4);
    addFrom(tier5);

    return chosen.slice(0, count);
  };

  return [
    ...pickForDifficulty('easy', 2),
    ...pickForDifficulty('medium', 3),
    ...pickForDifficulty('hard', 3),
    ...pickForDifficulty('expert', 2),
  ];
}
