export type MindLens =
  | 'magic'
  | 'geometry'
  | 'philosophy'
  | 'logic'
  | 'imagination'
  | 'science';

export type VisualKind =
  | 'cubes-3d'
  | 'cube-net'
  | 'polygon-geo'
  | 'magic-cards'
  | 'optical-contrast'
  | 'optical-lines'
  | 'color-stroop'
  | 'scale-paradox';

export interface MindVisualSpec {
  kind: VisualKind;
  palette: [string, string, string, string];
  primaryValue: number;
  secondaryValue?: number;
  accentColor: string;
  labels?: string[];
  revealMode?: string;
}

export interface MindGameItem {
  id: number; // 1 .. 10800
  lens: MindLens;
  lensLabel: string;
  title: string;
  wonderHook: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  magicReveal: string;
  empowermentTip: string;
  visualSpec: MindVisualSpec;
}

export const TOTAL_MIND_GAMES = 10800;

export const MIND_LENS_META: Record<
  MindLens,
  { label: string; subtitle: string; color: string }
> = {
  magic: {
    label: 'قراءة الأفكار والسحر',
    subtitle: 'خدع ذهنية بأسلوب ألعاب العقل',
    color: '#c9a227',
  },
  geometry: {
    label: 'الهندسة والمكعبات',
    subtitle: 'مجسمات ثلاثية الأبعاد وأشكال ملونة',
    color: '#2563eb',
  },
  philosophy: {
    label: 'الفلسفة والمفارقات',
    subtitle: 'معضلات الوعي والهوية والاحتمال',
    color: '#7c3aed',
  },
  logic: {
    label: 'المنطق والتفكير الجانبي',
    subtitle: 'الموازين، الحراس، وتكافؤ الألوان',
    color: '#059669',
  },
  imagination: {
    label: 'الخيال الإبداعي',
    subtitle: 'رؤية المشكلات خارج الإطار المألوف',
    color: '#ea580c',
  },
  science: {
    label: 'العلم والإدراك البصري',
    subtitle: 'أوهام بصرية وفيزياء خادعة للحواس',
    color: '#0891b2',
  },
};

const PALETTES: [string, string, string, string][] = [
  ['#c9a227', '#1d4ed8', '#dc2626', '#059669'],
  ['#7c3aed', '#0891b2', '#f59e0b', '#e11d48'],
  ['#0f766e', '#d97706', '#2563eb', '#be185d'],
  ['#4f46e5', '#10b981', '#ef4444', '#eab308'],
  ['#0284c7', '#9333ea', '#16a34a', '#f97316'],
  ['#b91c1c', '#1e40af', '#ca8a04', '#0d9488'],
];

const COLOR_NAMES_AR = [
  'الذهبي',
  'الأزرق الياقوتي',
  'الأحمر القرمزي',
  'الأخضر الزمردي',
  'البنفسجي الملكي',
  'البرتقالي المرجاني',
];

const SYMBOL_NAMES_AR = [
  'المكعب السحري',
  'النجمة الثمانية',
  'المثلث الذهبي',
  'السداسي الكوني',
  'المعين المضيء',
  'الحلقة اللانهائية',
];

function seededPick<T>(arr: readonly T[], idx: number): T {
  return arr[((idx % arr.length) + arr.length) % arr.length];
}

function rotateOptions(
  correct: string,
  wrongs: [string, string, string],
  seed: number
): { options: [string, string, string, string]; correctIndex: 0 | 1 | 2 | 3 } {
  const uniqueWrongs: string[] = [];
  const used = new Set<string>([correct]);
  for (const w of wrongs) {
    let candidate = w;
    let bump = 1;
    while (used.has(candidate)) {
      candidate = `${w} (${bump})`;
      bump++;
    }
    used.add(candidate);
    uniqueWrongs.push(candidate);
  }

  const slot = ((seed % 4) + 4) % 4 as 0 | 1 | 2 | 3;
  const result: [string, string, string, string] = ['', '', '', ''];
  let wIdx = 0;
  for (let i = 0; i < 4; i++) {
    if (i === slot) {
      result[i] = correct;
    } else {
      result[i] = uniqueWrongs[wIdx++];
    }
  }
  return { options: result, correctIndex: slot };
}

function buildMagicGame(subIdx: number, globalId: number): MindGameItem {
  const variant = subIdx % 4;
  const k = Math.floor(subIdx / 4);
  const palette = seededPick(PALETTES, subIdx);

  if (variant === 0) {
    // Stacked colored dice hidden-faces mentalism
    const diceCount = 2 + (k % 112); // 2..113
    const topFace = 1 + ((k >> 2) % 6); // 1..6
    const totalSum = diceCount * 7 - topFace;
    const color = seededPick(COLOR_NAMES_AR, k);
    const { options, correctIndex } = rotateOptions(
      `${totalSum}`,
      [`${totalSum + 2}`, `${totalSum - 3}`, `${diceCount * 6 - topFace}`],
      globalId
    );
    return {
      id: globalId,
      lens: 'magic',
      lensLabel: MIND_LENS_META.magic.label,
      title: `قراءة برج النرد ${color} (#${globalId})`,
      wonderHook: 'يستطيع الساحر إخبارك بمجموع النقاط المخفية دون لمس المكعبات أو النظر إلى أسفلها!',
      prompt: `وُضع ${diceCount} مكعب نرد قياسي بلون ${color} فوق بعضها عمودياً على طاولة خشبية. استطاع العرّاف رؤية الوجه العلوي فقط لآخر مكعب فوجد الرقم (${topFace}). ما مجموع النقاط في جميع الوجوه المخفية (العلوية والسفلية المتلاصقة + القاعدة)؟`,
      options,
      correctIndex,
      magicReveal: `في كل نرد قياسي، مجموع أي وجهين متقابلين يساوي دائماً 7. ومع وجود ${diceCount} مكعبات، يكون مجموع كل الوجوه الأفقية (العلوية والسفلية) هو ${diceCount} × 7 = ${diceCount * 7}. نطرح الوجه العلوي المكشوف (${topFace}) فيبقى فوراً ${totalSum}!`,
      empowermentTip: `إذا أردت إبهار صديقك: دعه يرمي 3 نردات ويرصها فوق بعضها وهو يغطيها بيده إلا الوجه العلوي، ثم اطرح الوجه العلوي من 21 في نصف ثانية!`,
      visualSpec: {
        kind: 'cubes-3d',
        palette,
        primaryValue: Math.min(6, diceCount),
        secondaryValue: topFace,
        accentColor: palette[0],
        labels: [`${diceCount} مكعبات`, `العلوي: ${topFace}`],
      },
    };
  }

  if (variant === 1) {
    // 1089 / invariant mentalism trick
    const factor = 1 + (k % 25); // 1..25
    const shift = 3 + ((k * 3) % 40); // 3..42
    const targetResult = 1089 * factor + shift;
    const sym = seededPick(SYMBOL_NAMES_AR, k);
    const { options, correctIndex } = rotateOptions(
      `${targetResult}`,
      [`${targetResult + 99}`, `${targetResult - 108}`, `${1089 * factor}`],
      globalId
    );
    return {
      id: globalId,
      lens: 'magic',
      lensLabel: MIND_LENS_META.magic.label,
      title: `نجمة التنبؤ المغلق لـ«${sym}» (#${globalId})`,
      wonderHook: 'أي رقم عشوائي يختاره المشاهد ينتهي بنفس النتيجة المختومة داخل المظروف الذهبي!',
      prompt: `في عرض «ألعاب العقل»، اختار مشارك سراً أي عدد مكوّن من 3 أرقام مختلفة، وطرح الأصغر من معكوسه، ثم جمع الناتج مع معكوس الناتج، وضرب الناتج في (${factor})، ثم أضاف (${shift}) لفتح بطاقة «${sym}». ما الرقم الذي سيجده مكتوباً داخل المظروف المغلق مسبقاً؟`,
      options,
      correctIndex,
      magicReveal: `العملية الأولى (الفرق بين أي عدد من 3 أرقام ومعكوسه، ثم جمعه مع معكوسه) تنتهي دائماً بالثابت السحري 1089 مهما كان اختيار الشخص! وبضربه في ${factor} وإضافة ${shift} نحصل يقيناً على ${targetResult}.`,
      empowermentTip: `لتطبيق الخدعة حياً: اكتب رقم 1089 على ورقة مطوية وأعطها لصديقك قبل أن يبدأ التفكير، ثم مرره بخطوات العكس والطرح والجمع ليصعق عند فتح الورقة!`,
      visualSpec: {
        kind: 'magic-cards',
        palette,
        primaryValue: factor,
        secondaryValue: shift,
        accentColor: palette[1],
        labels: [sym, `${targetResult}`],
      },
    };
  }

  if (variant === 2) {
    // Calendar 2x2 or 3x3 square rapid mind-reading
    const topLeft = 1 + (k % 15); // 1..15
    const isThreeByThree = (k >> 2) % 2 === 1;
    const squareSum = isThreeByThree ? 9 * (topLeft + 8) : 4 * (topLeft + 4);
    const desc = isThreeByThree ? '3×3 (9 أيام)' : '2×2 (4 أيام)';
    const { options, correctIndex } = rotateOptions(
      `${squareSum}`,
      [`${squareSum + 4}`, `${squareSum - 7}`, `${squareSum + 9}`],
      globalId
    );
    return {
      id: globalId,
      lens: 'magic',
      lensLabel: MIND_LENS_META.magic.label,
      title: `قراءة مربع التقويم السحري ${desc} (#${globalId})`,
      wonderHook: 'بمجرد أن يهمس صديقك بأصغر رقم في المربع، تنطق بالمجموع الكلي أسرع من الآلة الحاسبة!',
      prompt: `رسم المشاهد مربعاً ملوناً بمقاس ${desc} فوق صفحة تقويم شهري أسبوعها 7 أيام، وكان أصغر رقم في الزاوية العليا اليسرى هو (${topLeft}). ما المجموع الفوري لجميع الأرقام داخل ذلك المربع؟`,
      options,
      correctIndex,
      magicReveal: isThreeByThree
        ? `في أي مربع 3×3 من التقويم، المركز يساوي دائماً (أصغر رقم + 8) أي (${topLeft + 8})، والمجموع الكلي يساوي دائماً 9 × المركز = ${squareSum}!`
        : `في أي مربع 2×2 من التقويم، الأرقام هي (n, n+1, n+7, n+8)، لذا مجموعها دائماً = 4 × (n + 4) = 4 × ${topLeft + 4} = ${squareSum}!`,
      empowermentTip: `اطلب من أي شخص تحديد مربع 3×3 في تقويم هاتفه وإخبارك باليوم الأوسط فقط؛ اضربه فوراً في 9 قبل أن يبدأ بالجمع!`,
      visualSpec: {
        kind: 'optical-contrast',
        palette,
        primaryValue: topLeft,
        secondaryValue: isThreeByThree ? 3 : 2,
        accentColor: palette[2],
        labels: [desc, `البداية ${topLeft}`],
      },
    };
  }

  // Binary / Clock pairing mentalism
  const step = 1 + (k % 50);
  const startNum = 2 + ((k * 5) % 45);
  const secretAdd = 4 + ((k * 7) % 30);
  const finalConstant = secretAdd;
  const { options, correctIndex } = rotateOptions(
    `${finalConstant}`,
    [`${finalConstant + startNum}`, `${finalConstant * 2}`, `${startNum + 1}`],
    globalId
  );
  return {
    id: globalId,
    lens: 'magic',
    lensLabel: MIND_LENS_META.magic.label,
    title: `مراوغة الاختفاء الذهني رقم ${step} (#${globalId})`,
    wonderHook: 'الرقم الأصلي الذي خبّأه عقلك يتبخر من المعادلة تماماً وكأنه لم يُولد قط!',
    prompt: `اطلب من صديقك تخيّل رقم سري (X) — مثلاً يبدأ بـ ${startNum} في ذهنه — ثم اطلب منه أن يضاعفه، ويضيف (${secretAdd * 2})، ويقسم الناتج على 2، وأخيراً يطرح رقمه الأصلي (X). ما النتيجة التي ستقرؤها من عينيه فوراً؟`,
    options,
    correctIndex,
    magicReveal: `المعادلة هي: (2X + ${secretAdd * 2}) ÷ 2 − X = X + ${secretAdd} − X = ${secretAdd}. الحرف X يُحذف جبرياً بالكامل بينما يظن المستمع أن الخطوات الحسابية زادت التعقيد!`,
    empowermentTip: `اجعل خطوة "طرح الرقم الأصلي" تأتي بعد سؤال تشتيت مثل "تخيّل لوناً يحيط بالرقم" حتى ينسى دماغ المستمع أنك محوت متغيره السري!`,
    visualSpec: {
      kind: 'magic-cards',
      palette,
      primaryValue: secretAdd,
      secondaryValue: startNum,
      accentColor: palette[3],
      labels: ['X → ?', `${secretAdd}`],
    },
  };
}

function buildGeometryGame(subIdx: number, globalId: number): MindGameItem {
  const variant = subIdx % 4;
  const k = Math.floor(subIdx / 4);
  const palette = seededPick(PALETTES, subIdx + 1);

  if (variant === 0) {
    // Painted N x N x N cube sub-cubes
    const n = 3 + (k % 30); // 3..32
    const faceAsk = (k >> 2) % 4; // 0, 1, 2, 3 painted faces
    const c1 = seededPick(COLOR_NAMES_AR, k);
    let ans = 0;
    let askLabel = '';
    if (faceAsk === 3) {
      ans = 8;
      askLabel = '3 وجوه مصبوغة';
    } else if (faceAsk === 2) {
      ans = 12 * (n - 2);
      askLabel = 'وجهين مصبوغين بالضبط';
    } else if (faceAsk === 1) {
      ans = 6 * (n - 2) * (n - 2);
      askLabel = 'وجه واحد مصبوغ فقط';
    } else {
      ans = (n - 2) * (n - 2) * (n - 2);
      askLabel = 'صفر وجوه مصبوغة (غير ملوّن إطلاقاً)';
    }

    const { options, correctIndex } = rotateOptions(
      `${ans} مكعب`,
      [`${ans + 6} مكعب`, `${Math.max(1, ans - 4)} مكعب`, `${6 * n} مكعب`],
      globalId
    );
    return {
      id: globalId,
      lens: 'geometry',
      lensLabel: MIND_LENS_META.geometry.label,
      title: `تشريح المكعب ${n}×${n}×${n} (${c1}) (#${globalId})`,
      wonderHook: 'غمّض عينيك وتخيّل تقطيع المكعب بالليزر في الهواء قبل أن تبحث عن النتيجة!',
      prompt: `مكعب خشبي كبير بمقاس ${n}×${n}×${n} طُلي سطحه الخارجي بالكامل باللون ${c1}، ثم قُطّع إلى ${n * n * n} مكعباً صغيراً متطابقاً. كم مكعباً صغيراً يمتلك (${askLabel})؟`,
      options,
      correctIndex,
      magicReveal:
        faceAsk === 3
          ? `المكعبات ذات 3 وجوه ملوّنة تقع في الزوايا الثماني فقط، لذلك يبقى عددها 8 دائماً مهما كبر المكعب!`
          : faceAsk === 2
            ? `المكعبات ذات الوجهين تقع على الحواف الـ 12 (باستثناء الزاويتين)، أي 12 × (${n} − 2) = ${ans}.`
            : faceAsk === 1
              ? `المكعبات ذات الوجه الواحد تقع في مركز كل وجه من الأوجه الـ 6، أي 6 × (${n} − 2)² = ${ans}.`
              : `المكعبات الداخلية المخفية تشكل مكعباً داخلياً غير ملامس للهواء بأبعاد (${n}−2)³ = ${ans}.`,
      empowermentTip: `التفكير ثلاثي الأبعاد يبدأ بتفكيك الشكل إلى: زوايا (ثابتة 8)، حواف (12×)، سطوح (6×)، وقلب داخلي!`,
      visualSpec: {
        kind: 'cubes-3d',
        palette,
        primaryValue: Math.min(5, n),
        secondaryValue: faceAsk,
        accentColor: palette[0],
        labels: [`${n}×${n}×${n}`, askLabel],
      },
    };
  }

  if (variant === 1) {
    // Folded 2D Colored Cube Net Opposite Face
    const rot = k % 6;
    const faceColors = [
      COLOR_NAMES_AR[rot % 6],
      COLOR_NAMES_AR[(rot + 1) % 6],
      COLOR_NAMES_AR[(rot + 2) % 6],
      COLOR_NAMES_AR[(rot + 3) % 6],
      COLOR_NAMES_AR[(rot + 4) % 6],
      COLOR_NAMES_AR[(rot + 5) % 6],
    ];
    // Cross net: top=0, left=1, center=2, right=3, bottom=4, tail=5
    // Opposites: (0 <-> 4), (1 <-> 3), (2 <-> 5)
    const pairIdx = (k >> 1) % 3;
    const targetColor = pairIdx === 0 ? faceColors[0] : pairIdx === 1 ? faceColors[1] : faceColors[2];
    const oppColor = pairIdx === 0 ? faceColors[4] : pairIdx === 1 ? faceColors[3] : faceColors[5];
    const others = faceColors.filter((c) => c !== targetColor && c !== oppColor);

    const { options, correctIndex } = rotateOptions(
      oppColor,
      [others[0], others[1], others[2]],
      globalId
    );
    return {
      id: globalId,
      lens: 'geometry',
      lensLabel: MIND_LENS_META.geometry.label,
      title: `طيّ شبكة المكعب الملونة نحو الفضاء (#${globalId})`,
      wonderHook: 'يدور الشبكة داخل مخيلتك وكأنك تمسك ورقة سحرية تنطوي لتكشف وجهاً خفياً!',
      prompt: `انظر إلى شبكة المكعب المفكوكة ذات الألوان الستة: الأعلى (${faceColors[0]})، اليسار (${faceColors[1]})، المركز (${faceColors[2]})، اليمين (${faceColors[3]})، الأسفل (${faceColors[4]})، والذيل السفلي (${faceColors[5]}). إذا طويت الشبكة لتكوين مكعب، فما اللون الذي سيقابل الوجه (${targetColor}) تماماً؟`,
      options,
      correctIndex,
      magicReveal: `القاعدة الذهبية في طي شبكات المكعب على شكل صليب: كل مربعين يفصل بينهما مربع واحد على خط مستقيم يصبحان متقابلين؛ وبذلك يقابل (${targetColor}) اللون (${oppColor}) مباشرة.`,
      empowermentTip: `ثبّت المربع المركزي كقاعدة على الطاولة في ذهنك ثم ارفع الجوانب الأربعة نحو الأعلى لتتجنب تشتيت الدوران.`,
      visualSpec: {
        kind: 'cube-net',
        palette,
        primaryValue: pairIdx,
        accentColor: palette[1],
        labels: faceColors,
      },
    };
  }

  if (variant === 2) {
    // Polygon Diagonals & Interior Angles Geometry
    const sides = 5 + (k % 35); // 5..39
    const askDiagonals = k % 2 === 0;
    const answerVal = askDiagonals
      ? (sides * (sides - 3)) / 2
      : (sides - 2) * 180;
    const unit = askDiagonals ? 'قطراً' : 'درجة';
    const { options, correctIndex } = rotateOptions(
      `${answerVal} ${unit}`,
      [
        `${answerVal + (askDiagonals ? sides : 180)} ${unit}`,
        `${Math.max(2, answerVal - (askDiagonals ? 3 : 90))} ${unit}`,
        `${sides * (askDiagonals ? 2 : 90)} ${unit}`,
      ],
      globalId
    );
    return {
      id: globalId,
      lens: 'geometry',
      lensLabel: MIND_LENS_META.geometry.label,
      title: `هندسة المضلع ذي ${sides} ضلعاً (#${globalId})`,
      wonderHook: 'كم شبكة مخفية من الخطوط أو الزوايا تختبئ داخل هذا الشكل المتناظر؟',
      prompt: askDiagonals
        ? `في تصميم هندسي ملون لمضلع محدّب له ${sides} ضلعاً، إذا أوصلنا كل رأسين غير متجاورين بخط ضوئي، فكم قطراً داخلياً يكتمل داخل الشكل؟`
        : `في مضلع هندسي منتظم مكوّن من ${sides} ضلعاً، ما مجموع قياس زواياه الداخلية بالكامل بالدرجات؟`,
      options,
      correctIndex,
      magicReveal: askDiagonals
        ? `كل رأس من الرؤوس الـ ${sides} يرسل أقطاراً إلى (${sides - 3}) رؤوس أخرى، ونقسم على 2 لعدم تكرار الخط في الاتجاهين: ${sides} × (${sides} − 3) ÷ 2 = ${answerVal}.`
        : `أي مضلع من ${sides} ضلعاً ينقسم من رأس واحد إلى (${sides - 2}) مثلثاً، ومجموع زوايا كل مثلث 180°، لذا الإجمالي = ${answerVal}°.`,
      empowermentTip: `تقسيم أي شكل معقّد إلى مثلثات يكشف زواياه ومساحته في ثوانٍ دون حفظ جداول طويلة!`,
      visualSpec: {
        kind: 'polygon-geo',
        palette,
        primaryValue: Math.min(12, sides),
        secondaryValue: sides,
        accentColor: palette[2],
        labels: [`${sides} ضلعاً`],
      },
    };
  }

  // Stepped isometric pyramid or Euler's polyhedron magic
  const layers = 3 + (k % 28); // 3..30
  const totalBlocks = (layers * (layers + 1) * (2 * layers + 1)) / 6;
  const { options, correctIndex } = rotateOptions(
    `${totalBlocks} مكعب`,
    [
      `${totalBlocks + layers * layers} مكعب`,
      `${Math.max(5, totalBlocks - layers)} مكعب`,
      `${layers * layers * layers} مكعب`,
    ],
    globalId
  );
  return {
    id: globalId,
    lens: 'geometry',
    lensLabel: MIND_LENS_META.geometry.label,
    title: `الهرم المربع من المكعبات الملونة (${layers} طبقات) (#${globalId})`,
    wonderHook: 'معظم المكعبات مدفونة في الظل تحت القمة، فهل تدرك حجم البناء الكلي من النظر فقط؟',
    prompt: `بُني هرم متدرج من مكعبات ملونة بارتفاع ${layers} طبقات؛ القمة 1×1، وتحتها 2×2، وهكذا حتى القاعدة ${layers}×${layers}. كم مكعباً يتكوّن منه الهرم كاملاً بما في ذلك المكعبات الخفية في القلب؟`,
    options,
    correctIndex,
    magicReveal: `مجموع مربعات الأعداد من 1² حتى ${layers}² يساوي ${layers}(${layers}+1)(2×${layers}+1) ÷ 6 = ${totalBlocks} مكعباً، حيث تنمو الطبقات المخفية أسرع مما يتوقع البصر!`,
    empowermentTip: `في البصر السطحي يبدو الهرم صغيراً لأن القمة تغري العين، لكن القاعدة تحمل الثقل الأكبر هندسياً.`,
    visualSpec: {
      kind: 'cubes-3d',
      palette,
      primaryValue: Math.min(5, layers),
      secondaryValue: 99,
      accentColor: palette[3],
      labels: [`${layers} طبقات`, 'هرم مكعبات'],
    },
  };
}

const PHILOSOPHY_CORES = [
  {
    name: 'سفينة ثيسيوس المتحولة',
    hook: 'إذا استبدلنا كل قطعة خشب في السفينة واحدة تلو الأخرى، فمتى تختفي السفينة الأصلية؟',
    q: 'تم تجديد كل لوح من سفينة خشبية قديمة بنسبة 100% عبر الزمن، بينما جمع نحاتٌ الألواح القديمة وأعاد بناء سفينة ثانية مطابقة. أي السفينتين تمثّل الهوية الحقيقية للسفينة الأولى فلسفياً؟',
    a: 'الهوية ليست في المادة وحدها بل في الاستمرارية التاريخية والتنظيم الوظيفي معاً',
    w: ['السفينة الثانية فقط لأن خشبها أقدم', 'السفينة الأولى فقط لأنها ما زالت في الميناء', 'كلاهما اختفى في اللحظة التي غُيّر فيها اللوح الأول'],
    rev: 'هذا بالضبط ما يواجهه جسد الإنسان: خلاياك تتجدد باستمرار ومع ذلك تظل أنت بسبب استمرارية الوعي والذاكرة والشكل.',
    tip: 'عندما تحاور شخصاً عن التغيير، اسأله: هل تغيّر الجوهر أم أن التجدد هو سر بقاء الاستمرارية؟',
  },
  {
    name: 'صندوق نيوكومب والتنبؤ الخارق',
    hook: 'لو كان أمامك عرّاف لم يخطئ في قراءة قرار بشري طوال حياته، فهل تختار صندوقاً أم اثنين؟',
    q: 'عرض عليك متنبئ دقيق صندوقين: صندوق شفاف فيه 1000 قطعة ذهبية، وصندوق مغلق فيه مليون قطعة إذا توقع أنك ستختاره وحده، أو صفر إذا توقع أنك ستأخذ الصندوقين معاً. ما المفارقة الفلسفية الجوهرية هنا؟',
    a: 'الصراع بين نظرية القرار السببي (أخذ الاثنين مضمون زيادة 1000) والقرار الإثباتي (أخذ المغلق فقط)',
    w: ['المليون يختفي فور لمس الصندوق الشفاف فيزيائياً', 'الصندوقان فارغان دائماً في التجربة', 'لا فرق منطقياً بين الخيارين لأن التنبؤ عشوائي'],
    rev: 'هذه المعضلة تقسم فلاسفة العقل والاقتصاد السلوكي حتى اليوم: هل تصنع أفعالنا المستقبل أم تكشف عن نوع شخصيتنا؟',
    tip: 'لفهم طريقة تفكير أي صديق، اطرح عليه خيار الصندوقين؛ اختياره يكشف فوراً هل يميل للمنطق البحت أم للثقة بالأنماط!',
  },
  {
    name: 'مفارقة الشنق غير المتوقع',
    hook: 'منطق السجين يثبت أن المفاجأة مستحيلة، ومع ذلك تقع المفاجأة بالضبط يوم التنفيذ!',
    q: 'أعلن مدير تحدّي العقل أن الامتحان الفجائي سيُعقد في أحد أيام الأسبوع الخمسة بحيث لا يستطيع أحد توقع يومه صباحاً. استنتج طالب أنه لو لم يُعقد حتى الخميس فسيكون الجمعة متوقعاً فيُلغى الجمعة، ثم بنفس المنطق يلغى الخميس فالأربعاء... حتى ألغى الأسبوع كله! ثم دخل المدير الثلاثاء وأجرى الامتحان. أين انكسر المنطق؟',
    a: 'الاستقراء العكسي افترض يقين المعرفة المستقبلية، مما سمح بوقوع المفاجأة قبل النهاية',
    w: ['الطالب أخطأ في عدّ أيام الأسبوع', 'الثلاثاء كان عطلة رسمية', 'الإعلان كان كاذباً منذ البداية لأن الجمعة ممكن منطقياً'],
    rev: 'حين حاول العقل إثبات استحالة المفاجأة باستخدام فرضية وجودها، صنع تناقضاً ذاتياً أعمى نفسه به عن مفاجأة الثلاثاء!',
    tip: 'في الإقناع الاجتماعي: لا تعتمد على افتراض خصمك بأن التوقيت محسوم؛ المفاجآت تحدث في المنطقة التي ظن أنها مستبعدة.',
  },
  {
    name: 'غرفة ماري ومعرفة الألوان',
    hook: 'هل تكفي كل معادلات الفيزياء في الكون لتعرف شعور رؤية اللون الأحمر لأول مرة؟',
    q: 'عاشت «سلمى» منذ ولادتها في غرفة بالأبيض والأسود ودرست كل فيزياء الألوان والأطوال الموجية وأعصاب العين بدقة كاملة. عندما تخرج أخيراً وترى مكعباً أحمر حقيقياً، هل تكتسب معلومة جديدة لم تكن في الكتب؟',
    a: 'نعم، تكتسب الخبرة الشعورية المباشرة (Qualia) التي لا تُختزل في وصف فيزيائي نصي',
    w: ['لا، لأن الدماغ يترجم النص فوراً إلى صورة ملونة', 'نعم، لأن اللون الأحمر يتغير في الخارج عن الداخل', 'لا، لأن الأبيض والأسود يحتويان على الأحمر'],
    rev: 'توضح هذه التجربة الفكرية (فرانك جاكسون) الفجوة بين «المعرفة الوصفية» و«التجربة المعيشة»، وهي قلب فلسفة الوعي.',
    tip: 'عند شرح فكرة عاطفية أو إنسانية، لا تكتفِ بالأرقام؛ امنح المستمع صورة حسية يعيشها في ذهنه!',
  },
  {
    name: 'فندق هيلبرت اللانهائي',
    hook: 'الفندق ممتلئ تماماً ولا توجد غرفة فارغة واحدة، ومع ذلك يتسع لعدد لا نهائي من الضيوف الجدد!',
    q: 'فندق فيه غرف مرقّمة 1، 2، 3... إلى ما لا نهاية، وجميعها محجوزة بالكامل. وصل ضيف جديد يبحث عن غرفة؛ كيف يوفّر مدير الفندق له غرفة دون طرد أي نزيل؟',
    a: 'ينتقل كل نزيل من الغرفة (N) إلى الغرفة (N+1) فتتفرغ الغرفة رقم 1',
    w: ['يضع الضيف الجديد في السقف لأنه خارج اللانهاية', 'يبني غرفة جديدة برقم صفر دون تحريك أحد', 'يستحيل رياضياً تسكينه لأن الفندق ممتلئ'],
    rev: 'في اللانهاية الحسابية، «ممتلئ» لا يعني «عاجز عن الاستيعاب»! لو جاءت حافلة لا نهائية من الضيوف، ينتقل كل نزيل إلى (2N) فتفرغ كل الغرف الفردية!',
    tip: 'استخدم سؤال الفندق اللانهائي لقياس مرونة تفكير أي شخص أمام القيود التي تبدو مغلقة!',
  },
  {
    name: 'حلم الفراشة والواقع',
    hook: 'كيف يفرق عقلك الآن بين حلم فائق الوضوح وبين لحظة الاستيقاظ الحقيقية؟',
    q: 'حلم الحكيم بأنه فراشة تطير سعيدة ولا تذكر أنها إنسان، وعندما استيقظ تساءل: هل أنا إنسان حلم بأنه فراشة أم فراشة تحلم الآن بأنها إنسان؟ ما المبدأ الإدراكي الذي تكشفه هذه الحكاية؟',
    a: 'حدود اليقين الذاتي: الدماغ يصنع محاكاة الواقع داخل الحلم بنفس أدوات الإحساس في اليقظة',
    w: ['الفراشات تمتلك أدمغة أكبر من البشر أثناء النوم', 'الإنسان لا يحلم أبداً بالألوان والصور الهندسية', 'الاستيقاظ يعني تدمير الذاكرة السابقة كلياً'],
    rev: 'في علم الأعصاب، القشرة الحسية نفسها تنشط في الأحلام كما في الواقع، والفرق الوحيد هو كبح بوابة المدخلات الخارجية واختبار الاتساق المنطقي.',
    tip: 'لا تثق بذاكرتك للوهلة الأولى؛ دماغك يملأ الفراغات بخيال مقنع يشبه الحقيقة تماماً!',
  },
  {
    name: 'مفارقة الكومة (Sorites)',
    hook: 'حبة رمل واحدة لا تصنع كومة، وحبتان لا تصنعان كومة، فما الحبة التي تصنع المعجزة؟',
    q: 'إذا سحبت حبة رمل واحدة من كومة رمل فلن تتوقف عن كونها كومة. وإذا كررت السحب حبة فحبة حتى بقيت حبة واحدة، فهل الحبة الأخيرة كومة؟ أين تكمن الخدعة المنطقية؟',
    a: 'في غموض الحدود اللغوية: المصطلحات المتدرجة لا تملك نقطة قطع رقمية صارمة',
    w: ['في أن الرمل يتضاعف عند العدّ التنازلي', 'في أن الحبة الأولى تحتوي على وزن البقية', 'في خطأ الحساب الرياضي للجمع البسيط'],
    rev: 'يستخدم الإقناع والحوار البشري هذه الثغرة كثيراً عبر التدرج البطئ (تأثير الضفدع المغلي أو التنازل التدريجي)، لأن العين لا تلاحظ التغير الدقيق عند كل خطوة!',
    tip: 'انتبه للتغييرات الصغيرة المتراكمة في حياتك وعلاقاتك؛ الفواصل الكبيرة تصنعها خطوة صغيرة واحدة لم تنتبه لها.',
  },
  {
    name: 'الأخوة الواعون بالرمال الملونة',
    hook: 'لم ينطق أحد بكلمة، ومع ذلك التفت الثلاثة في التوقيت الدقيق ليعرف كل واحد لون جبينه!',
    q: 'جلس 3 فلاسفة في دائرة، على جبين كل منهم علامة ذهبية أو فضية (وكلهم يرى جبين الآخرين ولا يرى جبينه). أخبرهم الحكم أن علامة واحدة على الأقل ذهبية، ومن يعرف لونه يرفع يده. بعد دقيقة صمت، رفع الثلاثة أيديهم معاً! ما لون علامة كل واحد؟',
    a: 'جميعهم يحملون العلامة الذهبية، وقد قرأوا ذلك من صمت الآخرين',
    w: ['واحد ذهبي واثنان فضيان', 'اثنان ذهبيان وواحد فضي', 'الأمر مستحيل دون مرآة أو همس'],
    rev: 'لو كان هناك ذهبي واحد فقط، لرأى فضيتين ورفع يده فوراً في الثانية الأولى. استمرار الصمت كشف للاثنين وجود أكثر من ذهبي، وهكذا قرأ الصمتُ ما عجزت عنه المرآة!',
    tip: 'في الاجتماعات والمفاوضات، الصمت المتبادل معلومة بحد ذاته؛ راقب ما يمتنع الناس عن قوله لا ما يقولونه فقط!',
  },
];

function buildPhilosophyGame(subIdx: number, globalId: number): MindGameItem {
  const core = seededPick(PHILOSOPHY_CORES, subIdx);
  const frameNum = Math.floor(subIdx / PHILOSOPHY_CORES.length) + 1;
  const palette = seededPick(PALETTES, subIdx + 2);
  const { options, correctIndex } = rotateOptions(
    core.a,
    core.w as [string, string, string],
    globalId
  );
  const contexts = [
    'قاعة المرايا',
    'تجربة الفضاء الزمني',
    'مختبر الإدراك',
    'ندوة الفلاسفة',
    'غرفة الألغاز الكونية',
    'مسرح الوهم والوعي',
  ];
  const ctx = seededPick(contexts, frameNum);

  return {
    id: globalId,
    lens: 'philosophy',
    lensLabel: MIND_LENS_META.philosophy.label,
    title: `${core.name} — ${ctx} (${frameNum}) (#${globalId})`,
    wonderHook: core.hook,
    prompt: `ضمن تحدي «${ctx}» (#${frameNum}): ${core.q}`,
    options,
    correctIndex,
    magicReveal: core.rev,
    empowermentTip: core.tip,
    visualSpec: {
      kind: 'scale-paradox',
      palette,
      primaryValue: (subIdx % 7) + 1,
      secondaryValue: frameNum,
      accentColor: palette[0],
      labels: [core.name, ctx],
    },
  };
}

function buildLogicGame(subIdx: number, globalId: number): MindGameItem {
  const variant = subIdx % 4;
  const k = Math.floor(subIdx / 4);
  const palette = seededPick(PALETTES, subIdx + 3);

  if (variant === 0) {
    // 3^w counterfeit cube weighing
    const power = 1 + (k % 6); // 1..6 => 3, 9, 27, 81, 243, 729
    const cubesCount = Math.pow(3, power) + ((k >> 3) % 2 === 0 ? 0 : -1);
    const minWeighings = power;
    const color = seededPick(COLOR_NAMES_AR, k);
    const { options, correctIndex } = rotateOptions(
      `${minWeighings} وزنات فقط`,
      [`${minWeighings + 2} وزنات`, `${Math.max(2, minWeighings * 2)} وزنات`, `${minWeighings + 4} وزنات`],
      globalId
    );
    return {
      id: globalId,
      lens: 'logic',
      lensLabel: MIND_LENS_META.logic.label,
      title: `كشف المكعب ${color} المزيّف من بين ${cubesCount} مكعباً (#${globalId})`,
      wonderHook: 'ميزان ذو كفتين بلا أرقام يكشف مكعباً واحداً شاذاً وسط مئات المكعبات بوزنات شبه معدومة!',
      prompt: `أمامك ${cubesCount} مكعباً متطابقاً في اللون (${color}) والحجم، لكن أحدها أخف وزناً من البقية بمقدار ضئيل جداً لا تشعر به اليد. باستخدام ميزان ذي كفتين فقط، ما أقل عدد من الوزنات يضمن لك كشف المكعب المزيّف بنسبة 100%؟`,
      options,
      correctIndex,
      magicReveal: `الميزان ذو الكفتين يفرز 3 نتائج في كل وزنة (الكفة اليمنى أثقل، اليسرى أثقل، أو متعادلان)، أي يقسم الاحتمالات على 3 في كل مرة! وبما أن ${cubesCount} ≤ 3^${minWeighings} (${Math.pow(3, minWeighings)})، يكفي تقسيم المكعبات أثلاثاً في ${minWeighings} وزنات فقط!`,
      empowermentTip: `سر حل المشكلات الضخمة: لا تفحص عنصراً عنصراً، بل قسّم الفضاء إلى 3 أجزاء متساوية واستفد من المجموعة التي لم تضعها على الميزان!`,
      visualSpec: {
        kind: 'scale-paradox',
        palette,
        primaryValue: cubesCount,
        secondaryValue: minWeighings,
        accentColor: palette[1],
        labels: [`${cubesCount} مكعباً`, `${minWeighings} وزنات`],
      },
    };
  }

  if (variant === 1) {
    // Truth / Liar gate puzzle
    const doorA = seededPick(COLOR_NAMES_AR, k);
    const doorB = seededPick(COLOR_NAMES_AR, k + 1);
    const { options, correctIndex } = rotateOptions(
      'لو سألت الحارس الآخر: أي باب يؤدي للنجاة؟ فماذا سيشير؟ ثم اختر الباب المعاكس',
      [
        `اسأل أيهما: هل لون بابك ${doorA} أم ${doorB}؟ ثم اختر الأول`,
        'اسأل أحدهما مرتين متتاليتين: هل أنت الصادق؟',
        'اختر الباب الذي يحرسه الشخص الأكثر ابتساماً وثقة',
      ],
      globalId
    );
    return {
      id: globalId,
      lens: 'logic',
      lensLabel: MIND_LENS_META.logic.label,
      title: `حارسا البابين (${doorA} و${doorB}) (#${globalId})`,
      wonderHook: 'سؤال واحد عبقري يجبر الصادق والكاذب على إعطائك نفس الإجابة الخادعة فتكشف الحقيقة!',
      prompt: `تقف أمام بابين: باب بلون ${doorA} وباب بلون ${doorB}، أحدهما يؤدي إلى الحرية والآخر إلى متاهة مغلقة. أمامهما حارسان: صادق لا يكذب أبداً وكاذب لا يصدق أبداً، ولا تعرف أيهما الصادق. ما السؤال الواحد الذي يضمن لك النجاة أياً كان الحارس الذي تسأله؟`,
      options,
      correctIndex,
      magicReveal: `إذا مررت السؤال عبر الحارس الآخر، يحصل «تداخل إشارات»: الصادق ينقل كذب الكاذب بصدق (فيشير للخطأ)، والكاذب يقلب صدق الصادق كذباً (فيشير أيضاً للخطأ)! وهكذا يلتقي الاثنان على الإشارة إلى باب الهلاك، فتسلك عكسه بسلام.`,
      empowermentTip: `في التفكير الاستراتيجي: عندما لا تستطيع التمييز بين مصدر موثوق ومضلل، صمّم اختباراً يعطي النتيجة ذاتها في الحالتين!`,
      visualSpec: {
        kind: 'magic-cards',
        palette,
        primaryValue: 2,
        accentColor: palette[2],
        labels: [doorA, doorB],
      },
    };
  }

  if (variant === 2) {
    // Domino / Colored checkerboard parity
    const boardN = 4 + ((k % 12) * 2); // even board: 4, 6, 8... 26
    const squares = boardN * boardN;
    const { options, correctIndex } = rotateOptions(
      'مستحيل تماماً لأن الزاويتين المتقابلتين تحملان اللون نفسه',
      [
        `نعم ممكن بسهولة باستخدام ${(squares - 2) / 2} قطعة`,
        'نعم ممكن فقط إذا تدرجت القطع حلزونياً نحو المركز',
        'ممكن في اللوحات الأكبر من 8×8 فقط',
      ],
      globalId
    );
    return {
      id: globalId,
      lens: 'logic',
      lensLabel: MIND_LENS_META.logic.label,
      title: `خدعة الرقعة المبتورة (${boardN}×${boardN}) (#${globalId})`,
      wonderHook: 'تظن أن مساحة الرقعة تقبل القسمة على 2، لكن الألوان تفضح استحالة التغطية في لحظة!',
      prompt: `رقعة شطرنج ملونة بمقاس ${boardN}×${boardN} (${squares} مربعاً) قُصّت منها زاويتان متقابلتان قطرياً فبقي ${squares - 2} مربعاً. هل تستطيع تغطية باقي المربعات بالكامل بقطع دومينو يغطي كل منها مربعين متجاورين؟`,
      options,
      correctIndex,
      magicReveal: `كل قطعة دومينو تغطي مربعاً داكناً ومربعاً فاتحاً بالضرورة. لكن الزاويتين المتقابلتين قطرياً في أي رقعة زوجية لهما دائماً نفس اللون! فقصّهما يترك فرقاً قدره مربعان من أحد اللونين، مما يجعل التغطية مستحيلة رياضياً مهما جرّبت.`,
      empowermentTip: `إدراك «اللا متغيّر» (Invariant) يوفر عليك ساعات من المحاولة العشوائية في مسائل البرمجة والحياة.`,
      visualSpec: {
        kind: 'optical-contrast',
        palette,
        primaryValue: Math.min(8, boardN),
        secondaryValue: 2,
        accentColor: palette[0],
        labels: [`${boardN}×${boardN}`, 'حذف زاويتين'],
      },
    };
  }

  // Non-uniform rope / dual hourglass timing
  const a = 3 + (k % 15);
  const b = a + 2 + ((k >> 2) % 7);
  const target = b - a;
  const { options, correctIndex } = rotateOptions(
    `نشغّل الساعتين معاً، وحين تفرغ ذات الـ ${a} دقائق نبدأ العد حتى تفرغ ذات الـ ${b} دقائق`,
    [
      'نكسر إحدى الساعتين إلى نصفين لقياس النصف',
      'نراقب تدفق الرمل بالتقدير العيني من المنتصف',
      `الزمن ${target} دقائق مستحيل القياس دون ساعة إضافية`,
    ],
    globalId
  );
  return {
    id: globalId,
    lens: 'logic',
    lensLabel: MIND_LENS_META.logic.label,
    title: `قياس ${target} دقائق بالساعتين الرمليتين (${a} و${b}) (#${globalId})`,
    wonderHook: 'لا توجد علامات قياس على الزجاج، ومع ذلك تحسب دقيقة البدء والنهاية بدقة الليزر!',
    prompt: `لديك ساعتان رمليتان فقط: إحداهما تقيس ${a} دقائق بالضبط، والأخرى تقيس ${b} دقائق بالضبط. كيف تقيس فترة زمنية مدتها ${target} دقائق بدقة مطلقة للتجربة العلمية؟`,
    options,
    correctIndex,
    magicReveal: `الفرق بين ${b} و${a} هو تماماً ${target}! تشغيل الساعتين في آنٍ واحد يجعل ساعة الـ ${a} دقائق تعمل كمنبّه لصفر العد التنازلي، فيبقى في الأخرى ${target} دقائق صافية.`,
    empowermentTip: `أحياناً لا تبدأ القياس من الصفر؛ بل ابدأه من لحظة انقضاء جزء معلوم من الزمن!`,
    visualSpec: {
      kind: 'polygon-geo',
      palette,
      primaryValue: a,
      secondaryValue: b,
      accentColor: palette[3],
      labels: [`${a} د`, `${b} د`],
    },
  };
}

function buildImaginationGame(subIdx: number, globalId: number): MindGameItem {
  const variant = subIdx % 4;
  const k = Math.floor(subIdx / 4);
  const palette = seededPick(PALETTES, subIdx + 4);

  if (variant === 0) {
    // Dark room colored cubes / socks guarantee
    const colorsCount = 3 + (k % 6); // 3..8 colors
    const perColor = 4 + ((k >> 2) % 15);
    const neededMatch = 2 + ((k >> 4) % 3); // 2, 3, or 4 matching
    const minDraw = colorsCount * (neededMatch - 1) + 1;
    const { options, correctIndex } = rotateOptions(
      `${minDraw} مكعبات`,
      [`${minDraw + colorsCount} مكعبات`, `${perColor + 1} مكعبات`, `${colorsCount * perColor} مكعبات`],
      globalId
    );
    return {
      id: globalId,
      lens: 'imagination',
      lensLabel: MIND_LENS_META.imagination.label,
      title: `صندوق المكعبات المعتم (${colorsCount} ألوان) (#${globalId})`,
      wonderHook: 'الغرفة مظلمة كلياً وعيناك معصوبتان، فما أقل سحب يضمن فوزك بأسوأ حظ في الكون؟',
      prompt: `في صندوق مظلم يوجد ${colorsCount} ألوان مختلفة من المكعبات (بواقع ${perColor} مكعباً من كل لون). كم مكعباً يجب أن تسحب عشوائياً بعينين مغمضتين لتضمن وجود ${neededMatch} مكعبات من نفس اللون يقيناً؟`,
      options,
      correctIndex,
      magicReveal: `تخيّل أسوأ سيناريو حظّاً (مبدأ برج الحمام): تسحب ${neededMatch - 1} مكعبات من كل لون من الألوان الـ ${colorsCount} دون تطابق، أي ${colorsCount * (neededMatch - 1)} مكعباً. المكعب التالي مباشرة (+1) سيكمل حتماً أحد الألوان ليصل إلى ${neededMatch}!`,
      empowermentTip: `إجمالي عدد المكعبات في الصندوق (${colorsCount * perColor}) معلومة تمويهية لإرباكك؛ الحسم دائماً مرتبط بعدد الألوان لا بكمية المخزون!`,
      visualSpec: {
        kind: 'cubes-3d',
        palette,
        primaryValue: Math.min(5, colorsCount),
        secondaryValue: neededMatch,
        accentColor: palette[0],
        labels: [`${colorsCount} ألوان`, `تطابق ${neededMatch}`],
      },
    };
  }

  if (variant === 1) {
    // 100+ glowing lockers / switches square-number magic
    const lockers = 30 + (k % 370); // 30..399
    const litCount = Math.floor(Math.sqrt(lockers));
    const { options, correctIndex } = rotateOptions(
      `${litCount} مصباحاً (الأعداد المربعة)`,
      [`${Math.floor(lockers / 2)} مصباحاً`, `${litCount * 2} مصباحاً`, `${lockers - litCount} مصباحاً`],
      globalId
    );
    return {
      id: globalId,
      lens: 'imagination',
      lensLabel: MIND_LENS_META.imagination.label,
      title: `تبديل أضواء الممر الهندسي (${lockers} مصباحاً) (#${globalId})`,
      wonderHook: 'مئات الطلاب يمرون بضغط الأزرار بالتوالي؛ أي المصابيح ستبقى مضيئة مثل النجوم في النهاية؟',
      prompt: `ممر مضاء فيه ${lockers} مصباحاً مطفأً مرقماً من 1 إلى ${lockers}. مرّ ${lockers} طالباً: الطالب 1 يضغط كل المصابيح، الطالب 2 يعكس مضاعفات 2، الطالب 3 يعكس مضاعفات 3... وهكذا حتى الطالب ${lockers}. كم مصباحاً سيبقى مضاءً في النهاية؟`,
      options,
      correctIndex,
      magicReveal: `المصباح رقم N يتبدل بعدد قواسمه! كل رقم غير مربع له عدد زوجي من القواسم (يعود مطفأً)، أما الأعداد المربعة (1, 4, 9, 16...) فلها عدد فردي من القواسم فتبقى مضيئة! وعدد المربعات حتى ${lockers} هو ⌊√${lockers}⌋ = ${litCount}.`,
      empowermentTip: `حين تبدو المحاكاة طويلة بمئات الخطوات، ابحث عن التماثل الفردي والزوجي لكل عنصر بمفرده!`,
      visualSpec: {
        kind: 'color-stroop',
        palette,
        primaryValue: litCount,
        secondaryValue: lockers,
        accentColor: palette[1],
        labels: [`${lockers} مصباح`, `مضيء ${litCount}`],
      },
    };
  }

  if (variant === 2) {
    // Blindfold coins split trick
    const totalCoins = 20 + (k % 80);
    const faceUp = 4 + ((k >> 2) % 12);
    const { options, correctIndex } = rotateOptions(
      `نعزل ${faceUp} عملات عشوائياً ثم نقلبها جميعاً رأساً على عقب`,
      [
        `نقسم العملات بالتساوي (${totalCoins / 2}) ونهزّ المجموعة الأولى`,
        'نقلب جميع العملات المئة باليد دون فصل',
        'لا يمكن التساوي في الظلام إطلاقاً إلا بالحظ',
      ],
      globalId
    );
    return {
      id: globalId,
      lens: 'imagination',
      lensLabel: MIND_LENS_META.imagination.label,
      title: `سحر تقسيم العملات في الظلام (${faceUp} وجهاً) (#${globalId})`,
      wonderHook: 'معصوب العينين بالكامل، تقسم طاولة العملات إلى كومتين لهما نفس عدد الوجوه المضيئة بالضبط!',
      prompt: `على طاولة معتمة توجد ${totalCoins} عملة معدنية، منها بالضبط ${faceUp} عملة وجهها الذهبي للأعلى والبقية وجهها الفضي للأعلى. لا يمكنك تمييز الوجهين باللمس أو البصر. كيف تفصلها إلى مجموعتين تحتويان على العدد نفسه تماماً من الوجوه الذهبية؟`,
      options,
      correctIndex,
      magicReveal: `سحر خالص: افصل أي ${faceUp} عملات في مجموعة، لنفترض أن فيها (x) وجهاً ذهبياً؛ إذاً المجموعة الكبرى فيها (${faceUp} − x) وجهاً ذهبياً. والآن اقلب كل عملات المجموعة الصغرى: الوجوه الفضية البالغة (${faceUp} − x) تتحول كلها إلى وجوه ذهبية! تطابقت المجموعتان رياضياً!`,
      empowermentTip: `جرّب هذه الخدعة فعلياً بـ 10 عملات أمام أي شخص في غرفة مظلمة أو بعينين مغمضتين—تعمل بنسبة 100% في كل مرة!`,
      visualSpec: {
        kind: 'magic-cards',
        palette,
        primaryValue: faceUp,
        secondaryValue: totalCoins,
        accentColor: palette[2],
        labels: [`فصل ${faceUp}`, 'قلب الكل'],
      },
    };
  }

  // Lily pad / doubling imagination
  const days = 16 + (k % 35); // 16..50
  const halfDay = days - 1;
  const { options, correctIndex } = rotateOptions(
    `في اليوم ${halfDay}`,
    [`في اليوم ${Math.floor(days / 2)}`, `في اليوم ${days - 2}`, `في اليوم ${Math.floor(days / 4)}`],
    globalId
  );
  return {
    id: globalId,
    lens: 'imagination',
    lensLabel: MIND_LENS_META.imagination.label,
    title: `انفجار النمو الهندسي في البحيرة (${days} يوماً) (#${globalId})`,
    wonderHook: 'غريزة الدماغ تقسم الزمن على 2 فوراً، فتقع في أفخم خدعة زمنية في عالم الإحصاء!',
    prompt: `تتضاعف مساحة بلورات ملونة طافية على سطح بحيرة كل يوم تماماً. إذا علمت أن البلورات غطّت سطح البحيرة بالكامل (100%) في اليوم رقم ${days}، ففي أي يوم كانت تغطي نصف البحيرة (50%) فقط؟`,
    options,
    correctIndex,
    magicReveal: `بما أن المساحة تتضاعف كل يوم، فإن النصف (50%) يتحول في اليوم التالي مباشرة إلى الكل (100%)! لذا كان النصف ممتلئاً في اليوم ${halfDay} (قبل النهاية بيوم واحد فقط)!`,
    empowermentTip: `أدمغتنا مصممة للتفكير الخطي وتفشل أمام النمو الأُسّي؛ في المشاريع والتكنولوجيا، التحول من 50% إلى 100% يحدث في آخر لحظة!`,
    visualSpec: {
      kind: 'polygon-geo',
      palette,
      primaryValue: 8,
      secondaryValue: halfDay,
      accentColor: palette[3],
      labels: [`50% يوم ${halfDay}`, `100% يوم ${days}`],
    },
  };
}

function buildScienceGame(subIdx: number, globalId: number): MindGameItem {
  const variant = subIdx % 4;
  const k = Math.floor(subIdx / 4);
  const palette = seededPick(PALETTES, subIdx + 5);

  if (variant === 0) {
    // Rope around sphere paradox (independent of radius!)
    const bodies = [
      'كوكب الأرض',
      'كوكب المشتري العملاق',
      'القمر',
      'كوكب المريخ',
      'كرة قدم قياسية',
      'شمسنا العملاقة',
    ];
    const body = seededPick(bodies, k);
    const addedMeters = (1 + (k % 75)) * 2 * 3.14;
    const liftCm = Math.round(((1 + (k % 75)) * 100));
    const exactMeters = ((1 + (k % 75)) * 6.28).toFixed(2);
    const liftLabel =
      liftCm >= 100
        ? `${(liftCm / 100).toFixed(0)} متر (مستقل عن حجم ${body})`
        : `${liftCm} سم`;

    const { options, correctIndex } = rotateOptions(
      liftLabel,
      [
        'أقل من 0.0001 مليمتر لأن الكوكب هائل جداً',
        'يتغير الارتفاع طردياً مع قطر الكوكب',
        'لا يرتفع إطلاقاً عند خط الاستواء',
      ],
      globalId
    );
    return {
      id: globalId,
      lens: 'science',
      lensLabel: MIND_LENS_META.science.label,
      title: `خدعة الحبل المشدود حول ${body} (#${globalId})`,
      wonderHook: 'حتى لو شددت الحبل حول كوكب عملاق، إضافة أمتار قليلة ترفعه في الفضاء بشكل يذهل الفيزيائيين!',
      prompt: `تخيّل حبلاً مشدوداً بإحكام حول خط استواء ${body} بالكامل. إذا زدنا طول الحبل بمقدار ${exactMeters} أمتار فقط ووزعنا الزيادة بالتساوي في الهواء حول المحيط، فكم سيرتفع الحبل عن سطح ${body}؟`,
      options,
      correctIndex,
      magicReveal: `المحيط = 2πR. عند إضافة ΔC = ${exactMeters} ≈ 2π × (${(liftCm / 100).toFixed(2)})، فإن ΔR = ΔC ÷ (2π) = ${liftLabel}! نصف قطر ${body} يُختصر تماماً من المعادلة: الارتفاع متطابق سواء لففت الحبل حول برتقالة أو حول المشتري!`,
      empowermentTip: `درب عقلك على إلغاء الثوابت الضخمة من مخيلتك عندما تقيس «التغيّر النسبي»؛ الحجم الضخم أحياناً خدعة انتباه.`,
      visualSpec: {
        kind: 'polygon-geo',
        palette,
        primaryValue: 12,
        secondaryValue: Math.round(addedMeters),
        accentColor: palette[0],
        labels: [body, `+${exactMeters}م`],
      },
    };
  }

  if (variant === 1) {
    // Symmetric dye transfer paradox
    const vol = 100 + (k % 200);
    const spoon = 5 + ((k >> 2) % 35);
    const cA = seededPick(COLOR_NAMES_AR, k);
    const cB = seededPick(COLOR_NAMES_AR, k + 2);
    const { options, correctIndex } = rotateOptions(
      'الكميتان متساويتان بالضبط دائماً دون استثناء',
      [
        `نسبة اللون ${cA} في الكأس الثاني أكبر لأننا خلطناه`,
        `نسبة اللون ${cB} في الكأس الأول أكبر دائماً`,
        'يتوقف الأمر على عدد مرات التحريك بالملعقة',
      ],
      globalId
    );
    return {
      id: globalId,
      lens: 'science',
      lensLabel: MIND_LENS_META.science.label,
      title: `تناظر السائلين (${cA} و${cB}) (#${globalId})`,
      wonderHook: 'تنقل ملعقة سائل وتُخلط جيداً ثم تعيد ملعقة، فيبدو المزيج فوضوياً لكنه متطابق بدقة ذرية!',
      prompt: `لديك كوبان في كل منهما ${vol} مل: الأول صبغة (${cA}) والثاني صبغة (${cB}). نأخذ ${spoon} مل من الأول ونضعها في الثاني ونخلط، ثم نأخذ ${spoon} مل من الخليط ونعيدها للأول. أي الكوبين يحتوي الآن على شوائب أكثر من اللون الآخر؟`,
      options,
      correctIndex,
      magicReveal: `بما أن حجم السائل في كل كوب عاد إلى ${vol} مل بالضبط، فإن كل مل من اللون ${cB} غادر الكوب الثاني ليحل محله مكاناً شاغراً، لم يستطع ملؤه سوى حجم مساوٍ تماماً من اللون ${cA} في الكوب الثاني! فالتساوي حتمي حتى لو لم تخلط جيداً.`,
      empowermentTip: `حفظ الحجوم (Conservation) يحل أعقد مسائل الخلط والاحتمالات في خطوة ذهنية واحدة!`,
      visualSpec: {
        kind: 'optical-contrast',
        palette,
        primaryValue: vol,
        secondaryValue: spoon,
        accentColor: palette[1],
        labels: [cA, cB],
      },
    };
  }

  if (variant === 2) {
    // Color & optical perception illusions (Brain Games staples)
    const illusionTypes = [
      {
        name: 'وهم رقعة الظل اللوني (Checker Shadow)',
        q: 'في خدعة «الرقعة والظل» الشهيرة في علم الأعصاب: يظهر مربع أبيض داخل ظل أسطوانة خضراء أغمق بكثير من مربع داكن تحت الضوء. عند قياس رقم اللون (RGB) للمربعين مباشرة دون ظلال، ماذا نجد؟',
        a: 'المربعان يحملان الدرجة اللونية نفسها تماماً بكود مطابق 100%',
        w: ['المربع في الظل أفتح فعلياً بنسبة 40%', 'المربع في الضوء أبيض ناصع والمظلل أسود', 'الألوان تتغير فعلياً على الشاشة عند تحريك الأسطوانة'],
        rev: 'نظامك البصري لا يقيس الفوتونات ككاميرا؛ بل يعدّل السطوع تلقائياً لتعويض الظل، فيخدع وعيك بأن اللون تغير!',
        tip: 'لا تثق بتقدير عينك للون أو السطوع وسط خلفية ملونة؛ اعزل العنصر عن محيطه لترى حقيقته.',
      },
      {
        name: 'تأثير ستروب وتضارب الدماغ (Stroop Effect)',
        q: 'عندما تُكتب كلمة «أحمر» بحبر أزرق، ثم يُطلب منك نطق لون الحبر بسرعة: لماذا يتأخر الدماغ نحو 150–300 مللي ثانية مقارنة بقراءة الكلمة؟',
        a: 'لأن القراءة التلقائية أسرع وأكثر ترسخاً في الدماغ فتُزاحم معالجة اللون الحسي',
        w: ['لأن العين تحتاج وقتاً أطول لرؤية اللون الأزرق', 'لأن الكلمات المكتوبة تحجب مستقبلات الضوء المخروطية', 'لأن الدماغ يقرأ من اليسار لليمين دائماً في الألوان'],
        rev: 'يُثبت «تأثير ستروب» صراع المسارات العصبية؛ التحكم الانتباهي يحتاج كبح الاستجابة التلقائية لصالح الملاحظة المقصودة.',
        tip: 'في ألعاب الخفة والمفاوضات، إرسال إشارة لفظية تتناقض مع إشارة بصرية يربك انتباه الخصم لثانية ذهبية!',
      },
      {
        name: 'شبكة هيرمان والنقاط الشبحية (Hermann Grid)',
        q: 'عند النظر إلى تقاطعات الخطوط البيضاء بين مربعات سوداء متراصة، نرى نقاطاً رمادية تومض وتختفي في التقاطعات الجانبية وتختفي فور النظر إليها مباشرة. ما التفسير العصبي؟',
        a: 'الكبح الجانبي (Lateral Inhibition) في خلايا شبكية العين في الرؤية المحيطية',
        w: ['انعكاس ضوء الشاشة على قرنية العين فقط', 'وجود نقاط رمادية مرسومة تختفي بالأنيميشن', 'إرهاق عضلات الجفن بسبب سرعة الرمش'],
        rev: 'الخلايا العصبية المتجاورة في الشبكية تثبط استجابة جاراتها في الرؤية الجانبية، فتخلق بقعاً وهمية لا وجود لها في الصورة!',
        tip: 'التركيز المباشر على نقطة واحدة يلغي الوهم المحيطي؛ ركّز على التفاصيل لا الانطباع الجانبي!',
      },
      {
        name: 'مثلث كانيزا الوهمي (Kanizsa Contours)',
        q: 'تُرتّب ثلاث دوائر ناقصة الزاوية وثلاث زوايا ملونة، فيرى عقلك فوراً مثلثاً أبيض ساطعاً يطفو فوقها بحواف حادة غير مرسومة إطلاقاً! كيف حدث ذلك؟',
        a: 'الدماغ يُكمل الفجوات البصرية وفق مبدأ الإغلاق (Gestalt) ويفترض وجود جسم حاجب',
        w: ['العين ترسل أشعة تحدّث الشاشة بالحواف', 'الدوائر الثلاث تدور بسرعة فتصنع خطاً', 'الضوء الأزرق المحيط ينكسر مشكلاً أضلاعاً'],
        rev: 'عقولنا تكره العشوائية والفجوات! لذلك تخترع خطوطاً ساطعة وهمية لتربط الأشكال المتفرقة في قصة بصرية متماسكة.',
        tip: 'في عرض الأفكار والتصميم: تقديم 3 تلميحات متناغمة يجعل عقل الجمهور يُكمل الصورة الكبرى بنفسه ويقتنع بها أكثر!',
      },
    ];
    const ill = seededPick(illusionTypes, k);
    const { options, correctIndex } = rotateOptions(
      ill.a,
      ill.w as [string, string, string],
      globalId
    );
    return {
      id: globalId,
      lens: 'science',
      lensLabel: MIND_LENS_META.science.label,
      title: `${ill.name} (#${globalId})`,
      wonderHook: 'عيناك تريان ما لا وجود له في البكسلات، وتنكران ما يطابق الحقيقة أمامك!',
      prompt: `${ill.q} (نموذج التجربة #${Math.floor(k / 4) + 1})`,
      options,
      correctIndex,
      magicReveal: ill.rev,
      empowermentTip: ill.tip,
      visualSpec: {
        kind: k % 2 === 0 ? 'optical-contrast' : 'optical-lines',
        palette,
        primaryValue: (k % 5) + 2,
        accentColor: palette[2],
        labels: ['وهم بصري', 'تفكيك الإدراك'],
      },
    };
  }

  // Boat anchor / ice water / wet weight paradox
  const waterPct = 90 + (k % 9); // 90..98 -> drops by 1%
  const dryMass = 1 + (k % 20); // kg dry matter
  const initialWeight = Math.round((dryMass * 100) / (100 - waterPct));
  const newWaterPct = waterPct - 1;
  const newWeight = Math.round((dryMass * 100) / (100 - newWaterPct));
  const { options, correctIndex } = rotateOptions(
    `${newWeight} كغم (هبوط هائل يبدو مستحيلاً!)`,
    [
      `${Math.round(initialWeight * 0.99)} كغم فقط`,
      `${Math.round(initialWeight - 1)} كغم`,
      `${Math.round(initialWeight * 0.95)} كغم`,
    ],
    globalId
  );
  return {
    id: globalId,
    lens: 'science',
    lensLabel: MIND_LENS_META.science.label,
    title: `مفارقة نسبة الماء الخادعة (${waterPct}% ← ${newWaterPct}%) (#${globalId})`,
    wonderHook: 'انخفضت نسبة الماء بنسبة 1% فقط، لكن الوزن الكلي انهار إلى النصف أو أقل بشكل يصدم العقل!',
    prompt: `عينة بيولوجية وزنها الكلي ${initialWeight} كغم وتتكوّن من ${waterPct}% ماءً و${100 - waterPct}% مادة صلبة جافة. بعد تبخر قليل من الماء، أصبحت نسبة الماء ${newWaterPct}% فقط. ما الوزن الكلي الجديد للعينة؟`,
    options,
    correctIndex,
    magicReveal: `المادة الجافة ثابتة ولا تتبخر: وزنها (${100 - waterPct}% من ${initialWeight}) = ${dryMass} كغم! بعد التبخر، أصبحت هذه الـ ${dryMass} كغم تمثل (${100 - newWaterPct}%) من الوزن الجديد (أي نسبة الصلب تضاعفت أو قفزت)، مما يجعل الوزن الإجمالي = ${newWeight} كغم فقط!`,
    empowermentTip: `في الإحصاء والأخبار، اسأل دائماً: «ما مقدار الجزء الثابت الحقيقي خلف النسبة المئوية؟» كي لا تنخدع بتحرك 1% ظاهرياً!`,
    visualSpec: {
      kind: 'color-stroop',
      palette,
      primaryValue: initialWeight,
      secondaryValue: newWeight,
      accentColor: palette[3],
      labels: [`${waterPct}% → ${newWaterPct}%`, `${newWeight} كغم`],
    },
  };
}

export function getMindGameByIndex(index: number): MindGameItem {
  const safeIdx = ((Math.floor(index) % TOTAL_MIND_GAMES) + TOTAL_MIND_GAMES) % TOTAL_MIND_GAMES;
  const globalId = safeIdx + 1;
  const domain = safeIdx % 6;
  const subIdx = Math.floor(safeIdx / 6);

  switch (domain) {
    case 0:
      return buildMagicGame(subIdx, globalId);
    case 1:
      return buildGeometryGame(subIdx, globalId);
    case 2:
      return buildPhilosophyGame(subIdx, globalId);
    case 3:
      return buildLogicGame(subIdx, globalId);
    case 4:
      return buildImaginationGame(subIdx, globalId);
    default:
      return buildScienceGame(subIdx, globalId);
  }
}

export function getMindGamesPage(
  page: number,
  pageSize: number,
  lensFilter: MindLens | 'all',
  searchQuery = ''
): { items: MindGameItem[]; totalMatching: number } {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  // Fast direct O(pageSize) path when no free-text search is active
  if (!normalizedQuery) {
    if (lensFilter === 'all') {
      const start = page * pageSize;
      const items: MindGameItem[] = [];
      for (let i = start; i < Math.min(TOTAL_MIND_GAMES, start + pageSize); i++) {
        items.push(getMindGameByIndex(i));
      }
      return { items, totalMatching: TOTAL_MIND_GAMES };
    }

    const domainOrder: MindLens[] = [
      'magic',
      'geometry',
      'philosophy',
      'logic',
      'imagination',
      'science',
    ];
    const domainIdx = domainOrder.indexOf(lensFilter);
    const domainCount = TOTAL_MIND_GAMES / 6; // 1800
    const start = page * pageSize;
    const items: MindGameItem[] = [];
    for (let k = start; k < Math.min(domainCount, start + pageSize); k++) {
      items.push(getMindGameByIndex(k * 6 + domainIdx));
    }
    return { items, totalMatching: domainCount };
  }

  // Search across sampled + matching records efficiently
  const matches: MindGameItem[] = [];
  const numericJump = Number(normalizedQuery.replace('#', ''));
  if (Number.isInteger(numericJump) && numericJump >= 1 && numericJump <= TOTAL_MIND_GAMES) {
    const exact = getMindGameByIndex(numericJump - 1);
    if (lensFilter === 'all' || exact.lens === lensFilter) {
      matches.push(exact);
    }
  }

  for (let i = 0; i < TOTAL_MIND_GAMES; i++) {
    if (lensFilter !== 'all') {
      const domainOrder: MindLens[] = [
        'magic',
        'geometry',
        'philosophy',
        'logic',
        'imagination',
        'science',
      ];
      if (i % 6 !== domainOrder.indexOf(lensFilter)) continue;
    }
    const g = getMindGameByIndex(i);
    if (
      g.title.toLowerCase().includes(normalizedQuery) ||
      g.prompt.toLowerCase().includes(normalizedQuery) ||
      g.wonderHook.toLowerCase().includes(normalizedQuery)
    ) {
      if (!matches.some((m) => m.id === g.id)) {
        matches.push(g);
      }
      if (matches.length >= (page + 1) * pageSize + 60) {
        // Keep search super responsive while returning deep results
        break;
      }
    }
  }

  return {
    items: matches.slice(page * pageSize, (page + 1) * pageSize),
    totalMatching: matches.length,
  };
}
