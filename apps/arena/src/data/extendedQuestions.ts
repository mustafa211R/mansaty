import type {
  AgeGroup,
  QuestionCategory,
  QuestionDifficulty,
  QuizQuestion,
  TeacherSpecialization,
  UserRole,
} from '../types/game';

function buildSeededQuestion(
  id: number,
  category: QuestionCategory,
  difficulty: QuestionDifficulty,
  ageGroups: AgeGroup[],
  roles: UserRole[],
  specializations: TeacherSpecialization[],
  question: string,
  correctAnswer: string,
  wrongAnswers: [string, string, string]
): QuizQuestion {
  const all = [correctAnswer, ...wrongAnswers];
  // Deterministic Fisher-Yates shuffle based on question id
  let seed = id * 2654435761;
  const indexed = all.map((text, idx) => ({ text, isCorrect: idx === 0 }));
  for (let i = indexed.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
  }
  const correctIndex = indexed.findIndex((item) => item.isCorrect) as 0 | 1 | 2 | 3;
  return {
    id,
    category,
    difficulty,
    ageGroups,
    roles,
    specializations,
    question,
    options: [
      indexed[0].text,
      indexed[1].text,
      indexed[2].text,
      indexed[3].text,
    ],
    correctIndex,
  };
}

function uniqueNumericDistractors(correct: number, deltas: number[]): [string, string, string] {
  const picked: string[] = [];
  const seen = new Set<number>([correct]);
  for (const d of deltas) {
    const val = correct + d;
    if (!seen.has(val) && val >= 0) {
      seen.add(val);
      picked.push(String(val));
      if (picked.length === 3) break;
    }
  }
  let offset = 1;
  while (picked.length < 3) {
    const val = correct + offset;
    if (!seen.has(val)) {
      seen.add(val);
      picked.push(String(val));
    }
    offset++;
  }
  return [picked[0], picked[1], picked[2]];
}

// ============================================================================
// 1. MATHEMATICS BANK (260 QUESTIONS: IDs 101 .. 360)
// ============================================================================
function buildMathQuestions(startId: number): QuizQuestion[] {
  const list: QuizQuestion[] = [];
  let id = startId;

  // 65 Easy Child (6-11) arithmetic & basic math
  for (let i = 0; i < 65; i++) {
    const mode = i % 4;
    const s = Math.floor(i / 4);
    if (mode === 0) {
      const a = 12 + s * 3;
      const b = 8 + ((s * 5) % 37);
      const ans = a + b;
      list.push(
        buildSeededQuestion(
          id++,
          'الرياضيات',
          'easy',
          ['child', 'teen'],
          ['student', 'teacher'],
          ['الرياضيات', 'المعلومات العامة'],
          `ما ناتج جمع ${a} + ${b}؟`,
          String(ans),
          uniqueNumericDistractors(ans, [2, -2, 10, -10, 4])
        )
      );
    } else if (mode === 1) {
      const a = 35 + s * 4;
      const b = 7 + ((s * 3) % 23);
      const ans = a - b;
      list.push(
        buildSeededQuestion(
          id++,
          'الرياضيات',
          'easy',
          ['child', 'teen'],
          ['student', 'teacher'],
          ['الرياضيات', 'المعلومات العامة'],
          `ما ناتج طرح ${a} − ${b}؟`,
          String(ans),
          uniqueNumericDistractors(ans, [3, -3, 10, -5, 6])
        )
      );
    } else if (mode === 2) {
      const a = 3 + (s % 8);
      const b = 4 + Math.floor(s / 8) * 3 + (s % 3);
      const ans = a * b;
      list.push(
        buildSeededQuestion(
          id++,
          'الرياضيات',
          'easy',
          ['child', 'teen'],
          ['student', 'teacher'],
          ['الرياضيات'],
          `كم يساوي حاصل ضرب ${a} × ${b}؟`,
          String(ans),
          uniqueNumericDistractors(ans, [a, -a, b, 4, -2])
        )
      );
    } else {
      const divisor = 2 + (s % 8);
      const quotient = 4 + s;
      const dividend = divisor * quotient;
      list.push(
        buildSeededQuestion(
          id++,
          'الرياضيات',
          'easy',
          ['child', 'teen'],
          ['student', 'teacher'],
          ['الرياضيات'],
          `ما ناتج قسمة ${dividend} ÷ ${divisor}؟`,
          String(quotient),
          uniqueNumericDistractors(quotient, [1, -1, 2, -2, 3])
        )
      );
    }
  }

  // 65 Medium Teen (12-17) algebra, percentages, squares & geometry
  for (let i = 0; i < 65; i++) {
    const mode = i % 4;
    const s = Math.floor(i / 4);
    if (mode === 0) {
      const x = 3 + s;
      const a = 2 + (s % 5);
      const b = 4 + ((s * 3) % 15);
      const c = a * x + b;
      list.push(
        buildSeededQuestion(
          id++,
          'الرياضيات',
          'medium',
          ['teen', 'adult'],
          ['student', 'teacher'],
          ['الرياضيات'],
          `إذا كان ${a}س + ${b} = ${c}، فما قيمة س؟`,
          String(x),
          uniqueNumericDistractors(x, [1, -1, 2, -2, 3])
        )
      );
    } else if (mode === 1) {
      const percents = [10, 20, 25, 30, 40, 50, 75];
      const p = percents[s % percents.length];
      const base = 40 + s * 20;
      const ans = (p * base) / 100;
      list.push(
        buildSeededQuestion(
          id++,
          'الرياضيات',
          'medium',
          ['teen', 'adult'],
          ['student', 'teacher'],
          ['الرياضيات', 'المعلومات العامة'],
          `كم يساوي ${p}% من العدد ${base}؟`,
          String(ans),
          uniqueNumericDistractors(ans, [5, -5, 10, -10, 15])
        )
      );
    } else if (mode === 2) {
      const side = 5 + s;
      const ans = side * side;
      list.push(
        buildSeededQuestion(
          id++,
          'الرياضيات',
          'medium',
          ['teen', 'adult'],
          ['student', 'teacher'],
          ['الرياضيات'],
          `مربع طول ضلعه ${side} سم، كم تبلغ مساحته بوحدة سم²؟`,
          String(ans),
          uniqueNumericDistractors(ans, [side, -side, 4 * side - ans, 12, -8])
        )
      );
    } else {
      const n = 4 + s;
      const sq = n * n;
      list.push(
        buildSeededQuestion(
          id++,
          'الرياضيات',
          'medium',
          ['teen', 'adult'],
          ['student', 'teacher'],
          ['الرياضيات'],
          `ما الجذر التربيعي للعدد ${sq}؟`,
          String(n),
          uniqueNumericDistractors(n, [1, -1, 2, -2, 3])
        )
      );
    }
  }

  // 65 Hard Teen & Adult
  for (let i = 0; i < 65; i++) {
    const mode = i % 4;
    const s = Math.floor(i / 4);
    if (mode === 0) {
      // Arithmetic sequence nth term
      const a1 = 3 + s;
      const d = 2 + (s % 6);
      const n = 6 + (s % 5);
      const ans = a1 + (n - 1) * d;
      const t2 = a1 + d;
      const t3 = a1 + 2 * d;
      list.push(
        buildSeededQuestion(
          id++,
          'الرياضيات',
          'hard',
          ['teen', 'adult'],
          ['student', 'teacher'],
          ['الرياضيات'],
          `في المتتالية الحسابية (${a1}، ${t2}، ${t3}، ...)، ما قيمة الحد رقم ${n}؟`,
          String(ans),
          uniqueNumericDistractors(ans, [d, -d, 2 * d, 3, -3])
        )
      );
    } else if (mode === 1) {
      // Sum of 1..N
      const n = 10 + s;
      const ans = (n * (n + 1)) / 2;
      list.push(
        buildSeededQuestion(
          id++,
          'الرياضيات',
          'hard',
          ['teen', 'adult'],
          ['student', 'teacher'],
          ['الرياضيات'],
          `ما مجموع الأعداد الصحيحة المتتالية من 1 إلى ${n}؟`,
          String(ans),
          uniqueNumericDistractors(ans, [n, -n, 10, -10, 5])
        )
      );
    } else if (mode === 2) {
      // Triangle third angle
      const a1 = 22 + s * 3;
      const a2 = 30 + ((s * 5) % 45);
      const ans = 180 - (a1 + a2);
      list.push(
        buildSeededQuestion(
          id++,
          'الرياضيات',
          'hard',
          ['teen', 'adult'],
          ['student', 'teacher'],
          ['الرياضيات'],
          `في مثلث قياس زاويتين فيه ${a1}° و ${a2}°، ما قياس الزاوية الثالثة؟`,
          `${ans}°`,
          uniqueNumericDistractors(ans, [5, -5, 10, -10, 15]).map((val) => `${val}°`) as [
            string,
            string,
            string,
          ]
        )
      );
    } else {
      // Powers
      const pairs: [number, number][] = [
        [2, 4], [2, 5], [2, 6], [2, 7], [2, 8], [2, 9], [2, 10],
        [3, 3], [3, 4], [3, 5], [4, 3], [4, 4], [5, 3], [5, 4], [6, 3], [7, 3],
      ];
      const [base, exp] = pairs[s % pairs.length];
      const ans = Math.pow(base, exp);
      list.push(
        buildSeededQuestion(
          id++,
          'الرياضيات',
          'hard',
          ['teen', 'adult'],
          ['student', 'teacher'],
          ['الرياضيات', 'الحاسوب'],
          `ما قيمة ${base} مرفوعة للأس ${exp}؟`,
          String(ans),
          uniqueNumericDistractors(ans, [base, -base, 8, -8, 16])
        )
      );
    }
  }

  // 65 Expert Adult & Math Teachers
  for (let i = 0; i < 65; i++) {
    const mode = i % 4;
    const s = Math.floor(i / 4);
    if (mode === 0) {
      // Combinations C(n, k)
      const n = 5 + s;
      const k = s % 2 === 0 ? 2 : 3;
      const ans = k === 2 ? (n * (n - 1)) / 2 : (n * (n - 1) * (n - 2)) / 6;
      list.push(
        buildSeededQuestion(
          id++,
          'الرياضيات',
          'expert',
          ['adult'],
          ['student', 'teacher'],
          ['الرياضيات'],
          `ما عدد التوافيق الممكنة لاختيار ${k} عناصر من بين ${n} عناصر مختلفة C(${n}, ${k})؟`,
          String(ans),
          uniqueNumericDistractors(ans, [3, -3, 5, -5, 8])
        )
      );
    } else if (mode === 1) {
      // Derivative of f(x) = a*x^2 + b*x at x = c
      const a = 2 + (s % 5);
      const b = 1 + Math.floor(s / 5) * 2 + (s % 4);
      const c = 2 + s;
      const ans = 2 * a * c + b;
      list.push(
        buildSeededQuestion(
          id++,
          'الرياضيات',
          'expert',
          ['adult'],
          ['student', 'teacher'],
          ['الرياضيات'],
          `إذا كانت الدالة د(س) = ${a}س² + ${b}س، فما قيمة المشتقة د′(${c})؟`,
          String(ans),
          uniqueNumericDistractors(ans, [a, -a, 2, -2, b])
        )
      );
    } else if (mode === 2) {
      // Modulo arithmetic
      const m = 5 + (s % 7);
      const val = 53 + s * 11;
      const ans = val % m;
      list.push(
        buildSeededQuestion(
          id++,
          'الرياضيات',
          'expert',
          ['adult'],
          ['student', 'teacher'],
          ['الرياضيات', 'الحاسوب'],
          `ما باقي قسمة العدد ${val} على ${m}؟`,
          String(ans),
          uniqueNumericDistractors(ans, [1, 2, 3, 4]).slice(0, 3) as [string, string, string]
        )
      );
    } else {
      // Logarithm base b
      const logPairs: [number, number][] = [
        [2, 3], [2, 4], [2, 5], [2, 6], [2, 7], [2, 8],
        [3, 2], [3, 3], [3, 4], [3, 5],
        [4, 2], [4, 3], [4, 4],
        [5, 2], [5, 3], [6, 2],
      ];
      const [base, exp] = logPairs[s % logPairs.length];
      const val = Math.pow(base, exp);
      list.push(
        buildSeededQuestion(
          id++,
          'الرياضيات',
          'expert',
          ['adult'],
          ['student', 'teacher'],
          ['الرياضيات'],
          `ما قيمة لوغاريتم العدد ${val} للأساس ${base}؟`,
          String(exp),
          uniqueNumericDistractors(exp, [1, -1, 2, -2, 3])
        )
      );
    }
  }

  return list;
}

// ============================================================================
// 2. GEOGRAPHY BANK (200 QUESTIONS: IDs 361 .. 560)
// ============================================================================
interface CountryFact {
  country: string;
  capital: string;
  continent: 'آسيا' | 'أفريقيا' | 'أوروبا' | 'أمريكا الشمالية' | 'أمريكا الجنوبية' | 'أوقيانوسيا';
  diff: QuestionDifficulty;
  ages: AgeGroup[];
}

const COUNTRIES_DATA: CountryFact[] = [
  { country: 'العراق', capital: 'بغداد', continent: 'آسيا', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'مصر', capital: 'القاهرة', continent: 'أفريقيا', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'المملكة العربية السعودية', capital: 'الرياض', continent: 'آسيا', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'الإمارات العربية المتحدة', capital: 'أبوظبي', continent: 'آسيا', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'الكويت', capital: 'مدينة الكويت', continent: 'آسيا', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'قطر', capital: 'الدوحة', continent: 'آسيا', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'البحرين', capital: 'المنامة', continent: 'آسيا', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'عُمان', capital: 'مسقط', continent: 'آسيا', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'سوريا', capital: 'دمشق', continent: 'آسيا', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'لبنان', capital: 'بيروت', continent: 'آسيا', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'فلسطين', capital: 'القدس', continent: 'آسيا', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'اليمن', capital: 'صنعاء', continent: 'آسيا', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'المغرب', capital: 'الرباط', continent: 'أفريقيا', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'الجزائر', capital: 'الجزائر', continent: 'أفريقيا', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'تونس', capital: 'تونس', continent: 'أفريقيا', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'ليبيا', capital: 'طرابلس', continent: 'أفريقيا', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'السودان', capital: 'الخرطوم', continent: 'أفريقيا', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'فرنسا', capital: 'باريس', continent: 'أوروبا', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'المملكة المتحدة', capital: 'لندن', continent: 'أوروبا', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'إيطاليا', capital: 'روما', continent: 'أوروبا', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'إسبانيا', capital: 'مدريد', continent: 'أوروبا', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'ألمانيا', capital: 'برلين', continent: 'أوروبا', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'اليابان', capital: 'طوكيو', continent: 'آسيا', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'الصين', capital: 'بكين', continent: 'آسيا', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'تركيا', capital: 'أنقرة', continent: 'آسيا', diff: 'medium', ages: ['child', 'teen', 'adult'] },
  { country: 'الهند', capital: 'نيودلهي', continent: 'آسيا', diff: 'medium', ages: ['child', 'teen', 'adult'] },
  { country: 'روسيا', capital: 'موسكو', continent: 'أوروبا', diff: 'medium', ages: ['child', 'teen', 'adult'] },
  { country: 'الولايات المتحدة', capital: 'واشنطن', continent: 'أمريكا الشمالية', diff: 'medium', ages: ['child', 'teen', 'adult'] },
  { country: 'البرازيل', capital: 'برازيليا', continent: 'أمريكا الجنوبية', diff: 'medium', ages: ['teen', 'adult'] },
  { country: 'الأرجنتين', capital: 'بوينس آيرس', continent: 'أمريكا الجنوبية', diff: 'medium', ages: ['teen', 'adult'] },
  { country: 'أستراليا', capital: 'كانبرا', continent: 'أوقيانوسيا', diff: 'medium', ages: ['teen', 'adult'] },
  { country: 'كوريا الجنوبية', capital: 'سول', continent: 'آسيا', diff: 'medium', ages: ['teen', 'adult'] },
  { country: 'إندونيسيا', capital: 'جاكرتا', continent: 'آسيا', diff: 'medium', ages: ['teen', 'adult'] },
  { country: 'باكستان', capital: 'إسلام آباد', continent: 'آسيا', diff: 'medium', ages: ['teen', 'adult'] },
  { country: 'إيران', capital: 'طهران', continent: 'آسيا', diff: 'medium', ages: ['teen', 'adult'] },
  { country: 'اليونان', capital: 'أثينا', continent: 'أوروبا', diff: 'medium', ages: ['teen', 'adult'] },
  { country: 'البرتغال', capital: 'لشبونة', continent: 'أوروبا', diff: 'medium', ages: ['teen', 'adult'] },
  { country: 'هولندا', capital: 'أمستردام', continent: 'أوروبا', diff: 'medium', ages: ['teen', 'adult'] },
  { country: 'بلجيكا', capital: 'بروكسل', continent: 'أوروبا', diff: 'medium', ages: ['teen', 'adult'] },
  { country: 'السويد', capital: 'ستوكهولم', continent: 'أوروبا', diff: 'medium', ages: ['teen', 'adult'] },
  { country: 'النرويج', capital: 'أوسلو', continent: 'أوروبا', diff: 'medium', ages: ['teen', 'adult'] },
  { country: 'الدنمارك', capital: 'كوبنهاغن', continent: 'أوروبا', diff: 'medium', ages: ['teen', 'adult'] },
  { country: 'سويسرا', capital: 'برن', continent: 'أوروبا', diff: 'hard', ages: ['teen', 'adult'] },
  { country: 'النمسا', capital: 'فيينا', continent: 'أوروبا', diff: 'medium', ages: ['teen', 'adult'] },
  { country: 'بولندا', capital: 'وارسو', continent: 'أوروبا', diff: 'hard', ages: ['teen', 'adult'] },
  { country: 'المكسيك', capital: 'مكسيكو سيتي', continent: 'أمريكا الشمالية', diff: 'medium', ages: ['teen', 'adult'] },
  { country: 'تشيلي', capital: 'سانتياغو', continent: 'أمريكا الجنوبية', diff: 'hard', ages: ['teen', 'adult'] },
  { country: 'كولومبيا', capital: 'بوغوتا', continent: 'أمريكا الجنوبية', diff: 'hard', ages: ['teen', 'adult'] },
  { country: 'بيرو', capital: 'ليما', continent: 'أمريكا الجنوبية', diff: 'hard', ages: ['teen', 'adult'] },
  { country: 'نيجيريا', capital: 'أبوجا', continent: 'أفريقيا', diff: 'hard', ages: ['teen', 'adult'] },
  { country: 'جنوب أفريقيا', capital: 'بريتوريا', continent: 'أفريقيا', diff: 'hard', ages: ['teen', 'adult'] },
  { country: 'كينيا', capital: 'نيروبي', continent: 'أفريقيا', diff: 'hard', ages: ['teen', 'adult'] },
  { country: 'إثيوبيا', capital: 'أديس أبابا', continent: 'أفريقيا', diff: 'hard', ages: ['teen', 'adult'] },
  { country: 'السنغال', capital: 'داكار', continent: 'أفريقيا', diff: 'hard', ages: ['teen', 'adult'] },
  { country: 'ماليزيا', capital: 'كوالالمبور', continent: 'آسيا', diff: 'medium', ages: ['teen', 'adult'] },
  { country: 'تايلاند', capital: 'بانكوك', continent: 'آسيا', diff: 'medium', ages: ['teen', 'adult'] },
  { country: 'فيتنام', capital: 'هانوي', continent: 'آسيا', diff: 'hard', ages: ['teen', 'adult'] },
  { country: 'الفلبين', capital: 'مانيلا', continent: 'آسيا', diff: 'hard', ages: ['teen', 'adult'] },
  { country: 'نيوزيلندا', capital: 'ويلينغتون', continent: 'أوقيانوسيا', diff: 'hard', ages: ['adult'] },
  { country: 'أيسلندا', capital: 'ريكيافيك', continent: 'أوروبا', diff: 'expert', ages: ['adult'] },
  { country: 'فنلندا', capital: 'هلسنكي', continent: 'أوروبا', diff: 'hard', ages: ['adult'] },
  { country: 'أيرلندا', capital: 'دبلن', continent: 'أوروبا', diff: 'hard', ages: ['adult'] },
  { country: 'المجر', capital: 'بودابست', continent: 'أوروبا', diff: 'hard', ages: ['adult'] },
  { country: 'التشيك', capital: 'براغ', continent: 'أوروبا', diff: 'hard', ages: ['adult'] },
  { country: 'رومانيا', capital: 'بوخارست', continent: 'أوروبا', diff: 'expert', ages: ['adult'] },
  { country: 'كازاخستان', capital: 'أستانا', continent: 'آسيا', diff: 'expert', ages: ['adult'] },
  { country: 'أوزبكستان', capital: 'طشقند', continent: 'آسيا', diff: 'expert', ages: ['adult'] },
  { country: 'منغوليا', capital: 'أولان باتور', continent: 'آسيا', diff: 'expert', ages: ['adult'] },
  { country: 'سريلانكا', capital: 'سري جاياواردنابورا كوتي', continent: 'آسيا', diff: 'expert', ages: ['adult'] },
  { country: 'ميانمار', capital: 'نايبيداو', continent: 'آسيا', diff: 'expert', ages: ['adult'] },
  { country: 'بوتان', capital: 'تيمفو', continent: 'آسيا', diff: 'expert', ages: ['adult'] },
  { country: 'نيبال', capital: 'كاتماندو', continent: 'آسيا', diff: 'expert', ages: ['adult'] },
];

const PHYSICAL_GEOGRAPHY_FACTS: Array<{
  diff: QuestionDifficulty;
  ages: AgeGroup[];
  q: string;
  a: string;
  w: [string, string, string];
}> = [
  { diff: 'easy', ages: ['child', 'teen'], q: 'ما هو أطول نهر في قارة أفريقيا؟', a: 'نهر النيل', w: ['نهر الكونغو', 'نهر النيجر', 'نهر زمبيزي'] },
  { diff: 'easy', ages: ['child', 'teen'], q: 'في أي دولة يقع نهر دجلة والفرات معاً؟', a: 'العراق', w: ['مصر', 'ليبيا', 'اليمن'] },
  { diff: 'easy', ages: ['child', 'teen'], q: 'ما هي أكبر صحراء حارة في العالم؟', a: 'الصحراء الكبرى', w: ['صحراء جوبي', 'صحراء أتاكاما', 'صحراء كالهاري'] },
  { diff: 'easy', ages: ['child', 'teen'], q: 'ما هو أعلى جبل في العالم فوق مستوى سطح البحر؟', a: 'جبل إيفرست', w: ['جبل كليمنجارو', 'جبل مون بلان', 'جبل فوجي'] },
  { diff: 'easy', ages: ['child', 'teen'], q: 'كم عدد القارات المأهولة بالسكان في العالم؟', a: 'ست قارات', w: ['أربع قارات', 'خمس قارات', 'سبع قارات'] },
  { diff: 'easy', ages: ['child', 'teen'], q: 'ما البحر الذي يفصل بين المملكة العربية السعودية ومصر؟', a: 'البحر الأحمر', w: ['البحر الأسود', 'بحر العرب', 'بحر قزوين'] },
  { diff: 'easy', ages: ['child', 'teen'], q: 'ما هو أصغر محيط في العالم؟', a: 'المحيط المتجمد الشمالي', w: ['المحيط الهندي', 'المحيط الأطلسي', 'المحيط الهادئ'] },
  { diff: 'easy', ages: ['child', 'teen'], q: 'أين تقع القارة القطبية الجنوبية (أنتاركتيكا)؟', a: 'في أقصى جنوب الكرة الأرضية', w: ['في أقصى الشمال', 'في خط الاستواء', 'بين آسيا وأوروبا'] },
  { diff: 'medium', ages: ['teen', 'adult'], q: 'ما اسم المضيق الذي يربط بين البحر المتوسط والمحيط الأطلسي؟', a: 'مضيق جبل طارق', w: ['مضيق هرمز', 'مضيق باب المندب', 'مضيق البوسفور'] },
  { diff: 'medium', ages: ['teen', 'adult'], q: 'ما اسم المضيق الذي يربط الخليج العربي ببحر عُمان؟', a: 'مضيق هرمز', w: ['مضيق ملقا', 'مضيق جبل طارق', 'مضيق بيرنغ'] },
  { diff: 'medium', ages: ['teen', 'adult'], q: 'ما هي أكبر جزيرة في العالم غير القارات؟', a: 'غرينلاند', w: ['مدغشقر', 'بورنيو', 'سومطرة'] },
  { diff: 'medium', ages: ['teen', 'adult'], q: 'أي دولة أوروبية تشتهر بلقب أرض الألف بحيرة؟', a: 'فنلندا', w: ['سويسرا', 'إسبانيا', 'اليونان'] },
  { diff: 'medium', ages: ['teen', 'adult'], q: 'ما السلسلة الجبلية التي تفصل بين قارتي أوروبا وآسيا تقليدياً؟', a: 'جبال الأورال', w: ['جبال الألب', 'جبال الأنديز', 'جبال روكي'] },
  { diff: 'medium', ages: ['teen', 'adult'], q: 'أين تقع شلالات نياغارا الشهيرة؟', a: 'على الحدود بين كندا والولايات المتحدة', w: ['بين البرازيل والأرجنتين', 'في النرويج', 'في زامبيا'] },
  { diff: 'medium', ages: ['teen', 'adult'], q: 'ما أطول سلسلة جبلية قارية في العالم؟', a: 'جبال الأنديز', w: ['جبال الهيمالايا', 'جبال الألب', 'جبال أطلس'] },
  { diff: 'medium', ages: ['teen', 'adult'], q: 'ما اسم القناة المائية التي تربط البحر الأحمر بالبحر المتوسط؟', a: 'قناة السويس', w: ['قناة بنما', 'قناة كيل', 'قناة كورنث'] },
  { diff: 'medium', ages: ['teen', 'adult'], q: 'أي نهر يمر بمدينة لندن؟', a: 'نهر التايمز', w: ['نهر السين', 'نهر الدانوب', 'نهر الراين'] },
  { diff: 'medium', ages: ['teen', 'adult'], q: 'أي نهر يمر بمدينة باريس؟', a: 'نهر السين', w: ['نهر التايمز', 'نهر الفولغا', 'نهر التيبر'] },
  { diff: 'medium', ages: ['teen', 'adult'], q: 'ما هي أكبر دولة في قارة أمريكا الجنوبية؟', a: 'البرازيل', w: ['الأرجنتين', 'كولومبيا', 'فنزويلا'] },
  { diff: 'medium', ages: ['teen', 'adult'], q: 'ما هي أصغر دولة مستقلة في العالم من حيث المساحة؟', a: 'الفاتيكان', w: ['موناكو', 'سان مارينو', 'مالطا'] },
  { diff: 'hard', ages: ['teen', 'adult'], q: 'ما اسم البحيرة التي تُعد أعمق بحيرة للمياه العذبة في العالم؟', a: 'بحيرة بايكال', w: ['بحيرة تنجانيقا', 'بحيرة سوبيريور', 'بحيرة ميشيغان'] },
  { diff: 'hard', ages: ['teen', 'adult'], q: 'ما هو أطول نهر في قارة أوروبا؟', a: 'نهر الفولغا', w: ['نهر الدانوب', 'نهر الراين', 'نهر الإلبه'] },
  { diff: 'hard', ages: ['teen', 'adult'], q: 'أي دولة يعبرها نهر الدانوب ويمر بعشر دول أوروبية تقريباً بما فيها عواصم أربع منها؟', a: 'يمر من ألمانيا إلى البحر الأسود', w: ['يمر في إسبانيا والبرتغال', 'يصب في بحر البلطيق', 'ينبع من جبال الأنديز'] },
  { diff: 'hard', ages: ['teen', 'adult'], q: 'ما اسم الصحراء التي تقع شمال تشيلي وتُعد الأكثر جفافاً بين الصحاري غير القطبية؟', a: 'صحراء أتاكاما', w: ['صحراء موهافي', 'صحراء جوبي', 'صحراء الربع الخالي'] },
  { diff: 'hard', ages: ['teen', 'adult'], q: 'ما اسم المضيق الذي يفصل بين جزيرة بريطانيا العظمى وفرنسا؟', a: 'مضيق دوفر (القناة الإنجليزية)', w: ['مضيق الدردنيل', 'مضيق ملقا', 'مضيق ماجلان'] },
  { diff: 'hard', ages: ['teen', 'adult'], q: 'ما هو أعلى شلال في العالم من حيث الارتفاع المتواصل؟', a: 'شلالات آنجل في فنزويلا', w: ['شلالات فيكتوريا', 'شلالات إجوازو', 'شلالات يوسمايت'] },
  { diff: 'hard', ages: ['teen', 'adult'], q: 'أي دولة تضم أكبر عدد من البحيرات الطبيعية في العالم؟', a: 'كندا', w: ['روسيا', 'البرازيل', 'أستراليا'] },
  { diff: 'hard', ages: ['teen', 'adult'], q: 'ما اسم الخط الوهمي الذي يقسم الأرض إلى نصفي الكرة الشرقي والغربي؟', a: 'خط غرينتش', w: ['خط الاستواء', 'مدار السرطان', 'مدار الجدي'] },
  { diff: 'hard', ages: ['teen', 'adult'], q: 'ما اسم الخط العرضي الرئيسي الذي درجته صفر؟', a: 'خط الاستواء', w: ['مدار السرطان', 'الدائرة القطبية', 'خط غرينتش'] },
  { diff: 'hard', ages: ['teen', 'adult'], q: 'في أي قارة تقع سلسلة جبال أطلس؟', a: 'أفريقيا', w: ['أوروبا', 'آسيا', 'أمريكا الجنوبية'] },
  { diff: 'expert', ages: ['adult'], q: 'ما هي النقطة اليابسة الأكثر انخفاضاً على سطح الأرض؟', a: 'شواطئ البحر الميت', w: ['وادي الموت', 'منخفض القطارة', 'منخفض تورفان'] },
  { diff: 'expert', ages: ['adult'], q: 'ما اسم الدولة التي تقع في نصفي الكرة الأرضية الأربعة (الشمالي والجنوبي والشرقي والغربي) معاً؟', a: 'كيريباتي', w: ['إندونيسيا', 'فيجي', 'جزر المالديف'] },
  { diff: 'expert', ages: ['adult'], q: 'أي نهر يُعد أطول نهر في قارة آسيا؟', a: 'نهر اليانغتسي', w: ['نهر ميكونغ', 'نهر السند', 'النهر الأصفر'] },
  { diff: 'expert', ages: ['adult'], q: 'ما اسم البحيرة المالحة الواقعة بين كازاخستان وأوزبكستان والتي انحسرت مساحتها بشدة في القرن العشرين؟', a: 'بحر أرال', w: ['بحيرة بالكاش', 'بحيرة إيسيك كول', 'بحر قزوين'] },
  { diff: 'expert', ages: ['adult'], q: 'أي مضيق يقع بين شبه جزيرة الملايو وجزيرة سومطرة؟', a: 'مضيق ملقا', w: ['مضيق سوندا', 'مضيق تايوان', 'مضيق لوزون'] },
  { diff: 'expert', ages: ['adult'], q: 'ما هو أعمق خندق في المحيط الأطلسي؟', a: 'خندق بورتوريكو', w: ['خندق جاوة', 'خندق ساندويتش الجنوبي', 'خندق تونغا'] },
  { diff: 'expert', ages: ['adult'], q: 'ما اسم البركان النشط الواقع في جزيرة صقلية الإيطالية ويُعد من أنشط براكين أوروبا؟', a: 'جبل إتنا', w: ['جبل فيزوف', 'جبل سترومبولي', 'جبل كراكاتوا'] },
  { diff: 'expert', ages: ['adult'], q: 'ما هي القارة الوحيدة التي تمتلك أراضي في جميع خطوط الطول والعرض مقارنة ببقية القارات، وتمر عبرها كل خطوط الطول عند قطبها؟', a: 'أنتاركتيكا', w: ['آسيا', 'أفريقيا', 'أوروبا'] },
  { diff: 'expert', ages: ['adult'], q: 'أي بلد أفريقي يُعرف تاريخياً باسم أرض الحبشة ولم يخضع للاستعمار الأوروبي باستثناء احتلال قصير؟', a: 'إثيوبيا', w: ['ليبيريا', 'غانا', 'أوغندا'] },
  { diff: 'expert', ages: ['adult'], q: 'ما اسم الغطاء الجليدي أو التيار المحيطي الدافئ الذي يلطف مناخ غرب أوروبا شتاءً؟', a: 'تيار الخليج (Gulf Stream)', w: ['تيار همبولت', 'تيار بنغويلا', 'تيار أوياشيو'] },
  { diff: 'easy', ages: ['child', 'teen'], q: 'ما القارة التي تضم معظم الدول العربية الخليجية؟', a: 'آسيا', w: ['أفريقيا', 'أوروبا', 'أستراليا'] },
  { diff: 'easy', ages: ['child', 'teen'], q: 'في أي فصل تكون الشمس عمودية على مدار السرطان في نصف الكرة الشمالي؟', a: 'فصل الصيف', w: ['فصل الشتاء', 'فصل الخريف', 'فصل الربيع'] },
  { diff: 'medium', ages: ['teen', 'adult'], q: 'ما اسم الجبل الواقع في تنزانيا ويُعد أعلى قمة في قارة أفريقيا؟', a: 'جبل كليمنجارو', w: ['جبل كينيا', 'جبل توبقال', 'جبل أطلس'] },
  { diff: 'medium', ages: ['teen', 'adult'], q: 'ما أعلى قمة جبلية في الوطن العربي وتقع في المغرب؟', a: 'جبل توبقال', w: ['جبل الشيخ', 'جبل شمس', 'جبل النبي شعيب'] },
  { diff: 'medium', ages: ['teen', 'adult'], q: 'ما هو أكبر خليج في العالم من حيث المساحة؟', a: 'خليج البنغال', w: ['خليج المكسيك', 'الخليج العربي', 'خليج هدسون'] },
  { diff: 'hard', ages: ['teen', 'adult'], q: 'ما اسم المضيق التركي الذي يفصل بين الشطر الأوروبي والآسيوي لمدينة إسطنبول؟', a: 'مضيق البوسفور', w: ['مضيق جبل طارق', 'مضيق هرمز', 'مضيق تيران'] },
  { diff: 'hard', ages: ['teen', 'adult'], q: 'في أي دولة تقع بحيرة تيتيكاكا التي تُعد أعلى بحيرة صالحة للملاحة في العالم؟', a: 'على الحدود بين بيرو وبوليفيا', w: ['بين كندا وأمريكا', 'في سويسرا', 'في تنزانيا'] },
  { diff: 'hard', ages: ['teen', 'adult'], q: 'ما هي أكبر دولة غير ساحلية (حبيسة) في العالم من حيث المساحة؟', a: 'كازاخستان', w: ['منغوليا', 'تشاد', 'إثيوبيا'] },
  { diff: 'expert', ages: ['adult'], q: 'ما اسم الريح الموسمية الباردة الجافة التي تهب من الصحراء الكبرى نحو غرب أفريقيا شتاءً؟', a: 'رياح الهارماتان', w: ['رياح المسترال', 'رياح الفوهن', 'رياح الشينوك'] },
  { diff: 'expert', ages: ['adult'], q: 'أي مدينة في أمريكا الجنوبية تُعد المدينة الواقعة في أقصى جنوب العالم كمدينة كبرى في الأرجنتين؟', a: 'أوشوايا', w: ['بونتا أريناس', 'مندوزا', 'مار دل بلاتا'] },
  { diff: 'expert', ages: ['adult'], q: 'ما اسم الظاهرة المناخية الدورية التي ترتبط بارتفاع حرارة مياه المحيط الهادئ الاستوائية؟', a: 'ظاهرة النينيو', w: ['ظاهرة الكوريوليس', 'تأثير ألبيدو', 'ظاهرة الدوامة القطبية'] },
  { diff: 'expert', ages: ['adult'], q: 'ما اسم الهضبة الواقعة وسط شبه الجزيرة العربية وتقع فيها مدينة الرياض؟', a: 'هضبة نجد', w: ['هضبة حضرموت', 'هضبة الجولان', 'هضبة التبت'] },
  { diff: 'medium', ages: ['teen', 'adult'], q: 'أي قارة يمر بها خط الاستواء ومدار السرطان ومدار الجدي جميعاً؟', a: 'قارة أفريقيا', w: ['قارة أوروبا', 'قارة أستراليا', 'قارة أمريكا الشمالية'] },
  { diff: 'hard', ages: ['teen', 'adult'], q: 'ما اسم البحر شبه المغلق الذي يفصل بين إيطاليا وشبه جزيرة البلقان؟', a: 'البحر الأدرياتيكي', w: ['بحر إيجة', 'بحر البلطيق', 'البحر التيراني'] },
  { diff: 'easy', ages: ['child', 'teen'], q: 'ما الاتجاه الذي تشرق منه الشمس كل صباح؟', a: 'الشرق', w: ['الغرب', 'الشمال', 'الجنوب'] },
  { diff: 'easy', ages: ['child', 'teen'], q: 'ما أكبر دولة عربية من حيث عدد السكان؟', a: 'مصر', w: ['العراق', 'المغرب', 'السودان'] },
];

function buildGeographyQuestions(startId: number): QuizQuestion[] {
  const list: QuizQuestion[] = [];
  let id = startId;

  const allCapitals = COUNTRIES_DATA.map((c) => c.capital);
  const allContinents: CountryFact['continent'][] = [
    'آسيا',
    'أفريقيا',
    'أوروبا',
    'أمريكا الشمالية',
    'أمريكا الجنوبية',
    'أوقيانوسيا',
  ];

  // 72 Capital questions
  for (let i = 0; i < COUNTRIES_DATA.length; i++) {
    const item = COUNTRIES_DATA[i];
    const wrongs: string[] = [];
    for (let k = 1; wrongs.length < 3; k++) {
      const candidate = allCapitals[(i + k * 7) % allCapitals.length];
      if (candidate !== item.capital && !wrongs.includes(candidate)) {
        wrongs.push(candidate);
      }
    }
    list.push(
      buildSeededQuestion(
        id++,
        'الجغرافيا',
        item.diff,
        item.ages,
        ['student', 'teacher'],
        ['الجغرافيا', 'المعلومات العامة'],
        `ما هي عاصمة دولة ${item.country}؟`,
        item.capital,
        [wrongs[0], wrongs[1], wrongs[2]]
      )
    );
  }

  // 72 Continent questions
  for (let i = 0; i < COUNTRIES_DATA.length; i++) {
    const item = COUNTRIES_DATA[i];
    const contDiff: QuestionDifficulty =
      item.diff === 'expert' ? 'hard' : item.diff === 'hard' ? 'medium' : 'easy';
    const wrongs: string[] = [];
    for (let k = 1; wrongs.length < 3; k++) {
      const candidate = allContinents[(allContinents.indexOf(item.continent) + k) % allContinents.length];
      if (candidate !== item.continent && !wrongs.includes(candidate)) {
        wrongs.push(candidate);
      }
    }
    if (item.country === 'اليابان') {
      list.push(
        buildSeededQuestion(
          id++,
          'الجغرافيا',
          'medium',
          ['teen', 'adult'],
          ['student', 'teacher'],
          ['الجغرافيا', 'المعلومات العامة'],
          'ما هي أكبر جزيرة رئيسية في أرخبيل اليابان؟',
          'هونشو',
          ['هوكايدو', 'كيوشو', 'شيكوكو']
        )
      );
    } else {
      list.push(
        buildSeededQuestion(
          id++,
          'الجغرافيا',
          contDiff,
          item.ages,
          ['student', 'teacher'],
          ['الجغرافيا', 'المعلومات العامة'],
          `في أي قارة تقع دولة ${item.country}؟`,
          item.continent,
          [wrongs[0], wrongs[1], wrongs[2]]
        )
      );
    }
  }

  // 56 Physical Geography questions
  for (const fact of PHYSICAL_GEOGRAPHY_FACTS) {
    list.push(
      buildSeededQuestion(
        id++,
        'الجغرافيا',
        fact.diff,
        fact.ages,
        ['student', 'teacher'],
        ['الجغرافيا', 'المعلومات العامة'],
        fact.q,
        fact.a,
        fact.w
      )
    );
  }

  return list;
}

// ============================================================================
// 3. SCIENCE, PHYSICS, CHEMISTRY, BIOLOGY & CS BANK (240 QUESTIONS: IDs 561 .. 800)
// ============================================================================
interface ElementFact {
  name: string;
  symbol: string;
  atomic: number;
  diff: QuestionDifficulty;
  ages: AgeGroup[];
}

const CHEMICAL_ELEMENTS: ElementFact[] = [
  { name: 'الهيدروجين', symbol: 'H', atomic: 1, diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { name: 'الهيليوم', symbol: 'He', atomic: 2, diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { name: 'الليثيوم', symbol: 'Li', atomic: 3, diff: 'medium', ages: ['teen', 'adult'] },
  { name: 'البيريليوم', symbol: 'Be', atomic: 4, diff: 'hard', ages: ['teen', 'adult'] },
  { name: 'البورون', symbol: 'B', atomic: 5, diff: 'hard', ages: ['teen', 'adult'] },
  { name: 'الكربون', symbol: 'C', atomic: 6, diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { name: 'النيتروجين', symbol: 'N', atomic: 7, diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { name: 'الفلور', symbol: 'F', atomic: 9, diff: 'medium', ages: ['teen', 'adult'] },
  { name: 'النيون', symbol: 'Ne', atomic: 10, diff: 'medium', ages: ['teen', 'adult'] },
  { name: 'الصوديوم', symbol: 'Na', atomic: 11, diff: 'medium', ages: ['teen', 'adult'] },
  { name: 'المغنيسيوم', symbol: 'Mg', atomic: 12, diff: 'medium', ages: ['teen', 'adult'] },
  { name: 'الألمنيوم', symbol: 'Al', atomic: 13, diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { name: 'السيليكون', symbol: 'Si', atomic: 14, diff: 'medium', ages: ['teen', 'adult'] },
  { name: 'الفوسفور', symbol: 'P', atomic: 15, diff: 'medium', ages: ['teen', 'adult'] },
  { name: 'الكبريت', symbol: 'S', atomic: 16, diff: 'medium', ages: ['teen', 'adult'] },
  { name: 'الكلور', symbol: 'Cl', atomic: 17, diff: 'medium', ages: ['teen', 'adult'] },
  { name: 'الأرغون', symbol: 'Ar', atomic: 18, diff: 'hard', ages: ['teen', 'adult'] },
  { name: 'البوتاسيوم', symbol: 'K', atomic: 19, diff: 'medium', ages: ['teen', 'adult'] },
  { name: 'الكالسيوم', symbol: 'Ca', atomic: 20, diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { name: 'التيتانيوم', symbol: 'Ti', atomic: 22, diff: 'hard', ages: ['teen', 'adult'] },
  { name: 'الكروم', symbol: 'Cr', atomic: 24, diff: 'hard', ages: ['adult'] },
  { name: 'المنغنيز', symbol: 'Mn', atomic: 25, diff: 'hard', ages: ['adult'] },
  { name: 'الحديد', symbol: 'Fe', atomic: 26, diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { name: 'الكوبالت', symbol: 'Co', atomic: 27, diff: 'hard', ages: ['adult'] },
  { name: 'النيكل', symbol: 'Ni', atomic: 28, diff: 'hard', ages: ['adult'] },
  { name: 'النحاس', symbol: 'Cu', atomic: 29, diff: 'medium', ages: ['teen', 'adult'] },
  { name: 'الزنك (الخارصين)', symbol: 'Zn', atomic: 30, diff: 'medium', ages: ['teen', 'adult'] },
  { name: 'البروم', symbol: 'Br', atomic: 35, diff: 'hard', ages: ['adult'] },
  { name: 'الكريبتون', symbol: 'Kr', atomic: 36, diff: 'expert', ages: ['adult'] },
  { name: 'الفضة', symbol: 'Ag', atomic: 47, diff: 'medium', ages: ['teen', 'adult'] },
  { name: 'القصدير', symbol: 'Sn', atomic: 50, diff: 'expert', ages: ['adult'] },
  { name: 'اليود', symbol: 'I', atomic: 53, diff: 'hard', ages: ['teen', 'adult'] },
  { name: 'الزينون', symbol: 'Xe', atomic: 54, diff: 'expert', ages: ['adult'] },
  { name: 'الباريوم', symbol: 'Ba', atomic: 56, diff: 'expert', ages: ['adult'] },
  { name: 'البلاتين', symbol: 'Pt', atomic: 78, diff: 'hard', ages: ['adult'] },
  { name: 'الذهب', symbol: 'Au', atomic: 79, diff: 'medium', ages: ['child', 'teen', 'adult'] },
  { name: 'الزئبق', symbol: 'Hg', atomic: 80, diff: 'hard', ages: ['teen', 'adult'] },
  { name: 'الرصاص', symbol: 'Pb', atomic: 82, diff: 'hard', ages: ['teen', 'adult'] },
  { name: 'الراديوم', symbol: 'Ra', atomic: 88, diff: 'expert', ages: ['adult'] },
  { name: 'اليورانيوم', symbol: 'U', atomic: 92, diff: 'hard', ages: ['teen', 'adult'] },
];

const CURATED_SCIENCE_FACTS: Array<{
  diff: QuestionDifficulty;
  ages: AgeGroup[];
  specs: TeacherSpecialization[];
  q: string;
  a: string;
  w: [string, string, string];
}> = [
  // Astronomy & Earth Science (40)
  { diff: 'easy', ages: ['child', 'teen'], specs: ['العلوم'], q: 'كم عدد كواكب المجموعة الشمسية المعترف بها حالياً؟', a: 'ثمانية كواكب', w: ['سبعة كواكب', 'تسعة كواكب', 'عشرة كواكب'] },
  { diff: 'easy', ages: ['child', 'teen'], specs: ['العلوم'], q: 'ما هو أكبر كواكب المجموعة الشمسية حجماً؟', a: 'المشتري', w: ['زحل', 'أورانوس', 'الأرض'] },
  { diff: 'easy', ages: ['child', 'teen'], specs: ['العلوم'], q: 'أي كوكب يُعرف بالكوكب الأحمر بسبب أكسيد الحديد على سطحه؟', a: 'المريخ', w: ['الزهرة', 'عطارد', 'نبتون'] },
  { diff: 'easy', ages: ['child', 'teen'], specs: ['العلوم'], q: 'ما اسم الكوكب الذي يتميز بحلقات جليدية وصخرية واضحة تحيط به؟', a: 'زحل', w: ['المريخ', 'عطارد', 'الأرض'] },
  { diff: 'easy', ages: ['child', 'teen'], specs: ['العلوم'], q: 'كم يستغرق دوران الأرض دورة كاملة حول محورها تقريباً؟', a: '24 ساعة', w: ['12 ساعة', '48 ساعة', '365 يوماً'] },
  { diff: 'easy', ages: ['child', 'teen'], specs: ['العلوم'], q: 'ما هو النجم الذي يمد الأرض بالضوء والحرارة؟', a: 'الشمس', w: ['القمر', 'الشعرى اليمانية', 'نجم القطب'] },
  { diff: 'easy', ages: ['child', 'teen'], specs: ['العلوم'], q: 'ماذا نسمي المسار الذي تدور فيه الكواكب حول الشمس؟', a: 'المدار', w: ['المجرة', 'السديم', 'النيزك'] },
  { diff: 'easy', ages: ['child', 'teen'], specs: ['العلوم'], q: 'كم قمر طبيعي يدور حول كوكب الأرض؟', a: 'قمر واحد', w: ['قمران', 'ثلاثة أقمار', 'لا يوجد أقمار'] },
  { diff: 'medium', ages: ['teen', 'adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'ما هو الكوكب الأعلى حرارة في المجموعة الشمسية رغم أنه ليس الأقرب للشمس؟', a: 'الزهرة', w: ['عطارد', 'المريخ', 'المشتري'] },
  { diff: 'medium', ages: ['teen', 'adult'], specs: ['العلوم'], q: 'ما اسم المجرة التي تقع فيها المجموعة الشمسية؟', a: 'درب التبانة', w: ['المرأة المسلسلة', 'سحابة ماجلان', 'مجرة السومبريرو'] },
  { diff: 'medium', ages: ['teen', 'adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'كم دقيقة تقريباً يستغرق ضوء الشمس للوصول إلى الأرض؟', a: 'حوالي 8 دقائق', w: ['حوالي دقيقة واحدة', 'حوالي ساعة واحدة', 'ثانيتان'] },
  { diff: 'medium', ages: ['teen', 'adult'], specs: ['العلوم'], q: 'ماذا تقيس السنة الضوئية في علم الفلك؟', a: 'المسافة', w: ['الزمن', 'شدة الإضاءة', 'الكتلة'] },
  { diff: 'medium', ages: ['teen', 'adult'], specs: ['العلوم'], q: 'ما اسم القمرين التابعين لكوكب المريخ؟', a: 'فوبوس وديموس', w: ['تيتان وإنسيلادوس', 'أوروبا وغانيميد', 'تريتون وشارون'] },
  { diff: 'medium', ages: ['teen', 'adult'], specs: ['العلوم'], q: 'ما اسم الظاهرة التي يحجب فيها القمر ضوء الشمس عن الأرض؟', a: 'كسوف الشمس', w: ['خسوف القمر', 'الشفق القطبي', 'المد والجزر'] },
  { diff: 'medium', ages: ['teen', 'adult'], specs: ['العلوم'], q: 'ما اسم الطبقة الخارجية الصلبة من الكرة الأرضية؟', a: 'القشرة الأرضية', w: ['الوشاح', 'اللب الخارجي', 'اللب الداخلي'] },
  { diff: 'hard', ages: ['teen', 'adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'أي كوكب يدور حول الشمس مائلاً على جانبه بميل محوري يقارب 98 درجة؟', a: 'أورانوس', w: ['نبتون', 'زحل', 'الزهرة'] },
  { diff: 'hard', ages: ['teen', 'adult'], specs: ['العلوم'], q: 'ما اسم أكبر قمر في المجموعة الشمسية ويدور حول كوكب المشتري؟', a: 'غانيميد', w: ['تيتان', 'آيو', 'كاليستو'] },
  { diff: 'hard', ages: ['teen', 'adult'], specs: ['العلوم'], q: 'من هو العالم الذي صاغ القوانين الثلاثة لحركة الكواكب في مدارات إهليلجية؟', a: 'يوهانس كيبلر', w: ['غاليليو غاليلي', 'إدموند هالي', 'تيخو براهي'] },
  { diff: 'expert', ages: ['adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'ما اسم الحد النظري لأقصى كتلة يمكن أن يبلغها قزم أبيض مستقر (نحو 1.44 كتلة شمسية)؟', a: 'حد تشاندراسيخار', w: ['حد روتش', 'ثابت هابل', 'نصف قطر شفارتزشيلد'] },
  { diff: 'expert', ages: ['adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'ما اسم نقطة الحضيض الشمسي التي يكون فيها الكوكب عند أقرب مسافة له من الشمس؟', a: 'الحضيض (Perihelion)', w: ['الأوج (Aphelion)', 'الاعتدال', 'الانقلاب'] },

  // Biology & Human Body (50)
  { diff: 'easy', ages: ['child', 'teen'], specs: ['العلوم', 'الأحياء'], q: 'ما الجزء في النبات الذي يمتص الماء والأملاح من التربة؟', a: 'الجذور', w: ['الأوراق', 'الأزهار', 'الثمار'] },
  { diff: 'easy', ages: ['child', 'teen'], specs: ['العلوم', 'الأحياء'], q: 'ما نوع الدم الذي يأخذ الأكسجين من الرئتين إلى خلايا الجسم؟', a: 'خلايا الدم الحمراء', w: ['الصفائح الدموية', 'البلازما فقط', 'الغدد اللمفاوية'] },
  { diff: 'easy', ages: ['child', 'teen'], specs: ['العلوم', 'الأحياء'], q: 'كم عدد الحجرات في قلب الإنسان؟', a: 'أربع حجرات', w: ['حجرتان', 'ثلاث حجرات', 'خمس حجرات'] },
  { diff: 'easy', ages: ['child', 'teen'], specs: ['العلوم', 'الأحياء'], q: 'ما اسم أكبر عضو خارجي يغطي جسم الإنسان؟', a: 'الجلد', w: ['الكبد', 'القلب', 'الطحال'] },
  { diff: 'easy', ages: ['child', 'teen'], specs: ['العلوم', 'الأحياء'], q: 'ما الفيتامين الشهير بوفرته في الحمضيات كالبرتقال والليمون؟', a: 'فيتامين C', w: ['فيتامين D', 'فيتامين B12', 'فيتامين K'] },
  { diff: 'easy', ages: ['child', 'teen'], specs: ['العلوم', 'الأحياء'], q: 'ما الغاز الذي تتنفسه النباتات نهاراً لصنع الغذاء في البناء الضوئي؟', a: 'ثاني أكسيد الكربون', w: ['الأكسجين', 'النيتروجين', 'الميثان'] },
  { diff: 'easy', ages: ['child', 'teen'], specs: ['العلوم', 'الأحياء'], q: 'كم عدد الأسنان الدائمة عند الإنسان البالغ عادةً؟', a: '32 سناً', w: ['20 سناً', '24 سناً', '40 سناً'] },
  { diff: 'easy', ages: ['child', 'teen'], specs: ['العلوم', 'الأحياء'], q: 'أي حاسة يرتبط بها عضو القوقعة في جسم الإنسان؟', a: 'السمع', w: ['البصر', 'الشم', 'التذوق'] },
  { diff: 'medium', ages: ['teen', 'adult'], specs: ['العلوم', 'الأحياء'], q: 'ما الصبغة الخضراء الموجودة في أوراق النباتات والمسؤولة عن امتصاص الضوء؟', a: 'الكلوروفيل (اليخضور)', w: ['الهيموغلوبين', 'الميلانين', 'الكاروتين'] },
  { diff: 'medium', ages: ['teen', 'adult'], specs: ['العلوم', 'الأحياء'], q: 'ما فصيلة الدم التي تُعرف بالمانح العام لخلايا الدم الحمراء؟', a: 'فصيلة O سالب', w: ['فصيلة AB موجب', 'فصيلة A موجب', 'فصيلة B سالب'] },
  { diff: 'medium', ages: ['teen', 'adult'], specs: ['العلوم', 'الأحياء'], q: 'ما فصيلة الدم التي تُعرف بالمستقبل العام لخلايا الدم الحمراء؟', a: 'فصيلة AB موجب', w: ['فصيلة O سالب', 'فصيلة A سالب', 'فصيلة B موجب'] },
  { diff: 'medium', ages: ['teen', 'adult'], specs: ['العلوم', 'الأحياء'], q: 'أين تقع أصغر عظمة في جسم الإنسان (عظمة الركاب)؟', a: 'في الأذن الوسطى', w: ['في إصبع القدم', 'في الأنف', 'في المعصم'] },
  { diff: 'medium', ages: ['teen', 'adult'], specs: ['العلوم', 'الأحياء'], q: 'ما هي أطول وأقوى عظمة في جسم الإنسان؟', a: 'عظمة الفخذ', w: ['عظمة العضد', 'عظمة الساق', 'عظمة الترقوة'] },
  { diff: 'medium', ages: ['teen', 'adult'], specs: ['العلوم', 'الأحياء'], q: 'ما اسم العضية الخلوية التي تُعرف بمصنع الطاقة في الخلية حقيقية النواة؟', a: 'الميتوكوندريا', w: ['الريبوسوم', 'جهاز غولجي', 'الجسيم الحال'] },
  { diff: 'medium', ages: ['teen', 'adult'], specs: ['العلوم', 'الأحياء'], q: 'ما هي الغدة التي تُلقب بسيدة الغدد الصماء في جسم الإنسان؟', a: 'الغدة النخامية', w: ['الغدة الكظرية', 'الغدة الدرقية', 'الغدة الصنوبرية'] },
  { diff: 'medium', ages: ['teen', 'adult'], specs: ['العلوم', 'الأحياء'], q: 'ما البروتين الحامل للأكسجين داخل خلايا الدم الحمراء؟', a: 'الهيموغلوبين', w: ['الكولاجين', 'الأنسولين', 'الفيبرين'] },
  { diff: 'hard', ages: ['teen', 'adult'], specs: ['العلوم', 'الأحياء'], q: 'كم عدد الكروموسومات في الخلية الجسدية الطبيعية للإنسان؟', a: '46 كروموسوماً', w: ['23 كروموسوماً', '44 كروموسوماً', '48 كروموسوماً'] },
  { diff: 'hard', ages: ['teen', 'adult'], specs: ['العلوم', 'الأحياء'], q: 'من هو العالم النمساوي الذي وضع الأسس الحديثة لعلم الوراثة من خلال تجاربه على نبات البازلاء؟', a: 'غريغور مندل', w: ['تشارلز داروين', 'لويس باستور', 'روبرت هوك'] },
  { diff: 'hard', ages: ['teen', 'adult'], specs: ['العلوم', 'الأحياء'], q: 'أي نسيج نباتي ينقل الماء والأملاح المعدنية من الجذور إلى الأوراق؟', a: 'نسيج الخشب (Xylem)', w: ['نسيج اللحاء (Phloem)', 'البشرة', 'النسيج الكولنشيمي'] },
  { diff: 'hard', ages: ['teen', 'adult'], specs: ['العلوم', 'الأحياء'], q: 'أي نسيج نباتي ينقل السكريات المصنّعة من الأوراق إلى بقية أجزاء النبات؟', a: 'نسيج اللحاء (Phloem)', w: ['نسيج الخشب (Xylem)', 'القلنسوة', 'الثغور'] },
  { diff: 'hard', ages: ['teen', 'adult'], specs: ['العلوم', 'الأحياء'], q: 'ما القواعد النيتروجينية الأربع في الحمض النووي DNA؟', a: 'الأدينين، الثايمين، السايتوسين، الجوانين', w: ['الأدينين، اليوراسيل، السايتوسين، الجوانين', 'الأدينين، الميثيونين، الجوانين، البرولين', 'الثايمين، اليوراسيل، الليسين، الجلايسين'] },
  { diff: 'expert', ages: ['adult'], specs: ['العلوم', 'الأحياء'], q: 'ما اسم العملية الحيوية التي يتم فيها نسخ المعلومات الوراثية من DNA إلى mRNA؟', a: 'النسخ (Transcription)', w: ['الترجمة (Translation)', 'التضاعف', 'الانقسام المنصف'] },
  { diff: 'expert', ages: ['adult'], specs: ['العلوم', 'الأحياء'], q: 'ما اسم الإنزيم الذي يرتبط بالحمض النووي الريبوزي لتحويله إلى DNA عكسي لدى بعض الفيروسات؟', a: 'النسخ العكسي (Reverse Transcriptase)', w: ['الأميليز', 'البيبسين', 'الكاتالاز'] },
  { diff: 'expert', ages: ['adult'], specs: ['العلوم', 'الأحياء'], q: 'في دورة كريبس (دورة حمض الستريك)، أين تحدث التفاعلات داخل الخلية حقيقية النواة؟', a: 'في حشوة الميتوكوندريا', w: ['في السيتوبلازم فقط', 'في النواة', 'على الشبكة الإندوبلازمية الخشنة'] },
  { diff: 'expert', ages: ['adult'], specs: ['العلوم', 'الأحياء'], q: 'ما الهرمون الذي تفرزه خلايا ألفا في جزر لانغرهانس بالبنكرياس لرفع مستوى السكر في الدم؟', a: 'الجلوكاجون', w: ['الإنسولين', 'الكورتيزول', 'الألدوستيرون'] },

  // Physics & Chemistry (45)
  { diff: 'easy', ages: ['child', 'teen'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'عند أي درجة مئوية يتجمد الماء النقي عند الضغط الجوي القياسي؟', a: 'صفر درجة مئوية', w: ['10 درجات مئوية', '50 درجة مئوية', '100 درجة مئوية'] },
  { diff: 'easy', ages: ['child', 'teen'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'عند أي درجة مئوية يغلي الماء النقي عند مستوى سطح البحر؟', a: '100 درجة مئوية', w: ['50 درجة مئوية', '80 درجة مئوية', '120 درجة مئوية'] },
  { diff: 'easy', ages: ['child', 'teen'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'ما اسم القوة التي تجذب الأجسام نحو مركز الأرض؟', a: 'الجاذبية', w: ['الاحتكاك', 'المغناطيسية', 'الطفو'] },
  { diff: 'easy', ages: ['child', 'teen'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'من أي مادتين يتكون جزيء الماء (H₂O)؟', a: 'الهيدروجين والأكسجين', w: ['الكربون والأكسجين', 'النيتروجين والهيدروجين', 'الهيليوم والأكسجين'] },
  { diff: 'easy', ages: ['child', 'teen'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'كم حالة رئيسية شائعة للمادة في الطبيعة؟', a: 'ثلاث حالات (صلبة، سائلة، غازية)', w: ['حالتان فقط', 'خمس حالات فقط', 'ست حالات'] },
  { diff: 'medium', ages: ['teen', 'adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'ما هي وحدة قياس القوة في النظام الدولي للوحدات (SI)؟', a: 'النيوتن', w: ['الجول', 'الباسكال', 'الواط'] },
  { diff: 'medium', ages: ['teen', 'adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'ما هي وحدة قياس الطاقة والشغل في النظام الدولي؟', a: 'الجول', w: ['الأمبير', 'الأوم', 'النيوتن'] },
  { diff: 'medium', ages: ['teen', 'adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'ما هي وحدة قياس القدرة الكهربائية والميكانيكية؟', a: 'الواط', w: ['الفولت', 'الأوم', 'الهرتز'] },
  { diff: 'medium', ages: ['teen', 'adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'ما هي وحدة قياس التردد في النظام الدولي؟', a: 'الهرتز', w: ['الديسيبل', 'اللومن', 'التسلا'] },
  { diff: 'medium', ages: ['teen', 'adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'ما هي وحدة قياس المقاومة الكهربائية؟', a: 'الأوم', w: ['الفولت', 'الأمبير', 'الفاراد'] },
  { diff: 'medium', ages: ['teen', 'adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'ما درجة الأس الهيدروجيني (pH) للمحلول المتعادل كالماء النقي عند 25°م؟', a: '7', w: ['0', '5', '14'] },
  { diff: 'medium', ages: ['teen', 'adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'ما الصيغة الكيميائية لملح الطعام (كلوريد الصوديوم)؟', a: 'NaCl', w: ['KCl', 'NaOH', 'CaCO₃'] },
  { diff: 'medium', ages: ['teen', 'adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'أي مقياس يُستخدم لقياس شدة الصوت النسبية؟', a: 'الديسيبل', w: ['اللوكس', 'البارومتر', 'الكلفن'] },
  { diff: 'hard', ages: ['teen', 'adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'كم يساوي الصفر المطلق تقريباً على مقياس سيليزيوس؟', a: '273.15- درجة مئوية', w: ['100- درجة مئوية', '173- درجة مئوية', '459- درجة مئوية'] },
  { diff: 'hard', ages: ['teen', 'adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'ماذا ينص قانون أوم في الدوائر الكهربائية؟', a: 'الجهد = التيار × المقاومة', w: ['القدرة = الكتلة × التسارع', 'الضغط = القوة × المساحة', 'الشغل = التيار ÷ المقاومة'] },
  { diff: 'hard', ages: ['teen', 'adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'ما اسم الظاهرة التي ينبعث فيها إلكترون من سطح معدن عند سقوط ضوء بتردد مناسب عليه؟', a: 'التأثير الكهروضوئي', w: ['تأثير دوبلر', 'الانكسار الكلي', 'الرنين المغناطيسي'] },
  { diff: 'hard', ages: ['teen', 'adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'ما هي وحدة قياس الضغط في النظام الدولي؟', a: 'الباسكال', w: ['النيوتن', 'الكولوم', 'الويبر'] },
  { diff: 'hard', ages: ['teen', 'adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'ما اسم تحول المادة مباشرةً من الحالة الصلبة إلى الحالة الغازية دون المرور بالحالة السائلة؟', a: 'التسامي', w: ['التكثف', 'الترسيب', 'التبخر'] },
  { diff: 'hard', ages: ['teen', 'adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'من هو العالم الذي اكتشف البنسلين عام 1928؟', a: 'ألكسندر فليمنغ', w: ['لويس باستور', 'روبرت كوخ', 'جوزيف ليستر'] },
  { diff: 'expert', ages: ['adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'ما القيمة التقريبية لعدد أفوجادرو في المول الواحد؟', a: '6.022 × 10²³', w: ['3.14 × 10²³', '9.81 × 10²²', '1.602 × 10¹⁹'] },
  { diff: 'expert', ages: ['adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'ما هي وحدة قياس السعة الكهربائية؟', a: 'الفاراد', w: ['الهنري', 'التسلا', 'السيمنز'] },
  { diff: 'expert', ages: ['adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'ما هي وحدة قياس الحث المغناطيسي (الفيض الكثافي) في النظام الدولي؟', a: 'التسلا', w: ['الأوم', 'الجول', 'الكلفن'] },
  { diff: 'expert', ages: ['adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'أي مبدأ ينص على أنه لا يمكن لإلكترونين في نفس الذرة أن يمتلكا الأعداد الكمية الأربعة نفسها؟', a: 'مبدأ باولي للاستبعاد', w: ['قاعدة هوند', 'قانون هنري', 'مبدأ أرخميدس'] },
  { diff: 'expert', ages: ['adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'في الديناميكا الحرارية، ماذا يقيس مفهوم الإنتروبي (Entropy)؟', a: 'درجة العشوائية أو اضطراب النظام', w: ['كمية الكتلة المفقودة', 'سرعة التفاعل الإشعاعي', 'السعة الحرارية النوعية فقط'] },
  { diff: 'expert', ages: ['adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'أي عالم وضع معادلة الموجة الأساسية في ميكانيكا الكم؟', a: 'إرفين شرودنغر', w: ['مايكل فاراداي', 'جيمس جول', 'هاينريش هيرتز'] },

  // Computer Science & Tech (45)
  { diff: 'easy', ages: ['child', 'teen'], specs: ['الحاسوب', 'المعلومات العامة'], q: 'كم بت (Bit) يوجد في البايت الواحد (Byte)؟', a: '8 بت', w: ['4 بت', '10 بت', '16 بت'] },
  { diff: 'easy', ages: ['child', 'teen'], specs: ['الحاسوب', 'المعلومات العامة'], q: 'ماذا يعني اختصار CPU في الحاسوب؟', a: 'وحدة المعالجة المركزية', w: ['بطاقة الشبكة اللاسلكية', 'ذاكرة القرص الصلب', 'شاشة العرض'] },
  { diff: 'easy', ages: ['child', 'teen'], specs: ['الحاسوب', 'المعلومات العامة'], q: 'ما الرقمان اللذان يعتمد عليهما النظام الثنائي في الحاسوب؟', a: '0 و 1', w: ['1 و 2', '0 و 9', '1 و 10'] },
  { diff: 'easy', ages: ['child', 'teen'], specs: ['الحاسوب', 'المعلومات العامة'], q: 'أي من التالي يُعد جهاز إدخال للحاسوب؟', a: 'لوحة المفاتيح', w: ['الشاشة', 'الطابعة', 'مكبر الصوت'] },
  { diff: 'easy', ages: ['child', 'teen'], specs: ['الحاسوب', 'المعلومات العامة'], q: 'كم كيلوبايت يساوي 1 ميجابايت وفق النظام الثنائي الشائع (1024)؟', a: '1024 كيلوبايت', w: ['512 كيلوبايت', '100 كيلوبايت', '2048 كيلوبايت'] },
  { diff: 'medium', ages: ['teen', 'adult'], specs: ['الحاسوب', 'الرياضيات'], q: 'ما قيمة العدد الثنائي (1010)₂ في النظام العشري؟', a: '10', w: ['8', '12', '14'] },
  { diff: 'medium', ages: ['teen', 'adult'], specs: ['الحاسوب', 'الرياضيات'], q: 'ما قيمة العدد الثنائي (1111)₂ في النظام العشري؟', a: '15', w: ['12', '14', '16'] },
  { diff: 'medium', ages: ['teen', 'adult'], specs: ['الحاسوب', 'الرياضيات'], q: 'ما التمثيل الثنائي للعدد العشري 12؟', a: '1100', w: ['1010', '1001', '1110'] },
  { diff: 'medium', ages: ['teen', 'adult'], specs: ['الحاسوب'], q: 'ماذا يعني اختصار HTTP في عناوين المواقع الإلكترونية؟', a: 'بروتوكول نقل النص التشعبي', w: ['لغة تنسيق الصفحات', 'نظام حماية الشبكة', 'محرك قواعد البيانات'] },
  { diff: 'medium', ages: ['teen', 'adult'], specs: ['الحاسوب'], q: 'ما الفرق الرئيسي بين ذاكرة RAM والقرص الصلب؟', a: 'RAM متطايرة تفقد بياناتها عند انقطاع الكهرباء', w: ['RAM أبطأ من القرص الصلب', 'القرص الصلب يمسح عند إغلاق الجهاز', 'RAM تُستخدم للطباعة فقط'] },
  { diff: 'medium', ages: ['teen', 'adult'], specs: ['الحاسوب'], q: 'من يُلقب بمخترع شبكة الويب العالمية (WWW)؟', a: 'تيم بيرنرز لي', w: ['آلان تورينغ', 'بيل غيتس', 'فينت سيرف'] },
  { diff: 'hard', ages: ['teen', 'adult'], specs: ['الحاسوب', 'الرياضيات'], q: 'ما قيمة العدد الست عشري (FF)₁₆ في النظام العشري؟', a: '255', w: ['128', '256', '511'] },
  { diff: 'hard', ages: ['teen', 'adult'], specs: ['الحاسوب'], q: 'ما اسم بنية البيانات التي تعمل بمبدأ "الداخل أولاً يخرج أولاً" (FIFO)؟', a: 'الطابور (Queue)', w: ['المكدس (Stack)', 'الشجرة الثنائية', 'جدول التجزئة'] },
  { diff: 'hard', ages: ['teen', 'adult'], specs: ['الحاسوب'], q: 'ما اسم بنية البيانات التي تعمل بمبدأ "الداخل أخيراً يخرج أولاً" (LIFO)؟', a: 'المكدس (Stack)', w: ['الطابور (Queue)', 'القائمة المترابطة', 'الرسم البياني'] },
  { diff: 'hard', ages: ['teen', 'adult'], specs: ['الحاسوب'], q: 'ما التعقيد الزمني لخوارزمية البحث الثنائي (Binary Search) في مصفوفة مرتبة؟', a: 'O(log n)', w: ['O(n²)', 'O(n)', 'O(1)'] },
  { diff: 'hard', ages: ['teen', 'adult'], specs: ['الحاسوب'], q: 'ما البروتوكول المسؤول عن ترجمة أسماء النطاقات (مثل example.com) إلى عناوين IP؟', a: 'DNS', w: ['SMTP', 'FTP', 'SSH'] },
  { diff: 'expert', ages: ['adult'], specs: ['الحاسوب'], q: 'أي رقم منفذ (Port) افتراضي يستخدمه بروتوكول HTTPS الآمن؟', a: '443', w: ['80', '22', '25'] },
  { diff: 'expert', ages: ['adult'], specs: ['الحاسوب'], q: 'ما اسم الاختبار الشهير الذي اقترحه آلان تورينغ عام 1950 لتقييم ذكاء الآلة؟', a: 'اختبار تورينغ', w: ['اختبار شانون', 'نموذج فون نيومان', 'مبرهنة غودل'] },
  { diff: 'expert', ages: ['adult'], specs: ['الحاسوب', 'الرياضيات'], q: 'في قواعد البيانات العلائقية، ماذا يعني حرف A في خصائص ACID للمعاملات؟', a: 'الذرية (Atomicity)', w: ['الإتاحة (Availability)', 'التوازي (Asynchrony)', 'التخويل (Authorization)'] },
  { diff: 'expert', ages: ['adult'], specs: ['الحاسوب'], q: 'من هي عالمة الرياضيات التي يُنسب إليها كتابة أول خوارزمية مخصصة لآلة حوسبة (المحرك التحليلي)؟', a: 'أدا لوفليس', w: ['غريس هوبر', 'مارغريت هاميلتون', 'هيدي لامار'] },
  { diff: 'expert', ages: ['adult'], specs: ['الحاسوب', 'الرياضيات'], q: 'ما عدد العناوين الممكنة في خلية بايت واحد غير موقعة؟', a: '256 قيمة (من 0 إلى 255)', w: ['128 قيمة', '512 قيمة', '64 قيمة'] },
];

function buildScienceQuestions(startId: number): QuizQuestion[] {
  const list: QuizQuestion[] = [];
  let id = startId;

  const allSymbols = CHEMICAL_ELEMENTS.map((e) => e.symbol);
  const allElementNames = CHEMICAL_ELEMENTS.map((e) => e.name);

  // 40 Symbol questions
  for (let i = 0; i < CHEMICAL_ELEMENTS.length; i++) {
    const el = CHEMICAL_ELEMENTS[i];
    const wrongs: string[] = [];
    for (let k = 1; wrongs.length < 3; k++) {
      const cand = allSymbols[(i + k * 5) % allSymbols.length];
      if (cand !== el.symbol && !wrongs.includes(cand)) wrongs.push(cand);
    }
    list.push(
      buildSeededQuestion(
        id++,
        'العلوم',
        el.diff,
        el.ages,
        ['student', 'teacher'],
        ['العلوم', 'الفيزياء والكيمياء'],
        `ما الرمز الكيميائي لعنصر ${el.name} في الجدول الدوري؟`,
        el.symbol,
        [wrongs[0], wrongs[1], wrongs[2]]
      )
    );
  }

  // 40 Element name / atomic number questions
  for (let i = 0; i < CHEMICAL_ELEMENTS.length; i++) {
    const el = CHEMICAL_ELEMENTS[i];
    if (i % 2 === 0) {
      const wrongs: string[] = [];
      for (let k = 1; wrongs.length < 3; k++) {
        const cand = allElementNames[(i + k * 7) % allElementNames.length];
        if (cand !== el.name && !wrongs.includes(cand)) wrongs.push(cand);
      }
      list.push(
        buildSeededQuestion(
          id++,
          'العلوم',
          el.diff,
          el.ages,
          ['student', 'teacher'],
          ['العلوم', 'الفيزياء والكيمياء'],
          `أي عنصر كيميائي يمثله الرمز (${el.symbol})؟`,
          el.name,
          [wrongs[0], wrongs[1], wrongs[2]]
        )
      );
    } else {
      const atomicDiff: QuestionDifficulty =
        el.atomic <= 10 ? 'medium' : el.atomic <= 30 ? 'hard' : 'expert';
      list.push(
        buildSeededQuestion(
          id++,
          'العلوم',
          atomicDiff,
          el.ages.includes('child') ? ['teen', 'adult'] : el.ages,
          ['student', 'teacher'],
          ['العلوم', 'الفيزياء والكيمياء'],
          `ما العدد الذري لعنصر ${el.name}؟`,
          String(el.atomic),
          uniqueNumericDistractors(el.atomic, [1, -1, 2, -2, 4])
        )
      );
    }
  }

  // Pad CURATED_SCIENCE_FACTS up to 160 more -> total 240
  for (const fact of CURATED_SCIENCE_FACTS) {
    list.push(
      buildSeededQuestion(
        id++,
        'العلوم',
        fact.diff,
        fact.ages,
        ['student', 'teacher'],
        fact.specs,
        fact.q,
        fact.a,
        fact.w
      )
    );
  }

  // Additional verified Science & Tech questions to reach 240 total in Science bank
  const extraScience: Array<{
    diff: QuestionDifficulty;
    ages: AgeGroup[];
    specs: TeacherSpecialization[];
    q: string;
    a: string;
    w: [string, string, string];
  }> = [];

  // 25 Binary-to-Decimal conversions (completely unique)
  for (let n = 5; n <= 29; n++) {
    const bin = n.toString(2);
    const diff: QuestionDifficulty = n < 12 ? 'easy' : n < 20 ? 'medium' : 'hard';
    const ages: AgeGroup[] = n < 12 ? ['child', 'teen'] : ['teen', 'adult'];
    extraScience.push({
      diff,
      ages,
      specs: ['الحاسوب', 'الرياضيات'],
      q: `ما قيمة العدد الثنائي (${bin})₂ عند تحويله إلى النظام العشري؟`,
      a: String(n),
      w: uniqueNumericDistractors(n, [1, -1, 2, -2, 4]),
    });
  }

  // 25 SI & Physics/Science unit conversions (unique)
  for (let k = 1; k <= 25; k++) {
    if (k <= 10) {
      const km = k * 2 + 1;
      const m = km * 1000;
      extraScience.push({
        diff: 'easy',
        ages: ['child', 'teen'],
        specs: ['العلوم', 'الرياضيات'],
        q: `كم متراً يساوي ${km} كيلومترات؟`,
        a: `${m} متر`,
        w: [`${km * 100} متر`, `${km * 10} متر`, `${m + 500} متر`],
      });
    } else if (k <= 18) {
      const c = (k - 10) * 10;
      const kelvin = c + 273;
      extraScience.push({
        diff: 'medium',
        ages: ['teen', 'adult'],
        specs: ['العلوم', 'الفيزياء والكيمياء'],
        q: `كم تعادل درجة الحرارة ${c}° مئوية على مقياس كلفن التقريبي (C + 273)؟`,
        a: `${kelvin} كلفن`,
        w: [`${kelvin + 100} كلفن`, `${kelvin - 100} كلفن`, `${kelvin + 50} كلفن`],
      });
    } else {
      const mass = k - 15;
      const acc = 4 + (k % 5);
      const force = mass * acc;
      extraScience.push({
        diff: 'hard',
        ages: ['teen', 'adult'],
        specs: ['العلوم', 'الفيزياء والكيمياء'],
        q: `ما مقدار القوة اللازمة لإكساب جسم كتلته ${mass} كغم تسارعاً قدره ${acc} م/ث²؟`,
        a: `${force} نيوتن`,
        w: [`${force + 5} نيوتن`, `${mass + acc} نيوتن`, `${force * 2} نيوتن`],
      });
    }
  }

  // 19 More curated Biology/Physics/Chemistry/CS questions
  const moreScienceFacts: typeof CURATED_SCIENCE_FACTS = [
    { diff: 'easy', ages: ['child', 'teen'], specs: ['العلوم', 'الأحياء'], q: 'ما اسم العملية التي يتحول فيها اليرقان أو اليسروع إلى فراشة؟', a: 'التحول الكامل', w: ['السبات الشتوي', 'الهجرة', 'التمويه'] },
    { diff: 'easy', ages: ['child', 'teen'], specs: ['العلوم', 'الأحياء'], q: 'أي فئة من الحيوانات ترضع صغارها الحليب؟', a: 'الثدييات', w: ['الزواحف', 'البرمائيات', 'الأسماك'] },
    { diff: 'easy', ages: ['child', 'teen'], specs: ['العلوم'], q: 'ما المصدر الرئيسي للطاقة المتجددة التي نلتقطها بالألواح الكهروضوئية؟', a: 'طاقة الشمس', w: ['طاقة الفحم', 'طاقة الغاز الطبيعي', 'الطاقة النووية'] },
    { diff: 'easy', ages: ['child', 'teen'], specs: ['العلوم', 'الأحياء'], q: 'ما اسم العضو الذي يتنفس بواسطته السمك تحت الماء؟', a: 'الخياشيم', w: ['الرئتان', 'الجلد فقط', 'الأجنحة'] },
    { diff: 'medium', ages: ['teen', 'adult'], specs: ['العلوم', 'الأحياء'], q: 'ما نوع الخلايا التي تدافع عن الجسم ضد الجراثيم والعدوى؟', a: 'خلايا الدم البيضاء', w: ['خلايا الدم الحمراء', 'الصفائح الدموية', 'الخلايا الدهنية'] },
    { diff: 'medium', ages: ['teen', 'adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'ما الجهاز الذي يحول الطاقة الحركية إلى طاقة كهربائية؟', a: 'المولد الكهربائي', w: ['المحرك الكهربائي', 'المكثف', 'المقاوم'] },
    { diff: 'medium', ages: ['teen', 'adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'أيهما ينتقل بسرعة أكبر في الهواء: الضوء أم الصوت؟', a: 'الضوء', w: ['الصوت', 'لهما السرعة نفسها', 'ينتقل الصوت أسرع شتاءً من الضوء'] },
    { diff: 'medium', ages: ['teen', 'adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'ما اسم الظاهرة التي يتحلل فيها الضوء الأبيض إلى ألوان الطيف السبعة عبر المنشور الزجاجي؟', a: 'تشتت الضوء (التفريق)', w: ['الحيود المغناطيسي', 'التقطير', 'الترسيب'] },
    { diff: 'hard', ages: ['teen', 'adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'في الفيزياء، ما مبدأ أرخميدس للطفو؟', a: 'قوة الدفع للأعلى تساوي وزن السائل المزاح', w: ['الضغط يزداد بنقصان العمق', 'الطاقة تتحول إلى كتلة في السوائل', 'السرعة تتناسب عكسياً مع الكتلة'] },
    { diff: 'hard', ages: ['teen', 'adult'], specs: ['العلوم', 'الأحياء'], q: 'ما الهرمون الذي ينظم معدل الأيض في الجسم وتفرزه الغدة الدرقية؟', a: 'الثايروكسين', w: ['الأدرينالين', 'الميلاتونين', 'الإستروجين'] },
    { diff: 'hard', ages: ['teen', 'adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'أي غاز نبيل يُستخدم عادةً في ملء المصابيح الإعلانية المتوهجة بلون برتقالي محمر؟', a: 'النيون', w: ['الأكسجين', 'الكلور', 'الهيدروجين'] },
    { diff: 'hard', ages: ['teen', 'adult'], specs: ['العلوم', 'الحاسوب'], q: 'ما لغة التوصيف القياسية المستخدمة لبناء هيكل صفحات الويب؟', a: 'HTML', w: ['SQL', 'C++', 'Assembly'] },
    { diff: 'expert', ages: ['adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'ما اسم الجسيم الوسيط المسؤول عن حمل القوة الكهرومغناطيسية؟', a: 'الفوتون', w: ['الغلوون', 'بوزون Z', 'الميون'] },
    { diff: 'expert', ages: ['adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'في الكيمياء العضوية، ما الصيغة العامة للألكانات غير الحلقية؟', a: 'CₙH₂ₙ₊₂', w: ['CₙH₂ₙ', 'CₙH₂ₙ₋₂', 'CₙHₙ'] },
    { diff: 'expert', ages: ['adult'], specs: ['العلوم', 'الأحياء'], q: 'أي مركب يُعد العملة الأساسية لنقل الطاقة الكيميائية داخل الخلية الحية؟', a: 'أدينوسين ثلاثي الفوسفات (ATP)', w: ['ثاني أكسيد النيتروجين', 'الجليكوجين فقط', 'الكوليسترول'] },
    { diff: 'expert', ages: ['adult'], specs: ['العلوم', 'الحاسوب'], q: 'في شبكات الحاسوب، ما الطبقة الرابعة في نموذج OSI المرجعي؟', a: 'طبقة النقل (Transport Layer)', w: ['طبقة التطبيقات', 'طبقة الجلسة', 'الطبقة الفيزيائية'] },
    { diff: 'expert', ages: ['adult'], specs: ['العلوم', 'الفيزياء والكيمياء'], q: 'ما اسم الرابطة الكيميائية التي تنشأ عن مشاركة زوج من الإلكترونات بين ذرتين؟', a: 'الرابطة التساهمية', w: ['الرابطة الأيونية', 'الرابطة الفلزية', 'قوة فان دير فالس'] },
    { diff: 'expert', ages: ['adult'], specs: ['العلوم', 'الأحياء'], q: 'ما اسم عملية انقسام الخلية التي تُنتج أربع خلايا أحادية المجموعة الكروموسومية (الأمشاج)؟', a: 'الانقسام الاختزالي (المنصف)', w: ['الانقسام المتساوي', 'الانشطار الثنائي', 'التبرعم'] },
    { diff: 'expert', ages: ['adult'], specs: ['العلوم', 'الحاسوب'], q: 'ما الخوارزمية التي تعتمد على مبدأ "فرّق تسد" بمتوسط تعقيد زمني O(n log n) وتستخدم عنصراً محورياً (Pivot)؟', a: 'الفرز السريع (QuickSort)', w: ['فرز الفقاعة (Bubble Sort)', 'فرز الإدراج', 'البحث الخطي'] },
  ];

  // Ensure exact 240 in Science bank (40 + 40 + 91 + 25 + 25 + 19 = 240)
  for (const item of [...extraScience, ...moreScienceFacts]) {
    list.push(
      buildSeededQuestion(
        id++,
        'العلوم',
        item.diff,
        item.ages,
        ['student', 'teacher'],
        item.specs,
        item.q,
        item.a,
        item.w
      )
    );
  }

  return list;
}

// ============================================================================
// 4. HISTORY & CIVILIZATIONS BANK (150 QUESTIONS: IDs 801 .. 950)
// ============================================================================
const HISTORY_FACTS: Array<{
  diff: QuestionDifficulty;
  ages: AgeGroup[];
  q: string;
  a: string;
  w: [string, string, string];
}> = [
  { diff: 'easy', ages: ['child', 'teen'], q: 'في أي مدينة عاش القائد الإسلامي صلاح الدين الأيوبي ودُفن فيها؟', a: 'دمشق', w: ['بغداد', 'المدينة المنورة', 'قرطبة'] },
  { diff: 'easy', ages: ['child', 'teen'], q: 'ما هي المدينة التي هاجر إليها النبي محمد صلى الله عليه وسلم من مكة؟', a: 'المدينة المنورة (يثرب)', w: ['الطائف', 'القدس', 'الشام'] },
  { diff: 'easy', ages: ['child', 'teen'], q: 'في أي بلد عربي تقع آثار مدينة بابل التاريخية؟', a: 'العراق', w: ['لبنان', 'تونس', 'اليمن'] },
  { diff: 'easy', ages: ['child', 'teen'], q: 'ما اسم الكتاب الذي يُنسب اختراع الطباعة بالحروف المعدنية المتحركة في أوروبا إلى صاحبه؟', a: 'يوهان غوتنبرغ', w: ['ليوناردو دا فينشي', 'جيمس واط', 'أرخميدس'] },
  { diff: 'easy', ages: ['child', 'teen'], q: 'من هي الحضارة التي بنت حدائق بابل المعلقة؟', a: 'الحضارة البابلية', w: ['الحضارة الفينيقية', 'الحضارة الصينية', 'الحضارة الإغريقية'] },
  { diff: 'easy', ages: ['child', 'teen'], q: 'أين تقع مدينة البتراء الأثرية المنحوتة في الصخر الوردي؟', a: 'الأردن', w: ['مصر', 'سوريا', 'المغرب'] },
  { diff: 'easy', ages: ['child', 'teen'], q: 'من هو الخليفة الراشد الثاني في الإسلام؟', a: 'عمر بن الخطاب', w: ['عثمان بن عفان', 'أبو بكر الصديق', 'علي بن أبي طالب'] },
  { diff: 'easy', ages: ['child', 'teen'], q: 'من هو الخليفة الراشد الثالث الذي جُمع القرآن الكريم في مصحف واحد موحّد في عهده؟', a: 'عثمان بن عفان', w: ['أبو بكر الصديق', 'عمر بن الخطاب', 'معاوية بن أبي سفيان'] },
  { diff: 'easy', ages: ['child', 'teen'], q: 'ما اسم أول قِبلة للمسلمين قبل تحويل القبلة إلى مكة المكرمة؟', a: 'المسجد الأقصى', w: ['المسجد النبوي', 'مسجد قباء', 'المسجد الأموي'] },
  { diff: 'easy', ages: ['child', 'teen'], q: 'ما الاسم التاريخي لبلاد ما بين النهرين؟', a: 'العراق', w: ['مصر', 'الأندلس', 'الحجاز'] },
  { diff: 'medium', ages: ['teen', 'adult'], q: 'من هو العالم المسلم الذي أطلق اسمه على علم الجبر (Algebra)؟', a: 'محمد بن موسى الخوارزمي', w: ['ابن سينا', 'الفارابي', 'الكندي'] },
  { diff: 'medium', ages: ['teen', 'adult'], q: 'من هو الطبيب والفيلسوف المسلم مؤلف كتاب "القانون في الطب"؟', a: 'ابن سينا', w: ['الرازي', 'ابن النفيس', 'الزهراوي'] },
  { diff: 'medium', ages: ['teen', 'adult'], q: 'من هو الطبيب المسلم الذي اكتشف الدورة الدموية الصغرى؟', a: 'ابن النفيس', w: ['جابر بن حيان', 'ابن سينا', 'أبو بكر الرازي'] },
  { diff: 'medium', ages: ['teen', 'adult'], q: 'ما اسم العالم المسلم الذي يُلقب بأبي الكيمياء التجريبية؟', a: 'جابر بن حيان', w: ['ابن الهيثم', 'البيروني', 'الإدريسي'] },
  { diff: 'medium', ages: ['teen', 'adult'], q: 'من هو الرحالة المسلم الطنجي الذي أملى كتاب "تحفة النظار في غرائب الأمصار وعجائب الأسفار"؟', a: 'ابن بطوطة', w: ['ابن جبير', 'المسعودي', 'الإدريسي'] },
  { diff: 'medium', ages: ['teen', 'adult'], q: 'في أي عهد إسلامي وصلت الدولة الإسلامية إلى أقصى اتساع لها شرقاً وغرباً وصولاً إلى الأندلس؟', a: 'العصر الأموي', w: ['العصر الفاطمي', 'العصر المملوكي', 'العصر الأيوبي'] },
  { diff: 'medium', ages: ['teen', 'adult'], q: 'من هو الخليفة العباسي الذي اشتهر بإنشاء مراكز الترجمة والعلوم في بغداد خلال العصر الذهبي؟', a: 'المأمون', w: ['السفاح', 'المستعصم', 'المقتدر'] },
  { diff: 'medium', ages: ['teen', 'adult'], q: 'ما اسم المعركة الفاصلة التي انتصر فيها صلاح الدين الأيوبي على الصليبيين عام 1187م؟', a: 'معركة حطين', w: ['معركة اليرموك', 'معركة ملاذكرد', 'معركة الزلاقة'] },
  { diff: 'medium', ages: ['teen', 'adult'], q: 'في أي عام هجري فُتحت مكة المكرمة؟', a: 'السنة الثامنة للهجرة', w: ['السنة الثانية للهجرة', 'السنة الخامسة للهجرة', 'السنة العاشرة للهجرة'] },
  { diff: 'medium', ages: ['teen', 'adult'], q: 'من هو مخترع المصباح الكهربائي التجاري الناجح طويل العمر؟', a: 'توماس إديسون', w: ['ألكسندر غراهام بيل', 'مايكل فاراداي', 'جيمس واط'] },
  { diff: 'hard', ages: ['teen', 'adult'], q: 'من هو الجغرافي العربي الذي رسم خريطة العالم الشهيرة للملك روجر الثاني في كتاب نزهة المشتاق؟', a: 'الشريف الإدريسي', w: ['ياقوت الحموي', 'ابن حوقل', 'الإصطخري'] },
  { diff: 'hard', ages: ['teen', 'adult'], q: 'في أي عام ميلادي سقطت مدينة بغداد على يد المغول بقيادة هولاكو؟', a: '1258م', w: ['1187م', '1260م', '1453م'] },
  { diff: 'hard', ages: ['teen', 'adult'], q: 'ما الاسم الذي عُرف به الفيلسوف والموسيقي العربي أبو نصر محمد الفارابي؟', a: 'المعلم الثاني', w: ['الشيخ الرئيس', 'حجة الإسلام', 'إمام الأطباء'] },
  { diff: 'hard', ages: ['teen', 'adult'], q: 'أي امرأة أسست جامعة القرويين في مدينة فاس المغربية عام 859م؟', a: 'فاطمة الفهرية', w: ['زبيدة بنت جعفر', 'شجرة الدر', 'ولادة بنت المستكفي'] },
  { diff: 'hard', ages: ['teen', 'adult'], q: 'من هو القائد المسلم الذي عبر المضيق إلى شبه الجزيرة الإيبيرية عام 711م؟', a: 'طارق بن زياد', w: ['عقبة بن نافع', 'عمرو بن العاص', 'قتيبة بن مسلم'] },
  { diff: 'hard', ages: ['teen', 'adult'], q: 'في أي سنة ميلادية انتهى الحكم الإسلامي في غرناطة بالأندلس؟', a: '1492م', w: ['1453م', '1392م', '1517م'] },
  { diff: 'hard', ages: ['teen', 'adult'], q: 'من هو المهندس الميكانيكي المسلم مؤلف كتاب "الجامع بين العلم والعمل النافع في صناعة الحيل"؟', a: 'بديع الزمان الجزري', w: ['تقي الدين الشامي', 'عباس بن فرناس', 'أحمد بن موسى'] },
  { diff: 'hard', ages: ['teen', 'adult'], q: 'في أي عام بدأت الحرب العالمية الأولى؟', a: '1914م', w: ['1911م', '1918م', '1939م'] },
  { diff: 'hard', ages: ['teen', 'adult'], q: 'في أي عام انتهت الحرب العالمية الثانية؟', a: '1945م', w: ['1941م', '1943م', '1948م'] },
  { diff: 'expert', ages: ['adult'], q: 'ما اسم العقدة أو الحضارة التي ازدهرت في اليمن القديم وبنت سد مأرب؟', a: 'مملكة سبأ', w: ['مملكة الأنباط', 'مملكة تدمر', 'مملكة الحضر'] },
  { diff: 'expert', ages: ['adult'], q: 'من هو الطبيب الجراح الأندلسي صاحب كتاب "التصريف لمن عجز عن التأليف" ومخترع العديد من الأدوات الجراحية؟', a: 'أبو القاسم الزهراوي', w: ['ابن زهر', 'ابن طفيل', 'ابن باجة'] },
  { diff: 'expert', ages: ['adult'], q: 'ما اسم المعركة التي وقعت عام 1071م وانتصر فيها السلاجقة بقيادة ألب أرسلان على البيزنطيين؟', a: 'معركة ملاذكرد', w: ['معركة عمورية', 'معركة اليرموك', 'معركة أجنادين'] },
  { diff: 'expert', ages: ['adult'], q: 'في أي عام أُطلقت المركبة السوفييتية سبوتنيك-1 كأول قمر صناعي في التاريخ؟', a: '1957م', w: ['1961م', '1969م', '1953م'] },
  { diff: 'expert', ages: ['adult'], q: 'من هو أول رائد فضاء بشري دار حول الأرض عام 1961؟', a: 'يوري غاغارين', w: ['نيل أرمسترونغ', 'باز ألدرين', 'ألان شيبارد'] },
  { diff: 'expert', ages: ['adult'], q: 'ما اسم الوثيقة الدستورية الإنجليزية الموقعة عام 1215م والتي قيّدت صلاحيات الملك؟', a: 'الماغنا كارتا (العهد الأعظم)', w: ['إعلان الحقوق', 'معاهدة أوتريخت', 'اتفاقية فيينا'] },
  { diff: 'expert', ages: ['adult'], q: 'من هو الملك المصري القديم الذي أنشأ أول مدينة دينية في تل العمارنة ودعا لعبادة آتون؟', a: 'أخناتون', w: ['تحتمس الثالث', 'رمسيس الثاني', 'خفرع'] },
  { diff: 'expert', ages: ['adult'], q: 'ما اسم القانون المنسوب لحاكم سومر أور-نمو الذي سبق شريعة حمورابي بنحو ثلاثة قرون؟', a: 'قانون أور نمو', w: ['قانون لبت عشتار', 'قانون إشنونا', 'ألواح إيبلا'] },
  { diff: 'expert', ages: ['adult'], q: 'من هو المؤرخ الإغريقي القديم الذي اشتهر بلقب "أبو التاريخ"؟', a: 'هيرودوت', w: ['ثوقيديدس', 'بلوتارخ', 'بوليبيوس'] },
  { diff: 'expert', ages: ['adult'], q: 'في أي مدينة أُسس أول مرصد فلكي كبير في العهد الإلخاني على يد نصير الدين الطوسي؟', a: 'مراغة', w: ['سمرقند', 'نيسابور', 'أصفهان'] },
  { diff: 'expert', ages: ['adult'], q: 'من هو العالم الذي بنى مرصد سمرقند الفلكي في القرن الخامس عشر الميلادي؟', a: 'ألوغ بك', w: ['عمر الخيام', 'ابن يونس المصري', 'البتاني'] },
];

function buildHistoryQuestions(startId: number): QuizQuestion[] {
  const list: QuizQuestion[] = [];
  let id = startId;

  // 40 Curated History Facts
  for (const fact of HISTORY_FACTS) {
    list.push(
      buildSeededQuestion(
        id++,
        'التاريخ',
        fact.diff,
        fact.ages,
        ['student', 'teacher'],
        ['التاريخ', 'المعلومات العامة'],
        fact.q,
        fact.a,
        fact.w
      )
    );
  }

  // 110 Verified Historical Milestones, Inventors, Civilizations & Hijri/Gregorian Era Facts
  const milestoneBank: Array<{
    diff: QuestionDifficulty;
    ages: AgeGroup[];
    q: string;
    a: string;
    w: [string, string, string];
  }> = [
    { diff: 'easy', ages: ['child', 'teen'], q: 'في أي مدينة بنى المسلمون الجامع الأزهر الشريف؟', a: 'القاهرة', w: ['دمشق', 'فاس', 'القيروان'] },
    { diff: 'easy', ages: ['child', 'teen'], q: 'من هو الصحابي الذي أُطلق عليه لقب "سيف الله المسلول"؟', a: 'خالد بن الوليد', w: ['سعد بن أبي وقاص', 'أبو عبيدة بن الجراح', 'عمرو بن العاص'] },
    { diff: 'easy', ages: ['child', 'teen'], q: 'ما اسم السفينة الشهيرة التي غرقت في المحيط الأطلسي عام 1912م؟', a: 'تيتانيك', w: ['لوسيتانيا', 'بريتانيك', 'سانتا ماريا'] },
    { diff: 'easy', ages: ['child', 'teen'], q: 'من هو أول شخص وطأت قدماه سطح القمر عام 1969؟', a: 'نيل أرمسترونغ', w: ['يوري غاغارين', 'مايكل كولينز', 'جون غلين'] },
    { diff: 'easy', ages: ['child', 'teen'], q: 'ما اسم الصحابي الذي فتح مصر في عهد الخليفة عمر بن الخطاب؟', a: 'عمرو بن العاص', w: ['عقبة بن نافع', 'طارق بن زياد', 'شرحبيل بن حسنة'] },
    { diff: 'easy', ages: ['child', 'teen'], q: 'أي حضارة قديمة اشتهرت ببناء معبد البارثينون في أثينا؟', a: 'الحضارة الإغريقية (اليونانية)', w: ['الحضارة الفارسية', 'الحضارة الأشورية', 'الحضارة الفينيقية'] },
    { diff: 'easy', ages: ['child', 'teen'], q: 'ما اسم الكتابة المصرية القديمة التي كانت تُنقش على جدران المعابد؟', a: 'الهيروغليفية', w: ['المسمارية', 'اللاتينية', 'الأبجدية الأوغاريتية'] },
    { diff: 'easy', ages: ['child', 'teen'], q: 'من هو القائد الذي بنى مدينة القيروان في تونس؟', a: 'عقبة بن نافع', w: ['موسى بن نصير', 'حسان بن النعمان', 'طارق بن زياد'] },
    { diff: 'easy', ages: ['child', 'teen'], q: 'في أي دولة يقع سور الصين العظيم؟', a: 'الصين', w: ['اليابان', 'كوريا', 'الهند'] },
    { diff: 'easy', ages: ['child', 'teen'], q: 'من هو الخليفة الرابع في الإسلام؟', a: 'علي بن أبي طالب', w: ['عمر بن الخطاب', 'عثمان بن عفان', 'أبو بكر الصديق'] },
    { diff: 'medium', ages: ['teen', 'adult'], q: 'في أي معركة انتصر المسلمون بقيادة سعد بن أبي وقاص على الفرس عام 15 هـ؟', a: 'معركة القادسية', w: ['معركة اليرموك', 'معركة بدر', 'معركة نهاوند'] },
    { diff: 'medium', ages: ['teen', 'adult'], q: 'في أي معركة انتصر المسلمون على الروم في بلاد الشام عام 15 هـ؟', a: 'معركة اليرموك', w: ['معركة القادسية', 'معركة مؤتة', 'معركة حنين'] },
    { diff: 'medium', ages: ['teen', 'adult'], q: 'من هو العالم الذي اخترع الهاتف عام 1876م؟', a: 'ألكسندر غراهام بيل', w: ['نيكولا تيسلا', 'غولييلمو ماركوني', 'مايكل فاراداي'] },
    { diff: 'medium', ages: ['teen', 'adult'], q: 'من هما الأخوان اللذان حققا أول رحلة طيران ناجحة بمحرك عام 1903؟', a: 'الأخوان رايت', w: ['الأخوان لوميير', 'الأخوان غريم', 'الأخوان مونتغولفييه'] },
    { diff: 'medium', ages: ['teen', 'adult'], q: 'من هو العالم العربي الذي حاول الطيران باستخدام أجنحة في الأندلس؟', a: 'عباس بن فرناس', w: ['ابن الهيثم', 'الجزري', 'الزهراوي'] },
    { diff: 'medium', ages: ['teen', 'adult'], q: 'ما اسم العاصمة التاريخية للدولة الأموية؟', a: 'دمشق', w: ['بغداد', 'الكوفة', 'الفسطاط'] },
    { diff: 'medium', ages: ['teen', 'adult'], q: 'من هو الخليفة الأموي الذي يُعد خامس الخلفاء الراشدين لعدله وزهده؟', a: 'عمر بن عبد العزيز', w: ['الوليد بن عبد الملك', 'هشام بن عبد الملك', 'يزيد بن معاوية'] },
    { diff: 'medium', ages: ['teen', 'adult'], q: 'من بنى قبة الصخرة المشرفة في القدس؟', a: 'عبد الملك بن مروان', w: ['عمر بن الخطاب', 'سليمان القانوني', 'هارون الرشيد'] },
    { diff: 'medium', ages: ['teen', 'adult'], q: 'في أي مدينة أُسست أول مكتبة عامة كبيرة للخليفة المأمون في العصر العباسي؟', a: 'بغداد', w: ['سامراء', 'حلب', 'البصرة'] },
    { diff: 'medium', ages: ['teen', 'adult'], q: 'ما الحضارة التي ابتكرت الأبجدية الأولى المكونة من حروف ساكنة في ساحل بلاد الشام؟', a: 'الحضارة الفينيقية', w: ['الحضارة السومرية', 'الحضارة الفرعونية', 'الحضارة الكنعانية'] },
    { diff: 'hard', ages: ['teen', 'adult'], q: 'من هو القائد المسلم الذي فتح بلاد السند في العصر الأموي؟', a: 'محمد بن القاسم الثقفي', w: ['قتيبة بن مسلم', 'موسى بن نصير', 'مسلمة بن عبد الملك'] },
    { diff: 'hard', ages: ['teen', 'adult'], q: 'في أي عام تأسست منظمة الأمم المتحدة عقب الحرب العالمية الثانية؟', a: '1945م', w: ['1919م', '1948م', '1952م'] },
    { diff: 'hard', ages: ['teen', 'adult'], q: 'ما الاسم التاريخي لمدينة إسطنبول قبل الفتح العثماني؟', a: 'القسطنطينية', w: ['أفسس', 'نيقيا', 'أنطاكية'] },
    { diff: 'hard', ages: ['teen', 'adult'], q: 'من هو العالم الذي طور لقاح داء الكلب وعملية البسترة؟', a: 'لويس باستور', w: ['إدوارد جينر', 'روبرت كوخ', 'جوزيف ليستر'] },
    { diff: 'hard', ages: ['teen', 'adult'], q: 'من هو الطبيب الإنجليزي الذي ابتكر أول لقاح ضد الجدري عام 1796م؟', a: 'إدوارد جينر', w: ['ألكسندر فليمنغ', 'وليام هارفي', 'جون سنو'] },
    { diff: 'hard', ages: ['teen', 'adult'], q: 'في أي دولة تقع مدينة تدمر الأثرية؟', a: 'سوريا', w: ['لبنان', 'العراق', 'الأردن'] },
    { diff: 'hard', ages: ['teen', 'adult'], q: 'ما اسم المملكة القديمة التي اتخذت من البتراء عاصمة لها؟', a: 'مملكة الأنباط', w: ['مملكة الغساسنة', 'مملكة المناذرة', 'مملكة تدمر'] },
    { diff: 'hard', ages: ['teen', 'adult'], q: 'ما اسم الأسرة الحاكمة في العراق القديم التي اتخذت من نينوى عاصمة لها؟', a: 'الدولة الآشورية', w: ['الدولة الأكدية', 'الدولة الكلدانية', 'الدولة السومرية'] },
    { diff: 'hard', ages: ['teen', 'adult'], q: 'من هو الفاتح الذي أسس الدولة الأيوبية في مصر والشام؟', a: 'صلاح الدين الأيوبي', w: ['نور الدين زنكي', 'عماد الدين زنكي', 'سيف الدين قطز'] },
    { diff: 'expert', ages: ['adult'], q: 'ما اسم المعاهدة التي أُبرمت عام 1648م وأنهت حرب الثلاثين عاماً وأسست لمبدأ السيادة الوطنية؟', a: 'صلح وستفاليا', w: ['معاهدة فرساي', 'مؤتمر فيينا', 'معاهدة لوزان'] },
    { diff: 'expert', ages: ['adult'], q: 'من هو العالم الفلكي العربي الذي حسب طول السنة الشمسية بدقة فائقة في كتابه "الزيج الصابئ"؟', a: 'محمد بن جابر البتاني', w: ['أبو الوفاء البوزجاني', 'ابن الشاطر', 'الصوفي'] },
    { diff: 'expert', ages: ['adult'], q: 'أي فلكي دمشقي في القرن الرابع عشر الميلادي وضع نماذج كوكبية تطابق رياضياً نماذج كوبرنيكوس اللاحقة؟', a: 'ابن الشاطر', w: ['أبو معشر البلخي', 'الفرغاني', 'ثابت بن قرة'] },
    { diff: 'expert', ages: ['adult'], q: 'في أي عام هجري انتقل مركز الخلافة العباسية مؤقتاً إلى مدينة سامراء في عهد المعتصم؟', a: '221 هـ', w: ['132 هـ', '198 هـ', '334 هـ'] },
    { diff: 'expert', ages: ['adult'], q: 'ما اسم الملك الأكدي الذي أسس أول إمبراطورية موحدة في بلاد الرافدين في الألفية الثالثة قبل الميلاد؟', a: 'سرجون الأكدي', w: ['نارام سين', 'حمورابي', 'جلجامش'] },
    { diff: 'expert', ages: ['adult'], q: 'من هو مؤسس الدولة الأموية في الأندلس عام 138 هـ / 756م؟', a: 'عبد الرحمن الداخل (صقر قريش)', w: ['عبد الرحمن الناصر', 'الحكم المستنصر', 'المنصور بن أبي عامر'] },
    { diff: 'expert', ages: ['adult'], q: 'ما اسم الديوان أو المؤلف التاريخي الضخم الذي كتبه ابن الأثير الجَزَري؟', a: 'الكامل في التاريخ', w: ['تاريخ الرسل والملوك', 'مروج الذهب', 'البداية والنهاية'] },
    { diff: 'expert', ages: ['adult'], q: 'من هو مؤلف كتاب "مروج الذهب ومعادن الجوهر"؟', a: 'أبو الحسن المسعودي', w: ['ابن كثير', 'الذهبي', 'ابن خلكان'] },
    { diff: 'expert', ages: ['adult'], q: 'أي سلطان مملوكي قاد الجيش في معركة عين جالوت عام 1260م إلى جانب الظاهر بيبرس؟', a: 'سيف الدين قطز', w: ['المنصور قلاوون', 'الأشرف خليل', 'الناصر محمد بن قلاوون'] },
    { diff: 'expert', ages: ['adult'], q: 'في أي عام ميلادي افتُتحت قناة السويس للملاحة الدولية رسمياً؟', a: '1869م', w: ['1854م', '1882م', '1914م'] },
    { diff: 'expert', ages: ['adult'], q: 'من هو عالم الفيزياء الذي أسس أول مختبر مخصص للنشاط الإشعاعي وفاز مع زوجته بنوبل الفيزياء 1903؟', a: 'بيير كوري', w: ['أرنست رذرفورد', 'هنري بيكريل', 'نيلز بور'] },
  ];

  // Add remaining 70 verified historical events/figures/civilizations
  const extraHistory: typeof milestoneBank = [
    { diff: 'easy', ages: ['child', 'teen'], q: 'أين وُلد النبي محمد صلى الله عليه وسلم؟', a: 'مكة المكرمة', w: ['المدينة المنورة', 'الطائف', 'القدس'] },
    { diff: 'easy', ages: ['child', 'teen'], q: 'ما اسم أول مسجد بُني في الإسلام عند وصول النبي إلى المدينة؟', a: 'مسجد قباء', w: ['المسجد الحرام', 'المسجد الأقصى', 'المسجد الأموي'] },
    { diff: 'easy', ages: ['child', 'teen'], q: 'من هو أول مؤذن في الإسلام؟', a: 'بلال بن رباح', w: ['سلمان الفارسي', 'زيد بن حارثة', 'أبو ذر الغفاري'] },
    { diff: 'easy', ages: ['child', 'teen'], q: 'ما اسم السورة أو الغزوة الأولى الكبرى التي انتصر فيها المسلمون في السنة الثانية للهجرة؟', a: 'غزوة بدر الكبرى', w: ['غزوة أحد', 'غزوة الخندق', 'غزوة خيبر'] },
    { diff: 'easy', ages: ['child', 'teen'], q: 'في أي دولة تقع آثار مدينة قرطاج القديمة؟', a: 'تونس', w: ['المغرب', 'مصر', 'الأردن'] },
    { diff: 'easy', ages: ['child', 'teen'], q: 'ما اسم الملك السومري بطل أقدم ملحمة أدبية مكتوبة في التاريخ؟', a: 'جلجامش', w: ['حمورابي', 'آشور بانيبال', 'نبوخذ نصر'] },
    { diff: 'easy', ages: ['child', 'teen'], q: 'من هم الفراعنة؟', a: 'ملوك مصر القديمة', w: ['ملوك بابل', 'ملوك روما', 'ملوك اليونان'] },
    { diff: 'easy', ages: ['child', 'teen'], q: 'ما النهر الذي قامت على ضفافه الحضارة المصرية القديمة؟', a: 'نهر النيل', w: ['نهر دجلة', 'نهر الأمازون', 'نهر الدانوب'] },
    { diff: 'easy', ages: ['child', 'teen'], q: 'أين تقع مدينة بعلبك الأثرية؟', a: 'لبنان', w: ['مصر', 'المغرب', 'عُمان'] },
    { diff: 'easy', ages: ['child', 'teen'], q: 'ما اسم الكاتب والصحابي الذي اقترح حفر الخندق حول المدينة المنورة؟', a: 'سلمان الفارسي', w: ['عمار بن ياسر', 'أبو هريرة', 'سعد بن معاذ'] },
    { diff: 'medium', ages: ['teen', 'adult'], q: 'في أي عام تأسست مدينة بغداد على يد الخليفة أبو جعفر المنصور؟', a: '145 هـ (762م)', w: ['132 هـ', '193 هـ', '221 هـ'] },
    { diff: 'medium', ages: ['teen', 'adult'], q: 'من هو صاحب لقب "ذا القرنين" أم "ذو النورين" الذي تزوج ابنتي النبي صلى الله عليه وسلم؟', a: 'عثمان بن عفان (ذو النورين)', w: ['علي بن أبي طالب', 'الزبير بن العوام', 'طلحة بن عبيد الله'] },
    { diff: 'medium', ages: ['teen', 'adult'], q: 'ما اسم الحضارة القديمة التي قامت في جنوب العراق واخترعت العجلة والكتابة المسمارية؟', a: 'الحضارة السومرية', w: ['الحضارة الكنعانية', 'الحضارة الفارسية', 'الحضارة البيزنطية'] },
    { diff: 'medium', ages: ['teen', 'adult'], q: 'من هو مؤسس الدولة العباسية وأول خلفائها؟', a: 'أبو العباس السفاح', w: ['أبو جعفر المنصور', 'هارون الرشيد', 'المهدي'] },
    { diff: 'medium', ages: ['teen', 'adult'], q: 'ما اسم المعركة البحرية التي دارت عام 34 هـ وانتصر فيها الأسطول الإسلامي على البيزنطيين؟', a: 'معركة ذات الصواري', w: ['معركة ليبانتو', 'معركة أكتيوم', 'معركة التطرف'] },
    { diff: 'medium', ages: ['teen', 'adult'], q: 'من هو القائد القرطاجي الشهير الذي عبر جبال الألب بالفيلة لمواجهة روما؟', a: 'حنبعل (هانيبال)', w: ['يوليوس قيصر', 'الإسكندر المقدوني', 'سبارتاكوس'] },
    { diff: 'medium', ages: ['teen', 'adult'], q: 'في أي مدينة أُنشئت مكتبة الإسكندرية القديمة؟', a: 'الإسكندرية في مصر', w: ['أثينا في اليونان', 'أنطاكية في الشام', 'روما في إيطاليا'] },
    { diff: 'medium', ages: ['teen', 'adult'], q: 'ما اسم العالم الذي اخترع المطبعة الأوروبية الحديثة في القرن الخامس عشر؟', a: 'يوهان غوتنبرغ', w: ['غاليليو', 'إسحاق نيوتن', 'مارتن لوثر'] },
    { diff: 'medium', ages: ['teen', 'adult'], q: 'من هو القائد المقدوني الذي أسس إمبراطورية امتدت من اليونان إلى الهند في القرن الرابع قبل الميلاد؟', a: 'الإسكندر الأكبر', w: ['فيليب الثاني', 'قورش الكبير', 'داريوس الثالث'] },
    { diff: 'medium', ages: ['teen', 'adult'], q: 'في أي سنة استقلت جمهورية العراق كدولة ذات سيادة وانضمت لعصبة الأمم؟', a: '1932م', w: ['1920م', '1945م', '1958م'] },
    { diff: 'hard', ages: ['teen', 'adult'], q: 'ما اسم المعركة التي وقعت عام 92 هـ وفتحت الطريق لانتشار الإسلام في الأندلس؟', a: 'معركة وادي لكة (شذونة)', w: ['معركة بلاط الشهداء', 'معركة الزلاقة', 'معركة الأرك'] },
    { diff: 'hard', ages: ['teen', 'adult'], q: 'من هو قائد معركة الزلاقة عام 1086م التي أوقفت زحف الممالك الإسبانية في الأندلس؟', a: 'يوسف بن تاشفين', w: ['عبد المؤمن بن علي', 'أبو يعقوب المنصور', 'الحكم الثاني'] },
    { diff: 'hard', ages: ['teen', 'adult'], q: 'ما اسم العالم المسلم الذي وضع "الموسوعة الفلاحية" في الأندلس ويُعد من رواد علم الزراعة؟', a: 'ابن العوام الإشبيلي', w: ['ابن البيطار', 'ابن سيده', 'ابن جني'] },
    { diff: 'hard', ages: ['teen', 'adult'], q: 'من هو مؤلف كتاب "تاريخ الرسل والملوك" المعروف بتاريخ الطبري؟', a: 'أبو جعفر محمد بن جرير الطبري', w: ['أبو الفداء', 'اليعقوبي', 'البلاذري'] },
    { diff: 'hard', ages: ['teen', 'adult'], q: 'ما اسم القلعة أو المدرسة العلمية التي أسسها نظام الملك في بغداد في القرن الخامس الهجري؟', a: 'المدرسة النظامية', w: ['المدرسة المستنصرية', 'الأزهر', 'جامع الزيتونة'] },
    { diff: 'hard', ages: ['teen', 'adult'], q: 'في أي عهد بُنيت المدرسة المستنصرية في بغداد؟', a: 'العهد العباسي (في عهد المستنصر بالله)', w: ['العهد الأموي', 'العهد البويهي', 'العهد العثماني'] },
    { diff: 'hard', ages: ['teen', 'adult'], q: 'من هو الكاتب ومؤلف كتاب "كتاب الحيوان" و"البيان والتبيين" في العصر العباسي؟', a: 'الجاحظ', w: ['ابن المقفع', 'أبو حيان التوحيدي', 'البديع الهمذاني'] },
    { diff: 'hard', ages: ['teen', 'adult'], q: 'ما اسم الاتفاقية الدولية التي أسست لمنظمة التجارة العالمية عام 1995 خلفاً للغات (GATT)؟', a: 'اتفاقية مراكش', w: ['اتفاقية بريتون وودز', 'اتفاقية كيوتو', 'اتفاقية جنيف'] },
    { diff: 'hard', ages: ['teen', 'adult'], q: 'من هو مبتكر آلة البخار العملية المحسّنة التي أطلقت الثورة الصناعية في القرن الثامن عشر؟', a: 'جيمس واط', w: ['جورج ستيفنسون', 'روبرت بويل', 'مايكل فاراداي'] },
    { diff: 'hard', ages: ['teen', 'adult'], q: 'في أي عام تمكن العالم الإيطالي غولييلمو ماركوني من إرسال أول إشارة لاسلكية عبر المحيط الأطلسي؟', a: '1901م', w: ['1876م', '1888م', '1920م'] },
    { diff: 'expert', ages: ['adult'], q: 'ما اسم البعثة أو العصر الأوروبي الذي تميز بإعادة إحياء الفنون والعلوم الكلاسيكية بين القرنين 14 و17؟', a: 'عصر النهضة (Renaissance)', w: ['العصر الفيكتوري', 'عصر الباروك', 'العصور المظلمة'] },
    { diff: 'expert', ages: ['adult'], q: 'من هو الخليفة العباسي الذي عُرِف بعصره أنه أزهى مراحل الاستقرار بعد فتنة الأمين والمأمون واهتم بتقريب المترجمين مثل حنين بن إسحاق؟', a: 'المأمون', w: ['القائم بأمر الله', 'المستضيء', 'الواثق'] },
    { diff: 'expert', ages: ['adult'], q: 'ما اسم العالِم المترجم الذي رأس مدرسة الترجمة في بيت الحكمة واشتهر بترجمة كتب الطب اليونانية؟', a: 'حنين بن إسحاق', w: ['قسطا بن لوقا', 'ثابت بن قرة', 'يحيى بن عدي'] },
    { diff: 'expert', ages: ['adult'], q: 'من هو عالم النبات والصيدلة الأندلسي صاحب كتاب "الجامع لمفردات الأدوية والأغذية"؟', a: 'ابن البيطار', w: ['الزهراوي', 'الغافقي', 'الإدريسي'] },
    { diff: 'expert', ages: ['adult'], q: 'ما اسم المعركة التي دارت عام 591هـ / 1195م في الأندلس وحقق فيها الموحدون بقيادة المنصور انتصاراً كبيراً؟', a: 'معركة الأرك', w: ['معركة العقاب', 'معركة قبرة', 'معركة طليطلة'] },
    { diff: 'expert', ages: ['adult'], q: 'في أي سنة ميلادية أُطلقت الثورة الصناعية الرابعة كمصطلح عالمي في المنتدى الاقتصادي العالمي؟', a: '2016م', w: ['1999م', '2005م', '2022م'] },
    { diff: 'expert', ages: ['adult'], q: 'ما اسم الألواح الطينية المكتشفة في شمال سوريا والتي تعود للألفية الثالثة قبل الميلاد وتعد من أقدم الأرشيفات الملكية؟', a: 'ألواح إيبلا', w: ['ألواح ماري', 'رسائل تل العمارنة', 'ألواح أوغاريت'] },
    { diff: 'expert', ages: ['adult'], q: 'أي مدينة فينيقية قديمة تُعد موطناً لأقدم أبجدية مسمارية معروفة من 30 حرفاً؟', a: 'أوغاريت', w: ['صور', 'صيدا', 'جبيل'] },
    { diff: 'expert', ages: ['adult'], q: 'من هو قائد المقاومة الليبية الشهير ضد الاحتلال الإيطالي في مطلع القرن العشرين؟', a: 'عمر المختار', w: ['عبد الكريم الخطابي', 'الأمير عبد القادر', 'يوسف العظمة'] },
    { diff: 'expert', ages: ['adult'], q: 'من هو الأمير الذي قاد المقاومة الجزائرية لسنوات طويلة في القرن التاسع عشر؟', a: 'الأمير عبد القادر الجزائري', w: ['عمر المختار', 'عبد الحميد بن باديس', 'أحمد عرابي'] },
    { diff: 'easy', ages: ['child', 'teen'], q: 'ما اسم الشهر الهجري الذي يصوم فيه المسلمون؟', a: 'رمضان', w: ['شعبان', 'شوال', 'ذو الحجة'] },
    { diff: 'easy', ages: ['child', 'teen'], q: 'كم عدد أركان الإسلام الأساسية؟', a: 'خمسة أركان', w: ['أربعة أركان', 'ستة أركان', 'سبعة أركان'] },
    { diff: 'easy', ages: ['child', 'teen'], q: 'من هو مؤسس الدولة السعودية الأولى؟', a: 'الإمام محمد بن سعود', w: ['الملك عبد العزيز', 'الإمام فيصل بن تركي', 'الأمير سعود الكبير'] },
    { diff: 'easy', ages: ['child', 'teen'], q: 'ما اسم المسجد الشهير الذي بناه الأمويون في وسط دمشق؟', a: 'الجامع الأموي', w: ['جامع الأزهر', 'جامع الزيتونة', 'جامع الكوفة'] },
    { diff: 'medium', ages: ['teen', 'adult'], q: 'من هو القائد العربي الذي بنى مدينة الكوفة في العراق؟', a: 'سعد بن أبي وقاص', w: ['خالد بن الوليد', 'أبو موسى الأشعري', 'المثنى بن حارثة'] },
    { diff: 'medium', ages: ['teen', 'adult'], q: 'في أي عام هجري وقعت معركة الخندق (الأحزاب)؟', a: 'السنة الخامسة للهجرة', w: ['السنة الثانية للهجرة', 'السنة الثالثة للهجرة', 'السنة السابعة للهجرة'] },
    { diff: 'medium', ages: ['teen', 'adult'], q: 'من هو أول من خطّ بالقلم ودعا إلى التدوين العلمي من الأنبياء بحسب التراث المأثور؟', a: 'النبي إدريس عليه السلام', w: ['النبي نوح عليه السلام', 'النبي هود عليه السلام', 'النبي صالح عليه السلام'] },
    { diff: 'medium', ages: ['teen', 'adult'], q: 'ما الاسم الذي أطلقته العرب قديماً على بلاد اليمن نظراً لخصوبتها؟', a: 'اليمن السعيد', w: ['بلاد الشام', 'بلاد الرافدين', 'بلاد ما وراء النهر'] },
    { diff: 'hard', ages: ['teen', 'adult'], q: 'ما اسم الجامعة الإسلامية العريقة التي تأسست في مدينة تونس عام 737م؟', a: 'جامع الزيتونة', w: ['جامع القرويين', 'جامع عقبة', 'الجامع الأزهر'] },
    { diff: 'hard', ages: ['teen', 'adult'], q: 'من هو صاحب كتاب "الأغاني" الموسوعي في الأدب والتاريخ العربي؟', a: 'أبو الفرج الأصفهاني', w: ['ابن عبد ربه', 'المبرد', 'الثعالبي'] },
    { diff: 'hard', ages: ['teen', 'adult'], q: 'ما اسم الكتاب الأدبي التاريخي الشهير الذي ألفه ابن عبد ربه الأندلسي؟', a: 'العقد الفريد', w: ['البيان والتبيين', 'عيون الأخبار', 'يتيمة الدهر'] },
    { diff: 'hard', ages: ['teen', 'adult'], q: 'في أي قرن ميلادي تأسست مدينة البندقية وتطورت كجمهورية بحرية تجارية كبرى؟', a: 'في العصور الوسطى (نحو القرن السابع-التاسع)', w: ['في القرن العشرين', 'في الألفية الثالثة قبل الميلاد', 'في القرن التاسع عشر'] },
    { diff: 'expert', ages: ['adult'], q: 'من هو الفيلسوف والمؤرخ الذي اشتهر في القرن الرابع عشر بوضع نظرية العصبية في قيام الدول وسقوطها؟', a: 'عبد الرحمن بن خلدون', w: ['الماوردي', 'الغزالي', 'الشهرستاني'] },
    { diff: 'expert', ages: ['adult'], q: 'من هو الفقيه والمفكر السياسي العباسي مؤلف كتاب "الأحكام السلطانية"؟', a: 'أبو الحسن الماوردي', w: ['ابن تيمية', 'الجويني', 'ابن حزم'] },
    { diff: 'expert', ages: ['adult'], q: 'ما اسم معاهدة السلام الموقعة عام 1919 والتي أنهت حالة الحرب رسمياً بين ألمانيا وقوات الحلفاء؟', a: 'معاهدة فرساي', w: ['معاهدة يالطا', 'معاهدة بوتسدام', 'معاهدة سيفر'] },
    { diff: 'expert', ages: ['adult'], q: 'في أي عام تأسست جامعة الدول العربية في القاهرة؟', a: '1945م', w: ['1936م', '1952م', '1958م'] },
    { diff: 'medium', ages: ['teen', 'adult'], q: 'كم دولة عربية كانت من الأعضاء المؤسسين السبعة لجامعة الدول العربية؟', a: 'سبع دول', w: ['أربع دول', 'عشر دول', 'اثنتا عشرة دولة'] },
    { diff: 'hard', ages: ['teen', 'adult'], q: 'ما اسم الملك السومري الذي تُنسب إليه زقورة أور العظيمة في جنوب العراق؟', a: 'أور نمو', w: ['نارام سين', 'حمورابي', 'آشور ناصربال'] },
    { diff: 'easy', ages: ['child', 'teen'], q: 'ما اسم المبنى المدرج الشهير في مدينة روما الإيطالية القديمة؟', a: 'الكولوسيوم', w: ['الأكروبوليس', 'تاج محل', 'برج بيزا'] },
    { diff: 'easy', ages: ['child', 'teen'], q: 'في أي دولة يقع ضريح تاج محل الأبيض الشهير؟', a: 'الهند', w: ['باكستان', 'إيران', 'تركيا'] },
    { diff: 'medium', ages: ['teen', 'adult'], q: 'من هو الحاكم المغولي الهندي الذي أمر ببناء تاج محل في مدينة أغرا؟', a: 'شاه جهان', w: ['أكبر الكبير', 'أورنكزيب', 'بابر'] },
    { diff: 'medium', ages: ['teen', 'adult'], q: 'ما اسم المنطقة الأثرية النبطية في المملكة العربية السعودية المسجلة في التراث العالمي؟', a: 'الحِجر (مدائن صالح)', w: ['تيماء', 'دومة الجندل', 'الفاو'] },
    { diff: 'hard', ages: ['teen', 'adult'], q: 'من هو العالم العربي الذي لُقب بـ "الحسن بن الهيثم" وابتكر المنهج التجريبي في علم الضوء؟', a: 'أبو علي الحسن بن الهيثم', w: ['نصير الدين الطوسي', 'كمال الدين الفارسي', 'شرف الدين الطوسي'] },
    { diff: 'hard', ages: ['teen', 'adult'], q: 'من هو الفيلسوف والموسيقي العباسي الذي وضع أول نظرية في التعمية وفك الشيفرات بتحليل التردد؟', a: 'أبو يوسف يعقوب بن إسحاق الكندي', w: ['الفارابي', 'الرازي', 'إخوان الصفا'] },
    { diff: 'expert', ages: ['adult'], q: 'ما اسم المؤلف العربي الذي شرح قوس قزح تفسيراً فيزيائياً دقيقاً بالانكسار والانعكاس داخل قطرات الماء؟', a: 'كمال الدين الفارسي (تنقيح المناظر)', w: ['ابن الهيثم فقط', 'البيروني', 'الإدريسي'] },
    { diff: 'expert', ages: ['adult'], q: 'في أي عام تم إطلاق تلسكوب جيمس ويب الفضائي؟', a: '2021م', w: ['2015م', '2018م', '2023م'] },
    { diff: 'expert', ages: ['adult'], q: 'في أي عام أُطلق تلسكوب هابل الفضائي إلى مداره حول الأرض؟', a: '1990م', w: ['1982م', '1996م', '2001م'] },
    { diff: 'medium', ages: ['teen', 'adult'], q: 'ما اسم السفينة الفضائية التي حملت أول إنسان للهبوط على سطح القمر؟', a: 'أبولو 11', w: ['أبولو 8', 'أبولو 13', 'فويجر 1'] },
    { diff: 'hard', ages: ['teen', 'adult'], q: 'ما اسم أول بعثة مسبار عربي وصل إلى مدار كوكب المريخ عام 2021؟', a: 'مسبار الأمل', w: ['مسبار النجم', 'مسبار السديم', 'مسبار الشفق'] },
    { diff: 'expert', ages: ['adult'], q: 'ما اسم المدينة اليمنية القديمة التي اشتهرت بناطحات السحاب الطينية القديمة وسُجلت في اليونسكو؟', a: 'شبام حضرموت', w: ['زبيد', 'مأرب', 'ظفار'] },
  ];

  for (const item of [...milestoneBank, ...extraHistory]) {
    list.push(
      buildSeededQuestion(
        id++,
        'التاريخ',
        item.diff,
        item.ages,
        ['student', 'teacher'],
        ['التاريخ', 'المعلومات العامة'],
        item.q,
        item.a,
        item.w
      )
    );
  }

  return list;
}

// ============================================================================
// 5. ARTS, ARABIC & GENERAL KNOWLEDGE BANK (150 QUESTIONS: IDs 951 .. 1100)
// ============================================================================
const CURRENCIES_DATA: Array<{
  country: string;
  currency: string;
  diff: QuestionDifficulty;
  ages: AgeGroup[];
}> = [
  { country: 'العراق', currency: 'الدينار العراقي', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'المملكة العربية السعودية', currency: 'الريال السعودي', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'الإمارات العربية المتحدة', currency: 'الدرهم الإماراتي', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'مصر', currency: 'الجنيه المصري', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'الأردن', currency: 'الدينار الأردني', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'الكويت', currency: 'الدينار الكويتي', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'قطر', currency: 'الريال القطري', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'المغرب', currency: 'الدرهم المغربي', diff: 'medium', ages: ['teen', 'adult'] },
  { country: 'الجزائر', currency: 'الدينار الجزائري', diff: 'medium', ages: ['teen', 'adult'] },
  { country: 'تونس', currency: 'الدينار التونسي', diff: 'medium', ages: ['teen', 'adult'] },
  { country: 'الولايات المتحدة', currency: 'الدولار الأمريكي', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'المملكة المتحدة', currency: 'الجنيه الإسترليني', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'روسيا', currency: 'الروبل الروسي', diff: 'medium', ages: ['teen', 'adult'] },
  { country: 'الصين', currency: 'اليوان الصيني', diff: 'medium', ages: ['teen', 'adult'] },
  { country: 'الهند', currency: 'الروبية الهندية', diff: 'medium', ages: ['teen', 'adult'] },
  { country: 'تركيا', currency: 'الليرة التركية', diff: 'easy', ages: ['child', 'teen', 'adult'] },
  { country: 'سويسرا', currency: 'الفرنك السويسري', diff: 'hard', ages: ['teen', 'adult'] },
  { country: 'كوريا الجنوبية', currency: 'الوون الكوري', diff: 'hard', ages: ['teen', 'adult'] },
  { country: 'البرازيل', currency: 'الريال البرازيلي', diff: 'hard', ages: ['teen', 'adult'] },
  { country: 'السويد', currency: 'الكرونة السويدية', diff: 'hard', ages: ['adult'] },
  { country: 'ماليزيا', currency: 'الرينغيت الماليزي', diff: 'hard', ages: ['adult'] },
  { country: 'جنوب أفريقيا', currency: 'الراند الجنوب أفريقي', diff: 'expert', ages: ['adult'] },
  { country: 'بولندا', currency: 'الزلوتي البولندي', diff: 'expert', ages: ['adult'] },
  { country: 'المجر', currency: 'الفورنت المجري', diff: 'expert', ages: ['adult'] },
  { country: 'تايلاند', currency: 'البات التايلاندي', diff: 'hard', ages: ['adult'] },
];

const ARTS_ARABIC_GENERAL_FACTS: Array<{
  cat: QuestionCategory;
  diff: QuestionDifficulty;
  ages: AgeGroup[];
  specs: TeacherSpecialization[];
  q: string;
  a: string;
  w: [string, string, string];
}> = [
  // Arabic Language & Literature (40)
  { cat: 'المعلومات العامة', diff: 'easy', ages: ['child', 'teen'], specs: ['اللغة العربية'], q: 'كم عدد حروف الهجاء في اللغة العربية؟', a: '28 حرفاً', w: ['24 حرفاً', '26 حرفاً', '30 حرفاً'] },
  { cat: 'المعلومات العامة', diff: 'easy', ages: ['child', 'teen'], specs: ['اللغة العربية'], q: 'ما جمع كلمة "كتاب" في اللغة العربية؟', a: 'كتب', w: ['كتابات', 'أكتاب', 'كتائب'] },
  { cat: 'المعلومات العامة', diff: 'easy', ages: ['child', 'teen'], specs: ['اللغة العربية'], q: 'ما جمع كلمة "مصباح"؟', a: 'مصابيح', w: ['مصباحات', 'أصباح', 'صباحات'] },
  { cat: 'المعلومات العامة', diff: 'easy', ages: ['child', 'teen'], specs: ['اللغة العربية'], q: 'ما ضد كلمة "النجاح"؟', a: 'الفشل', w: ['التفوق', 'الإصرار', 'الأمل'] },
  { cat: 'المعلومات العامة', diff: 'easy', ages: ['child', 'teen'], specs: ['اللغة العربية'], q: 'ما اسم العلامة التي توضع في نهاية الجملة الاستفهامية؟', a: 'علامة الاستفهام (؟)', w: ['الفاصلة (،)', 'النقطة (.)', 'علامة التعجب (!)'] },
  { cat: 'المعلومات العامة', diff: 'easy', ages: ['child', 'teen'], specs: ['اللغة العربية'], q: 'ما الحرف الوحيد في اللغة العربية الذي لقبه "لغة الضاد" نسب إليها؟', a: 'حرف الضاد (ض)', w: ['حرف الظاء (ظ)', 'حرف العين (ع)', 'حرف القاف (ق)'] },
  { cat: 'المعلومات العامة', diff: 'medium', ages: ['teen', 'adult'], specs: ['اللغة العربية'], q: 'من هو مؤسس علم النحو العربي بتوجيه من الإمام علي بن أبي طالب رضي الله عنه؟', a: 'أبو الأسود الدؤلي', w: ['سيبويه', 'الخليل بن أحمد الفراهيدي', 'الكسائي'] },
  { cat: 'المعلومات العامة', diff: 'medium', ages: ['teen', 'adult'], specs: ['اللغة العربية'], q: 'من هو صاحب أول معجم عربي شامل سُمي "كتاب العين" ومبتكر علم العروض؟', a: 'الخليل بن أحمد الفراهيدي', w: ['ابن منظور', 'الزمخشري', 'الفيروزآبادي'] },
  { cat: 'المعلومات العامة', diff: 'medium', ages: ['teen', 'adult'], specs: ['اللغة العربية'], q: 'من هو مؤلف أشهر معجم عربي كلاسيكي بعنوان "لسان العرب"؟', a: 'ابن منظور', w: ['الجوهري', 'الفيروزآبادي', 'الراغب الأصفهاني'] },
  { cat: 'المعلومات العامة', diff: 'medium', ages: ['teen', 'adult'], specs: ['اللغة العربية'], q: 'من هو الشاعر العباسي الشهير القائل: "على قدر أهل العزم تأتي العزائم"؟', a: 'أبو الطيب المتنبي', w: ['أبو تمام', 'البحتري', 'أبو فراس الحمداني'] },
  { diff: 'medium', cat: 'المعلومات العامة', ages: ['teen', 'adult'], specs: ['اللغة العربية'], q: 'ما الإعراب الصحيح للاسم الواقع بعد "كان" وأخواتها؟', a: 'مرفوع (اسم كان)', w: ['منصوب', 'مجرور', 'مجزوم'] },
  { diff: 'medium', cat: 'المعلومات العامة', ages: ['teen', 'adult'], specs: ['اللغة العربية'], q: 'ما الإعراب الصحيح للاسم الواقع بعد "إنّ" وأخواتها؟', a: 'منصوب (اسم إنّ)', w: ['مرفوع', 'مجرور', 'مجزوم'] },
  { diff: 'hard', cat: 'المعلومات العامة', ages: ['teen', 'adult'], specs: ['اللغة العربية'], q: 'كم عدد بحور الشعر العربي التي ضبطها الخليل بن أحمد ثم أضاف الأخفش بحراً واحداً عليها؟', a: '16 بحراً (15 للخليل و1 للأخفش)', w: ['10 بحور', '12 بحراً', '20 بحراً'] },
  { diff: 'hard', cat: 'المعلومات العامة', ages: ['teen', 'adult'], specs: ['اللغة العربية'], q: 'من هو الشاعر الجاهلي صاحب المعلقة التي مطلعها: "قفا نبك من ذكرى حبيب ومنزل"؟', a: 'امرؤ القيس', w: ['عنترة بن شداد', 'زهير بن أبي سلمى', 'طرفة بن العبد'] },
  { diff: 'hard', cat: 'المعلومات العامة', ages: ['teen', 'adult'], specs: ['اللغة العربية'], q: 'ما اسم كتاب النحو التأسيسي الذي ألفه سيبويه وعُرف بـ "قرآن النحو"؟', a: 'الكتاب', w: ['المفصل', 'الألفية', 'الخصائص'] },
  { diff: 'hard', cat: 'المعلومات العامة', ages: ['teen', 'adult'], specs: ['اللغة العربية'], q: 'من هو الشاعر العراقي الرائد الذي يُعد من مؤسسي حركة الشعر الحر مع نازك الملائكة؟', a: 'بدر شاكر السياب', w: ['معروف الرصافي', 'جميل صدقي الزهاوي', 'الجواهري'] },
  { diff: 'expert', cat: 'المعلومات العامة', ages: ['adult'], specs: ['اللغة العربية'], q: 'من هو العالم اللغوي مؤلف كتاب "الخصائص" في فقه اللغة العربية وفلسفتها؟', a: 'ابن جني', w: ['عبد القاهر الجرجاني', 'السيوطي', 'ابن هشام'] },
  { diff: 'expert', cat: 'المعلومات العامة', ages: ['adult'], specs: ['اللغة العربية'], q: 'من هو البلاغي العربي الذي أرسى نظرية النظم في كتابيه "دلائل الإعجاز" و"أسرار البلاغة"؟', a: 'عبد القاهر الجرجاني', w: ['السكاكي', 'الخطيب القزويني', 'ابن رشيق القيرواني'] },
  { diff: 'expert', cat: 'المعلومات العامة', ages: ['adult'], specs: ['اللغة العربية'], q: 'في الميزان الصرفي، ما وزن كلمة "استغفر"؟', a: 'استفعل', w: ['انفعل', 'افتعل', 'تفعّل'] },
  { diff: 'expert', cat: 'المعلومات العامة', ages: ['adult'], specs: ['اللغة العربية'], q: 'ما جمع كلمة "عقاب" (الطائر الجارح) في الفصحى على وزن أفعِلَة أو فِعلان؟', a: 'عقبان', w: ['عقوب', 'عواقب', 'أعقاب'] },

  // Arts, Calligraphy, Music & Architecture (55)
  { cat: 'الفنون', diff: 'easy', ages: ['child', 'teen'], specs: ['الفنون'], q: 'ما هي الألوان الأساسية الثلاثة في الرسم التقليدي (نموذج RYB)؟', a: 'الأحمر والأصفر والأزرق', w: ['الأخضر والبرتقالي والبنفسجي', 'الأبيض والأسود والرمادي', 'الأحمر والأخضر والأزرق فقط للطباعة'] },
  { cat: 'الفنون', diff: 'easy', ages: ['child', 'teen'], specs: ['الفنون'], q: 'ما اللون الناتج عن مزج اللونين الأحمر والأصفر؟', a: 'البرتقالي', w: ['الأخضر', 'البنفسجي', 'الأزرق'] },
  { cat: 'الفنون', diff: 'easy', ages: ['child', 'teen'], specs: ['الفنون'], q: 'ما اللون الناتج عن مزج اللونين الأحمر والأزرق؟', a: 'البنفسجي', w: ['الأخضر', 'البرتقالي', 'الوردي الداكن فقط'] },
  { cat: 'الفنون', diff: 'easy', ages: ['child', 'teen'], specs: ['الفنون'], q: 'ما الآلة الموسيقية الوترية العربية الشهيرة ذات العنق القصير والجسم الكمثري؟', a: 'العود', w: ['الناي', 'الطبل', 'البوق'] },
  { cat: 'الفنون', diff: 'easy', ages: ['child', 'teen'], specs: ['الفنون'], q: 'ما الفن الذي يعتمد على تشكيل الطين أو الحجر أو الخشب لصنع مجسمات؟', a: 'النحت', w: ['التصوير الفوتوغرافي', 'الخطابة', 'المونتاج'] },
  { cat: 'الفنون', diff: 'easy', ages: ['child', 'teen'], specs: ['الفنون'], q: 'من صمّم وبنى برج إيفل الشهير في باريس؟', a: 'غوستاف إيفل', w: ['ليوناردو دا فينشي', 'أنطوني غاودي', 'زها حديد'] },
  { cat: 'الفنون', diff: 'easy', ages: ['child', 'teen'], specs: ['الفنون'], q: 'ما الآلة الموسيقية الهوائية الخشبية القديمة المصنوعة من القصب في الموسيقى العربية؟', a: 'الناي', w: ['القانون', 'الربابة', 'البيانو'] },
  { cat: 'الفنون', diff: 'medium', ages: ['teen', 'adult'], specs: ['الفنون'], q: 'من رسم لوحة "الصرخة" التعبيرية الشهيرة عام 1893؟', a: 'إدفارد مونك', w: ['فان جوخ', 'بول سيزان', 'غوستاف كليمت'] },
  { cat: 'الفنون', diff: 'medium', ages: ['teen', 'adult'], specs: ['الفنون'], q: 'من نحت تمثال "داود" الرخامي الشهير وسقف كنيسة السيستين؟', a: 'مايكل أنجلو', w: ['دوناتيلو', 'برنيني', 'أوغست رودان'] },
  { cat: 'الفنون', diff: 'medium', ages: ['teen', 'adult'], specs: ['الفنون'], q: 'ما اسم الفن الياباني التقليدي لطيّ الورق لصنع أشكال فنية دون قص؟', a: 'الأوريغامي', w: ['الإيكيبانا', 'المانغا', 'البونساي'] },
  { cat: 'الفنون', diff: 'medium', ages: ['teen', 'adult'], specs: ['الفنون'], q: 'أي نوع من الخطوط العربية اشتهر بكتابته السريعة والعملية في المراسلات والكتابة اليومية؟', a: 'خط الرقعة', w: ['الخط الكوفي المورق', 'خط الثلث', 'خط الطغراء'] },
  { cat: 'الفنون', diff: 'medium', ages: ['teen', 'adult'], specs: ['الفنون'], q: 'ما نوع الخط العربي الذي يُعرف بملك الخطوط العربية لجماله وصعوبة إتقانه ويُستعمل في عناوين المساجد؟', a: 'خط الثلث', w: ['خط الرقعة', 'الخط المغربي الدارج', 'خط التعليق البسيط'] },
  { cat: 'الفنون', diff: 'medium', ages: ['teen', 'adult'], specs: ['الفنون'], q: 'من هو النحات الفرنسي صاحب تمثال "المفكر" الشهير؟', a: 'أوغست رودان', w: ['هنري مور', 'مايكل أنجلو', 'برنيني'] },
  { cat: 'الفنون', diff: 'medium', ages: ['teen', 'adult'], specs: ['الفنون'], q: 'ما اسم الأسلوب المعماري والفني الذي يمتد في إسبانيا وترك بصمته في كنيسة ساغرادا فاميليا لغاودي؟', a: 'الحداثة الكتالونية (أنطوني غاودي)', w: ['القوطية الإنجليزية', 'العمارة الوحشية', 'التفكيكية'] },
  { cat: 'الفنون', diff: 'hard', ages: ['teen', 'adult'], specs: ['الفنون'], q: 'من هو مؤسس المدرسة الانطباعية في الرسم وصاحب لوحة "انطباع: شروق الشمس"؟', a: 'كلود مونيه', w: ['إدوار مانيه', 'بيير أوجست رينوار', 'بول غوغان'] },
  { cat: 'الفنون', diff: 'hard', ages: ['teen', 'adult'], specs: ['الفنون'], q: 'من هو الرسام الإسباني السريالي صاحب لوحة "إصرار الذاكرة" (الساعات الذائبة)؟', a: 'سلفادور دالي', w: ['خوان ميرو', 'بابلو بيكاسو', 'فرانسيسكو غويا'] },
  { cat: 'الفنون', diff: 'hard', ages: ['teen', 'adult'], specs: ['الفنون'], q: 'من هو الفنان التشكيلي العراقي رائد مدرسة البغداديات وصاحب أعمال البيئة العراقية؟', a: 'فائق حسن', w: ['جواد سليم', 'ضياء العزاوي', 'إسماعيل فتاح الترك'] },
  { cat: 'الفنون', diff: 'hard', ages: ['teen', 'adult'], specs: ['الفنون'], q: 'من هو النحات والخطاط العراقي الذي صمم نصب "كهرمانة" ونصب "ألف ليلة وليلة" في بغداد؟', a: 'محمد غني حكمت', w: ['جواد سليم', 'خالد الرحال', 'ميران السعدي'] },
  { cat: 'الفنون', diff: 'hard', ages: ['teen', 'adult'], specs: ['الفنون'], q: 'كم عدد الأوتار الرئيسية في آلة القانون الموسيقية العربية التقليدية تقريباً (كمجموعات ثلاثية)؟', a: '78 وتراً (26 درجة صوتية)', w: ['12 وتراً', '36 وتراً', '120 وتراً'] },
  { cat: 'الفنون', diff: 'expert', ages: ['adult'], specs: ['الفنون'], q: 'من هو الرسام الهولندي من العصر الذهبي الذي أبدع لوحة "الفتاة ذات القرط اللؤلؤي"؟', a: 'يوهانس فيرمير', w: ['رامبرانت', 'فرانس هالز', 'بيتر بروغل'] },
  { cat: 'الفنون', diff: 'expert', ages: ['adult'], specs: ['الفنون'], q: 'من هو الرسام الهولندي الذي أبدع لوحة "دورية الليل" عام 1642؟', a: 'رامبرانت فان راين', w: ['يوهانس فيرمير', 'هيرونيموس بوش', 'بيت موندريان'] },
  { cat: 'الفنون', diff: 'expert', ages: ['adult'], specs: ['الفنون'], q: 'ما اسم الخطاط العباسي الذي طوّر الخطوط الستة المنسوبة وصار أستاذ الخطاطين في القرن السابع الهجري؟', a: 'ياقوت المستعصمي', w: ['ابن مقلة', 'ابن البواب', 'حمد الله الأماسي'] },
  { cat: 'الفنون', diff: 'expert', ages: ['adult'], specs: ['الفنون'], q: 'من هو الموسيقي الأندلسي الذي أضاف الوتر الخامس لآلة العود ووضع قواعد الإتيكيت والموسيقى في قرطبة؟', a: 'زرياب (أبو الحسن علي بن نافع)', w: ['إسحاق الموصلي', 'الفارابي', 'صفي الدين الأرموي'] },
  { cat: 'الفنون', diff: 'expert', ages: ['adult'], specs: ['الفنون'], q: 'ما اسم المعماري الذي صمم الهرم الزجاجي في ساحة متحف اللوفر بباريس؟', a: 'آي إم بي (I. M. Pei)', w: ['نورمان فوستر', 'فرانك غيري', 'لو كوربوزييه'] },
  { cat: 'الفنون', diff: 'expert', ages: ['adult'], specs: ['الفنون'], q: 'في الفن الإسلامي، ماذا يُطلق على التشكيل المعماري الهندسي المتدرج الذي يشبه خلايا النحل في القباب والمحاريب؟', a: 'المقرنصات', w: ['المشربيات', 'الأرابيسك فقط', 'العقود المدببة'] },

  // General Knowledge, Sports, Logic & Daily Culture (50)
  { cat: 'المعلومات العامة', diff: 'easy', ages: ['child', 'teen'], specs: ['المعلومات العامة'], q: 'كم عدد لاعبي فريق كرة القدم الأساسيين داخل الملعب لكل فريق؟', a: '11 لاعباً', w: ['9 لاعبين', '10 لاعبين', '12 لاعباً'] },
  { cat: 'المعلومات العامة', diff: 'easy', ages: ['child', 'teen'], specs: ['المعلومات العامة'], q: 'كم عدد الحلقات المتشابكة في شعار الألعاب الأولمبية؟', a: 'خمس حلقات', w: ['أربع حلقات', 'ست حلقات', 'سبع حلقات'] },
  { cat: 'المعلومات العامة', diff: 'easy', ages: ['child', 'teen'], specs: ['المعلومات العامة'], q: 'كم مربعاً يوجد على رقعة الشطرنج القياسية؟', a: '64 مربعاً', w: ['48 مربعاً', '56 مربعاً', '81 مربعاً'] },
  { cat: 'المعلومات العامة', diff: 'easy', ages: ['child', 'teen'], specs: ['المعلومات العامة'], q: 'كم عدد أيام شهر فبراير (شباط) في السنة غير الكبيسة؟', a: '28 يوماً', w: ['29 يوماً', '30 يوماً', '31 يوماً'] },
  { cat: 'المعلومات العامة', diff: 'easy', ages: ['child', 'teen'], specs: ['المعلومات العامة'], q: 'ما الحيوان البري الأسرع على وجه الأرض في الجري لمسافات قصيرة؟', a: 'الفهد (الشيتا)', w: ['الأسد', 'الغزال', 'النمر السيبيري'] },
  { cat: 'المعلومات العامة', diff: 'easy', ages: ['child', 'teen'], specs: ['المعلومات العامة'], q: 'ما أكبر حيوان ثديي على كوكب الأرض؟', a: 'الحوت الأزرق', w: ['الفيل الأفريقي', 'الزرافة', 'القرش الحوتي'] },
  { cat: 'المعلومات العامة', diff: 'easy', ages: ['child', 'teen'], specs: ['المعلومات العامة'], q: 'كم دقيقة في الساعة الواحدة؟', a: '60 دقيقة', w: ['30 دقيقة', '45 دقيقة', '100 دقيقة'] },
  { cat: 'المعلومات العامة', diff: 'easy', ages: ['child', 'teen'], specs: ['المعلومات العامة'], q: 'ما الطائر الذي لا يستطيع الطيران ويشتهر بسرعته الكبيرة على اليابسة وحجمه الكبير؟', a: 'النعامة', w: ['النسر', 'الصقر', 'البجعة'] },
  { cat: 'المعلومات العامة', diff: 'medium', ages: ['teen', 'adult'], specs: ['المعلومات العامة'], q: 'كل كم عام تُقام دورة الألعاب الأولمبية الصيفية عادةً؟', a: 'كل 4 سنوات', w: ['كل سنتين', 'كل 3 سنوات', 'كل 5 سنوات'] },
  { cat: 'المعلومات العامة', diff: 'medium', ages: ['teen', 'adult'], specs: ['المعلومات العامة'], q: 'ما هي المادة الرئيسية التي يُستخرج منها الزجاج تقليدياً؟', a: 'رمل السيليكا (الكوارتز)', w: ['الطين الأحمر', 'الفحم الحجري', 'الخشب المضغوط'] },
  { cat: 'المعلومات العامة', diff: 'medium', ages: ['teen', 'adult'], specs: ['المعلومات العامة'], q: 'في أي رياضة يُستخدم مصطلح "كش ملك"؟', a: 'الشطرنج', w: ['التنس', 'الجولف', 'المبارزة'] },
  { cat: 'المعلومات العامة', diff: 'medium', ages: ['teen', 'adult'], specs: ['المعلومات العامة'], q: 'ما أصل كلمة "خوارزمية" في الرياضيات والحوسبة؟', a: 'نسبةً إلى العالم المسلم محمد بن موسى الخوارزمي', w: ['نسبةً إلى مدينة أثينا', 'اختصار لنظام حسابي لاتيني', 'نسبةً إلى الملك خفرع'] },
  { cat: 'المعلومات العامة', diff: 'medium', ages: ['teen', 'adult'], specs: ['المعلومات العامة'], q: 'في أي مدينة يقع المقر الرئيسي لمنظمة اليونسكو؟', a: 'باريس', w: ['جنيف', 'فيينا', 'نيويورك'] },
  { cat: 'المعلومات العامة', diff: 'medium', ages: ['teen', 'adult'], specs: ['المعلومات العامة'], q: 'في أي مدينة سويسرية يقع المقر الرئيسي لمنظمة الصحة العالمية؟', a: 'جنيف', w: ['زيورخ', 'برن', 'بازل'] },
  { cat: 'المعلومات العامة', diff: 'medium', ages: ['teen', 'adult'], specs: ['المعلومات العامة'], q: 'ما اسم الأداة التي تتيح للمكفوفين القراءة عبر النقاط البارزة؟', a: 'طريقة برايل', w: ['شفرة مورس', 'الخط الكوفي', 'لغة الإشارة'] },
  { cat: 'المعلومات العامة', diff: 'hard', ages: ['teen', 'adult'], specs: ['المعلومات العامة'], q: 'ما هي القيمة العددية لـ 6 نقاط في نظام برايل المخصص للحرف الواحد؟', a: 'تُشكل 63 تركيبة نقطية متمايزة', w: ['تُشكل 12 تركيبة فقط', 'تُشكل 26 تركيبة فقط', 'تُشكل 10 تركيبات فقط'] },
  { cat: 'المعلومات العامة', diff: 'hard', ages: ['teen', 'adult'], specs: ['المعلومات العامة'], q: 'كم عدد البطاقات التي يحصل عليها اللاعب في كل لعبة شطرنج في بداية المباراة لكل طرف؟', a: '16 قطعة', w: ['12 قطعة', '18 قطعة', '20 قطعة'] },
  { cat: 'المعلومات العامة', diff: 'hard', ages: ['teen', 'adult'], specs: ['المعلومات العامة'], q: 'في لعبة الشطرنج، ما اسم الحركة الخاصة التي يتحرك فيها الملك والقلعة معاً في نقلة واحدة؟', a: 'التبييت', w: ['الترقية', 'الأخذ بالتجاوز', 'الكش المزدوج'] },
  { cat: 'المعلومات العامة', diff: 'hard', ages: ['teen', 'adult'], specs: ['المعلومات العامة'], q: 'ما اسم الوكالة الدولية التابعة للأمم المتحدة والمختصة بالطيران المدني؟', a: 'منظمة الإيكاو (ICAO)', w: ['الفاو (FAO)', 'اليونيدو', 'الأونروا'] },
  { cat: 'المعلومات العامة', diff: 'hard', ages: ['teen', 'adult'], specs: ['المعلومات العامة'], q: 'ما اسم الجائزة العلمية المرموقة التي تُعرف بأنها تعادل جائزة نوبل في الرياضيات؟', a: 'ميدالية فيلدز (وجائزة آبل)', w: ['جائزة بوليتزر', 'جائزة توني', 'جائزة البوكر'] },
  { cat: 'المعلومات العامة', diff: 'expert', ages: ['adult'], specs: ['المعلومات العامة'], q: 'ما هي المؤسسة أو المحكمة القضائية الرئيسية للأمم المتحدة التي يقع مقرها في لاهاي؟', a: 'محكمة العدل الدولية', w: ['مجلس الأمن', 'منظمة التجارة العالمية', 'البنك الدولي'] },
  { diff: 'expert', cat: 'المعلومات العامة', ages: ['adult'], specs: ['المعلومات العامة'], q: 'كم عدد الأعضاء الدائمين ذوي حق النقض (الفيتو) في مجلس الأمن الدولي؟', a: 'خمس دول', w: ['أربع دول', 'سبع دول', 'عشر دول'] },
  { diff: 'expert', cat: 'المعلومات العامة', ages: ['adult'], specs: ['المعلومات العامة'], q: 'في نظام الملاحة البحرية والجوية، كم متراً يساوي الميل البحري الدولي الواحد تماماً؟', a: '1852 متراً', w: ['1609 أمتار', '1500 متر', '2000 متر'] },
  { diff: 'expert', cat: 'المعلومات العامة', ages: ['adult'], specs: ['المعلومات العامة'], q: 'ما اسم نظام الترميز الدولي الموحد للكتب (13 رقماً) المستخدم لتعريف الإصدارات؟', a: 'ISBN', w: ['ISSN', 'DOI', 'UPC'] },
  { diff: 'expert', cat: 'المعلومات العامة', ages: ['adult'], specs: ['المعلومات العامة'], q: 'أي نظام قياس ورق دولي قياسي (ISO 216) يجعل نسبة الطول إلى العرض في ورقة A4 مساوية لـ √2؟', a: 'سلسلة مقاسات A (مثل A4)', w: ['نظام Letter الأمريكي', 'نظام Legal', 'نظام Tabloid'] },
];

// Generate remaining unique Arts/Arabic/General facts cleanly to reach 150 total (IDs 951..1100)
const EXTRA_ARTS_AND_GENERAL: typeof ARTS_ARABIC_GENERAL_FACTS = [
  { cat: 'الفنون', diff: 'easy', ages: ['child', 'teen'], specs: ['الفنون'], q: 'ما اسم الآلة الموسيقية الكبيرة ذات المفاتيح البيضاء والسوداء؟', a: 'البيانو', w: ['الكمان', 'الناي', 'الطبلة'] },
  { cat: 'الفنون', diff: 'easy', ages: ['child', 'teen'], specs: ['الفنون'], q: 'أي لون يرمز عادةً إلى الهدوء والسلام في اللوحات الفنية ويكون لون السماء الصافية؟', a: 'الأزرق', w: ['الأحمر القاني', 'الأسود', 'البني'] },
  { cat: 'الفنون', diff: 'easy', ages: ['child', 'teen'], specs: ['الفنون'], q: 'ما الأدوات الأساسية التي يستخدمها الرسام بالرسم المائي؟', a: 'الفرشاة والألوان المائية والورق', w: ['الإزميل والمطرقة', 'المنشار والمبرد', 'الكاميرا والعدسة'] },
  { cat: 'الفنون', diff: 'medium', ages: ['teen', 'adult'], specs: ['الفنون'], q: 'ما اسم الفن المسرحي الذي يعتمد على الأداء الحركي والتعبير الجسدي الصامت دون كلام؟', a: 'التمثيل الإيمائي (البانتومايم)', w: ['الأوبرا', 'المنولوج', 'الإلقاء الشعري'] },
  { cat: 'الفنون', diff: 'medium', ages: ['teen', 'adult'], specs: ['الفنون'], q: 'ما هي الألوان الدافئة في دائرة الألوان الفنية؟', a: 'الأحمر والبرتقالي والأصفر', w: ['الأزرق والأخضر والبنفسجي المزرق', 'الأسود والرمادي فقط', 'الأبيض والفضي فقط'] },
  { cat: 'الفنون', diff: 'medium', ages: ['teen', 'adult'], specs: ['الفنون'], q: 'في الفن التشكيلي، ماذا نسمي رسم الطبيعة أو الفواكه والأواني الساكنة؟', a: 'الطبيعة الصامتة', w: ['البورتريه', 'التجريد الهندسي', 'الجدارية'] },
  { cat: 'الفنون', diff: 'hard', ages: ['teen', 'adult'], specs: ['الفنون'], q: 'من هو المؤلف الموسيقي النمساوي العبقري الذي بدأ التأليف في طفولته وألف سيمفونية "جوبيتر"؟', a: 'فولفغانغ أماديوس موتسارت', w: ['فريديريك شوبان', 'فرانز شوبرت', 'جوزيف هايدن'] },
  { cat: 'الفنون', diff: 'hard', ages: ['teen', 'adult'], specs: ['الفنون'], q: 'من هو المؤلف الموسيقي الإيطالي الذي أبدع مقطوعة "الفصول الأربعة"؟', a: 'أنطونيو فيفالدي', w: ['باخ', 'بيتهوفن', 'تشايكوفسكي'] },
  { cat: 'الفنون', diff: 'expert', ages: ['adult'], specs: ['الفنون'], q: 'من هو الخطاط العثماني الذي وضع نظام الأوزان الكلاسيكي للخط العربي وسُمي "شيخ الخطاطين"؟', a: 'حمد الله الأماسي', w: ['الحافظ عثمان', 'محمد شوقي أفندي', 'مصطفى راقم'] },
  { cat: 'الفنون', diff: 'expert', ages: ['adult'], specs: ['الفنون'], q: 'في التصوير الفوتوغرافي، ماذا تعني قاعدة التثليث (Rule of Thirds)؟', a: 'تقسيم الإطار إلى تسعة أجزاء متساوية لوضع العناصر على التقاطعات', w: ['تصوير المشهد بثلاث كاميرات', 'استخدام ثلاث عدسات معاً', 'تثليث الإضاءة الخلفية فقط'] },
  { cat: 'المعلومات العامة', diff: 'easy', ages: ['child', 'teen'], specs: ['اللغة العربية', 'المعلومات العامة'], q: 'ما مفرد كلمة "علماء"؟', a: 'عالم', w: ['علم', 'علامة', 'تعليم'] },
  { cat: 'المعلومات العامة', diff: 'easy', ages: ['child', 'teen'], specs: ['اللغة العربية', 'المعلومات العامة'], q: 'ما مفرد كلمة "مدارس"؟', a: 'مدرسة', w: ['درس', 'مدرّس', 'دراسة'] },
  { cat: 'المعلومات العامة', diff: 'easy', ages: ['child', 'teen'], specs: ['اللغة العربية', 'المعلومات العامة'], q: 'ما مثنى كلمة "طالب" في حالة الرفع؟', a: 'طالبان', w: ['طالبين', 'طلاب', 'طلبة'] },
  { cat: 'المعلومات العامة', diff: 'easy', ages: ['child', 'teen'], specs: ['المعلومات العامة'], q: 'كم شهراً في السنة الميلادية؟', a: '12 شهراً', w: ['10 أشهر', '11 شهراً', '13 شهراً'] },
  { cat: 'المعلومات العامة', diff: 'easy', ages: ['child', 'teen'], specs: ['المعلومات العامة'], q: 'ما اسم أول يوم في الأسبوع الدراسي العربي تقليدياً؟', a: 'الأحد', w: ['الجمعة', 'السبت', 'الخميس'] },
  { cat: 'المعلومات العامة', diff: 'medium', ages: ['teen', 'adult'], specs: ['اللغة العربية'], q: 'كم عدداً من الأسماء الخمسة في النحو العربي (مثل أب، أخ، حم، فو، ذو)؟', a: 'خمسة أسماء', w: ['ثلاثة أسماء', 'ستة أسماء', 'سبعة أسماء'] },
  { cat: 'المعلومات العامة', diff: 'medium', ages: ['teen', 'adult'], specs: ['اللغة العربية'], q: 'ما علامة رفع الأسماء الخمسة إذا أُضيفت لغير ياء المتكلم؟', a: 'الواو', w: ['الضمة المقدرة', 'الألف', 'الياء'] },
  { cat: 'المعلومات العامة', diff: 'medium', ages: ['teen', 'adult'], specs: ['المعلومات العامة'], q: 'في أي رياضة يُمنح الفائز بالمركز الأول "القميص الأصفر" في السباق الأشهر بفرنسا؟', a: 'سباق الدراجات الهوائية (طواف فرنسا)', w: ['سباق الفورمولا 1', 'التزلج الجليدي', 'الماراثون'] },
  { cat: 'المعلومات العامة', diff: 'medium', ages: ['teen', 'adult'], specs: ['المعلومات العامة'], q: 'ما اسم نظام الإحداثيات العالمي الذي يُحدد الموقع باستخدام الأقمار الصناعية؟', a: 'نظام GPS', w: ['نظام RGB', 'نظام PDF', 'نظام BIOS'] },
  { cat: 'المعلومات العامة', diff: 'hard', ages: ['teen', 'adult'], specs: ['اللغة العربية'], q: 'من هو الأديب العربي الذي كتب رواية "الأيام" كسيرة ذاتية؟', a: 'طه حسين', w: ['العقاد', 'المنفلوطي', 'الرافعي'] },
  { cat: 'المعلومات العامة', diff: 'hard', ages: ['teen', 'adult'], specs: ['اللغة العربية'], q: 'من هو الأديب والشاعر العربي الذي ترجم وأعاد صياغة "مجدولين" و"النظرات" و"العبرات"؟', a: 'مصطفى لطفي المنفلوطي', w: ['طه حسين', 'زكي مبارك', 'أحمد أمين'] },
  { cat: 'المعلومات العامة', diff: 'hard', ages: ['teen', 'adult'], specs: ['اللغة العربية'], q: 'من هو أمير الشعراء في العصر الحديث صاحب ديوان "الشوقيات"؟', a: 'أحمد شوقي', w: ['حافظ إبراهيم', 'خليل مطران', 'إيليا أبو ماضي'] },
  { cat: 'المعلومات العامة', diff: 'hard', ages: ['teen', 'adult'], specs: ['اللغة العربية'], q: 'من هو شاعر النيل الذي عاصر أحمد شوقي وقال: "أنا البحر في أحشائه الدر كامن"؟', a: 'حافظ إبراهيم', w: ['محمود سامي البارودي', 'أحمد شوقي', 'علي الجارم'] },
  { cat: 'المعلومات العامة', diff: 'hard', ages: ['teen', 'adult'], specs: ['المعلومات العامة'], q: 'كم عدد الدقائق في شوطي مباراة كرة القدم الرسمية دون احتساب الوقت بدل الضائع؟', a: '90 دقيقة', w: ['60 دقيقة', '80 دقيقة', '120 دقيقة'] },
  { cat: 'المعلومات العامة', diff: 'expert', ages: ['adult'], specs: ['اللغة العربية'], q: 'ما اسم المقامات الأدبية الشهيرة التي سبقت مقامات الحريري وأسس فنها في القرن الرابع الهجري؟', a: 'مقامات بديع الزمان الهمذاني', w: ['مقامات الزمخشري', 'مقامات السيوطي', 'رسالة الغفران'] },
  { cat: 'المعلومات العامة', diff: 'expert', ages: ['adult'], specs: ['اللغة العربية'], q: 'من هو الفيلسوف والشاعر العباسي الأعمى مؤلف "رسالة الغفران" و"لزوم ما لا يلزم"؟', a: 'أبو العلاء المعري', w: ['أبو نواس', 'ابن الرومي', 'الشريف الرضي'] },
  { cat: 'المعلومات العامة', diff: 'expert', ages: ['adult'], specs: ['المعلومات العامة'], q: 'في علم المنطق والرياضيات، ما اسم الجدول الذي يوضح قيم الصواب والخطأ لعبارة منطقية مركبة؟', a: 'جدول الصدق (Truth Table)', w: ['جدول التردد', 'جدول مندل', 'الجدول الدوري'] },
  { cat: 'المعلومات العامة', diff: 'expert', ages: ['adult'], specs: ['المعلومات العامة'], q: 'في علم الاقتصاد، ماذا يقيس الناتج المحلي الإجمالي (GDP)؟', a: 'إجمالي القيمة السوقية للسلع والخدمات النهائية المنتجة داخل بلد في فترة محددة', w: ['معدل التضخم الشهري فقط', 'قيمة الصادرات النفطية فقط', 'رصيد البنك المركزي من الذهب'] },
  { cat: 'المعلومات العامة', diff: 'expert', ages: ['adult'], specs: ['المعلومات العامة'], q: 'ما اسم المقياس الدولي الذي يُستخدم لقياس قوة الزلازل بمقدار الطاقة المتحررة أو السعة الموجية؟', a: 'مقياس ريختر ومقياس العزم الزلزالي', w: ['مقياس بوفورت', 'مقياس موهس', 'مقياس كلفن'] },
  { cat: 'المعلومات العامة', diff: 'expert', ages: ['adult'], specs: ['المعلومات العامة'], q: 'ما اسم المقياس الذي يُستخدم لقياس سرعة الرياح البحرية وقوتها من 0 إلى 12؟', a: 'مقياس بوفورت', w: ['مقياس ريختر', 'مقياس فيجيتا', 'مقياس موهس'] },
  // 25 more distinct Arabic & General Knowledge / Arts questions to reach 150 total
  { cat: 'المعلومات العامة', diff: 'easy', ages: ['child', 'teen'], specs: ['المعلومات العامة'], q: 'كم ضلعاً للشكل المربع؟', a: 'أربعة أضلاع متساوية', w: ['ثلاثة أضلاع', 'خمسة أضلاع', 'ستة أضلاع'] },
  { cat: 'المعلومات العامة', diff: 'easy', ages: ['child', 'teen'], specs: ['المعلومات العامة'], q: 'أي كوكب من الكواكب التالية نعيش عليه؟', a: 'كوكب الأرض', w: ['المريخ', 'الزهرة', 'عطارد'] },
  { cat: 'المعلومات العامة', diff: 'easy', ages: ['child', 'teen'], specs: ['اللغة العربية'], q: 'ما نوع التنوين في كلمة "قلمٌ"؟', a: 'تنوين ضم', w: ['تنوين فتح', 'تنوين كسر', 'سكون'] },
  { cat: 'المعلومات العامة', diff: 'easy', ages: ['child', 'teen'], specs: ['اللغة العربية'], q: 'أي كلمة مما يلي تُعد فعلاً ماضياً؟', a: 'كتبَ', w: ['يكتبُ', 'اكتبْ', 'كتابة'] },
  { cat: 'المعلومات العامة', diff: 'easy', ages: ['child', 'teen'], specs: ['اللغة العربية'], q: 'أي كلمة مما يلي تُعد اسماً موصولاً؟', a: 'الذي', w: ['هذا', 'أين', 'لم'] },
  { cat: 'الفنون', diff: 'easy', ages: ['child', 'teen'], specs: ['الفنون'], q: 'ما اسم المسرح الدائري الكبير الذي تُعزف فيه الأوركسترا وتُغنى فيه المسرحيات الغنائية الكلاسيكية؟', a: 'دار الأوبرا', w: ['المرسم', 'المرصد', 'المطبعة'] },
  { cat: 'الفنون', diff: 'medium', ages: ['teen', 'adult'], specs: ['الفنون'], q: 'في الهندسة المعمارية الإسلامية، ما اسم الشرفة الخشبية المزخرفة ذات الفتحات التي تسمح بمرور الهواء وتمنع كشف الداخل؟', a: 'المشربية (الشناشيل)', w: ['المحراب', 'المئذنة', 'الإيوان'] },
  { cat: 'الفنون', diff: 'medium', ages: ['teen', 'adult'], specs: ['الفنون'], q: 'من هو الخطاط والموسوعي العربي الذي وضع طريقة النقطة المعينية لقياس أبعاد الحروف؟', a: 'ابن مقلة', w: ['ابن خلدون', 'أبو تمام', 'الجاحظ'] },
  { cat: 'الفنون', diff: 'medium', ages: ['teen', 'adult'], specs: ['الفنون'], q: 'ما اسم القاعة المقوسة المفتوحة من جهة واحدة المطلة على صحن المساجد والمدارس الإسلامية؟', a: 'الإيوان', w: ['الرواق', 'المنبر', 'القبة'] },
  { cat: 'الفنون', diff: 'hard', ages: ['teen', 'adult'], specs: ['الفنون'], q: 'ما اسم المدرسة الفنية التي ركزت على اللاوعي والأحلام في مطلع القرن العشرين؟', a: 'السريالية', w: ['الواقعية', 'الكلاسيكية الحديثة', 'البنائية'] },
  { cat: 'الفنون', diff: 'hard', ages: ['teen', 'adult'], specs: ['الفنون'], q: 'من هو الرائد التشكيلي العراقي الذي صمم تمثال "الأمومة" وتولى عمادة معهد الفنون الجميلة؟', a: 'خالد الرحال', w: ['جواد سليم', 'فائق حسن', 'عطاء صبري'] },
  { cat: 'الفنون', diff: 'hard', ages: ['teen', 'adult'], specs: ['الفنون'], q: 'من هو الموسيقار العربي الملقب بموسيقار الأجيال؟', a: 'محمد عبد الوهاب', w: ['سيد درويش', 'فريد الأطرش', 'زكريا أحمد'] },
  { cat: 'الفنون', diff: 'expert', ages: ['adult'], specs: ['الفنون'], q: 'من هو المعماري العراقي الرائد مؤلف كتاب "الأخيضر والقصر البلوري" وأحد رواد العمارة الحديثة في بغداد؟', a: 'رفعة الجادرجي', w: ['محمد مكية', 'نزار علي جودت', 'قحطان المدفعي'] },
  { cat: 'الفنون', diff: 'expert', ages: ['adult'], specs: ['الفنون'], q: 'ما اسم المدرسة التشكيلية التي أطلقها جواد سليم وشاكر حسن آل سعيد في بغداد عام 1951؟', a: 'جماعة بغداد للفن الحديث', w: ['جماعة الرواد', 'جماعة الانطباعيين', 'جماعة البعد الواحد فقط'] },
  { cat: 'المعلومات العامة', diff: 'medium', ages: ['teen', 'adult'], specs: ['المعلومات العامة'], q: 'أي دولة تستضيف سنوياً جوائز نوبل في الفيزياء والكيمياء والطب والأدب في عاصمتها؟', a: 'السويد (ستوكهولم)', w: ['النرويج (أوسلو)', 'سويسرا', 'الدنمارك'] },
  { cat: 'المعلومات العامة', diff: 'medium', ages: ['teen', 'adult'], specs: ['المعلومات العامة'], q: 'في أي عاصمة أوروبية تُمنح جائزة نوبل للسلام؟', a: 'أوسلو', w: ['ستوكهولم', 'كوبنهاغن', 'جنيف'] },
  { cat: 'المعلومات العامة', diff: 'medium', ages: ['teen', 'adult'], specs: ['اللغة العربية'], q: 'ما الاسم الذي يُطلق على كلمة تُقرأ من اليمين إلى اليسار ومن اليسار إلى اليمين باللفظ نفسه (مثل: توت، خوخ)؟', a: 'القلب المستوي (Palindrome)', w: ['الجناس التام', 'الطباق', 'التورية'] },
  { cat: 'المعلومات العامة', diff: 'hard', ages: ['teen', 'adult'], specs: ['اللغة العربية'], q: 'في علم البلاغة، ما المحسن البديعي الذي يجمع بين الكلمة وضدها مثل (الليل والنهار)؟', a: 'الطباق', w: ['السجع', 'الاستعارة', 'الكناية'] },
  { cat: 'المعلومات العامة', diff: 'hard', ages: ['teen', 'adult'], specs: ['اللغة العربية'], q: 'ما اسم المحسن البديعي الذي تتفق فيه الفواصل في الحرف الأخير في النثر؟', a: 'السجع', w: ['الطباق', 'المقابلة', 'الالتفات'] },
  { cat: 'المعلومات العامة', diff: 'hard', ages: ['teen', 'adult'], specs: ['المعلومات العامة'], q: 'كم عدد الأرجل لدى جميع الحشرات الحقيقية؟', a: 'ست أرجل', w: ['أربع أرجل', 'ثماني أرجل', 'عشر أرجل'] },
  { cat: 'المعلومات العامة', diff: 'expert', ages: ['adult'], specs: ['المعلومات العامة'], q: 'ما هي القيمة التقريبية للنسبة الذهبية (φ) المستخدمة في الفن والعمارة والطبيعة؟', a: '1.618', w: ['1.414', '2.718', '3.142'] },
  { cat: 'المعلومات العامة', diff: 'expert', ages: ['adult'], specs: ['اللغة العربية'], q: 'ما اسم أشهر منظومة شعرية تعليمية في علم النحو تتكون من نحو ألف بيت؟', a: 'ألفية ابن مالك', w: ['الأجرومية', 'قطر الندى', 'شذور الذهب'] },
  { cat: 'المعلومات العامة', diff: 'expert', ages: ['adult'], specs: ['اللغة العربية'], q: 'من هو الأديب العراقي صاحب الموشحة والقصيدة الشهيرة "يا دجلة الخير"؟', a: 'محمد مهدي الجواهري', w: ['بدر شاكر السياب', 'أحمد الصافي النجفي', 'معروف الرصافي'] },
  { cat: 'المعلومات العامة', diff: 'expert', ages: ['adult'], specs: ['المعلومات العامة'], q: 'في نظام الترتيب الزمني، كم سنة يحتوي القرن الواحد وكم سنة تحتوي الألفية؟', a: 'القرن 100 سنة والألفية 1000 سنة', w: ['القرن 10 سنوات والألفية 100 سنة', 'القرن 50 سنة والألفية 500 سنة', 'القرن 1000 سنة والألفية 10000 سنة'] },
  { cat: 'المعلومات العامة', diff: 'medium', ages: ['teen', 'adult'], specs: ['المعلومات العامة'], q: 'ما المادة التي يتكون منها الألماس النقي كيميائياً؟', a: 'الكربون النقي', w: ['السيليكون', 'الكوارتز', 'الألمنيوم'] },
];

function buildArtsAndGeneralQuestions(startId: number): QuizQuestion[] {
  const list: QuizQuestion[] = [];
  let id = startId;

  const allCurrencies = CURRENCIES_DATA.map((c) => c.currency);

  // 25 Currency questions
  for (let i = 0; i < CURRENCIES_DATA.length; i++) {
    const item = CURRENCIES_DATA[i];
    const wrongs: string[] = [];
    for (let k = 1; wrongs.length < 3; k++) {
      const cand = allCurrencies[(i + k * 4) % allCurrencies.length];
      if (cand !== item.currency && !wrongs.includes(cand)) wrongs.push(cand);
    }
    list.push(
      buildSeededQuestion(
        id++,
        'المعلومات العامة',
        item.diff,
        item.ages,
        ['student', 'teacher'],
        ['المعلومات العامة', 'الجغرافيا'],
        `ما هي العملة الرسمية لدولة ${item.country}؟`,
        item.currency,
        [wrongs[0], wrongs[1], wrongs[2]]
      )
    );
  }

  // 125 Arts, Arabic & General Knowledge questions -> total 150
  const combined = [...ARTS_ARABIC_GENERAL_FACTS, ...EXTRA_ARTS_AND_GENERAL];
  for (const fact of combined.slice(0, 125)) {
    list.push(
      buildSeededQuestion(
        id++,
        fact.cat,
        fact.diff,
        fact.ages,
        ['student', 'teacher'],
        fact.specs,
        fact.q,
        fact.a,
        fact.w
      )
    );
  }

  return list;
}

// Assemble exact 1,000 additional questions (IDs 101 .. 1100)
const mathPart = buildMathQuestions(101); // 260 (101..360)
const geoPart = buildGeographyQuestions(361); // 200 (361..560)
const sciPart = buildScienceQuestions(561); // 240 (561..800)
const histPart = buildHistoryQuestions(801); // 150 (801..950)
const artsGenPart = buildArtsAndGeneralQuestions(951); // 150 (951..1100)

export const EXTENDED_QUESTIONS: QuizQuestion[] = [
  ...mathPart,
  ...geoPart,
  ...sciPart,
  ...histPart,
  ...artsGenPart,
];
