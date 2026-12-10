import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  FlaskConical,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { LabReportModal } from '../components/LabReportModal';
import { LabShell } from '../components/LabShell';
import { ThreeCanvas, ThreeSceneContext, ThreeSceneController } from '../components/ThreeCanvas';
import {
  appendLabLogs,
  clearLabLogs,
  getCompletedExperiments,
  getLabLogs,
  getLabNote,
  setLabNote,
  toggleExperimentCompleted,
} from '../data/officeMeta';
import { Material3DSimulator } from './Material3DSimulator';

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export interface ChemistryLabProps {
  studentName: string;
  dark: boolean;
  onToggleDark: () => void;
  onGoHome: () => void;
  onProgressChange?: () => void;
}

type ChemStageFilter = 'all' | 'm1' | 'm2' | 'm3' | 'sec';

interface ChemExpMeta {
  id: string;
  stage: 'm1' | 'm2' | 'm3' | 'sec';
  stageLabel: string;
  name: string;
  goal: string;
  tools: string[];
  steps: string[];
  law: string;
  concl: string;
  logHeaders: string[];
}

const CHEM_EXPS: ChemExpMeta[] = [
  {
    id: 'phy_chem_change',
    stage: 'm1',
    stageLabel: 'الأول المتوسط',
    name: '1. التمييز بين التغير الفيزيائي والتغير الكيميائي',
    goal: 'التمييز عملياً بين التغيرات الفيزيائية (حالة المادة والذوبان) والتغيرات الكيميائية (الاحتراق وتكون مادة جديدة).',
    tools: ['مكعب ثلج', 'مسحوق سكر', 'ماء', 'كأس زجاجي', 'موقد تسخين', 'قطعة ورق', 'ملعقة'],
    steps: [
      'ضع مكعب الثلج في الكأس وسخّنه بلطف، ولاحظ تحوله من صلب إلى سائل ثم غاز مع بقاء طبيعة الماء.',
      'أذب السكر في الماء وحرّكه، ثم بخّر الماء لاستعادة بلورات السكر دون تغير نوع المادة.',
      'احرق طرف قطعة الورق فوق لهب آمن وسجّل تغير اللون وتصاعد الدخان وتكون رماد جديد لا يعود ورقاً.',
    ],
    law: 'التغير الفيزيائي: يغيّر الشكل أو الحالة دون تكوّن مادة جديدة | التغير الكيميائي: ينتج مادة جديدة تختلف خواصها',
    concl: 'انصهار الجليد وتبخر الماء وذوبان السكر تغيرات فيزيائية يمكن استعادة المادة الأصلية فيها، بينما احتراق الورق تغير كيميائي ينتج رماداً ودخاناً ومادة جديدة.',
    logHeaders: ['المحطة', 'العملية', 'النتيجة', 'نوع التغير'],
  },
  {
    id: 'filtration_evap',
    stage: 'm1',
    stageLabel: 'الأول المتوسط',
    name: '2. فصل المخاليط بالترشيح والتبخير',
    goal: 'فصل مكونات مخلوط غير متجانس من رمل ناعم وملح طعام وماء باستثمار اختلاف الذوبانية.',
    tools: ['رمل ناعم', 'ملح طعام', 'ماء', 'قمع ترشيح', 'ورق ترشيح', 'كأسان زجاجيان', 'طبق تبخير', 'ساق تحريك'],
    steps: [
      'امزج الرمل والملح مع الماء في الكأس الأول وحرّك جيداً حتى يذوب الملح تماماً وتبقى حبيبات الرمل عالقة.',
      'ثبّت ورقة الترشيح داخل القمع فوق كأس نظيف واسكب المزيج ببطء لفصل الرمل الصلب عن المحلول الملحي.',
      'انقل المحلول الملحي الصافي إلى طبق التبخير وسخّنه برفق حتى يتبخر الماء وتترسب بلورات الملح.',
    ],
    law: 'الترشيح يفصل الصلب غير الذائب (الرمل) | التبخير يستخلص المذاب الصلب (ملح NaCl) من المحلول',
    concl: 'أمكن فصل الرمل غير الذائب بالترشيح عبر مسام الورقة، ثم استخلاص بلورات ملح الطعام النقية بالتبخير.',
    logHeaders: ['الخطوة', 'المادة المفصولة', 'الطريقة', 'الحالة'],
  },
  {
    id: 'acids_bases',
    stage: 'm2',
    stageLabel: 'الثاني المتوسط',
    name: '3. الكشف عن الحموض والقواعد باستخدام الكواشف',
    goal: 'تصنيف المحاليل اليومية إلى حمضية وقاعدية ومتعادلة باستخدام ورق تباع الشمس والكاشف الطبيعي.',
    tools: ['عصير ليمون', 'محلول صابون / بيكربونات', 'خل مخفف', 'ماء مقطر', 'ورق تباع الشمس أو كاشف طبيعي', 'أنابيب اختبار', 'قطّارة'],
    steps: [
      'ضع كميات متساوية من العينات في 4 أنابيب مرقّمة مع إبقاء الماء المقطر عينة مقارنة.',
      'أضف قطرتين من الكاشف أو اغمس شريط تباع الشمس في كل أنبوب وسجل تغير اللون.',
      'صنّف كل عينة إلى حمضية أو قاعدية أو متعادلة بناءً على استجابة الكاشف.',
    ],
    law: 'الحمض يحمّر ورق تباع الشمس الأزرق | القاعدة تزرّق ورق تباع الشمس الأحمر | المتعادل لا يغيّر اللون',
    concl: 'تستجيب الكواشف اللونية لاختلاف تركيز أيونات H⁺ و OH⁻؛ فيُحمرّ الليمون والخل الكاشف (حموض)، ويُزرّقه الصابون والبيكربونات (قواعد)، ويبقى الماء المقطر متعادلاً.',
    logHeaders: ['العينة', 'الكاشف', 'اللون الناتج', 'التصنيف'],
  },
  {
    id: 'reaction_rate',
    stage: 'm2',
    stageLabel: 'الثاني المتوسط',
    name: '4. سرعة التفاعل الكيميائي وتأثير مساحة السطح',
    goal: 'إثبات أن زيادة مساحة السطح المعرض للتفاعل (المسحوق مقابل القطعة الكاملة) تزيد من سرعة التفاعل الكيميائي.',
    tools: ['قرص فوار / حجر جيري', 'مسحوق مكافئ بالكتلة', 'خل أو حمض مخفف', 'كأسان متماثلان', 'ساعة إيقاف'],
    steps: [
      'ضع حجماً متساوياً من الخل المخفف في الكأسين المتماثلين.',
      'أضف القطعة الصلبة الكاملة للكأس الأول وشغّل ساعة الإيقاف لقياس زمن تصاعد الفقاعات.',
      'أضف المسحوق المكافئ بالكتلة للكأس الثاني وقِس الزمن بنفس الطريقة وقارن السرعتين.',
    ],
    law: 'سرعة التفاعل ∝ مساحة السطح المعرض للتصادم (Rate ∝ Surface Area)',
    concl: 'يتفاعل المسحوق أسرع بكثير من القطعة الصلبة الكاملة رغم تساوي الكتلة، لأن تفتيت المادة يزيد مساحة السطح المعرض لتصادمات الدقائق.',
    logHeaders: ['العينة', 'تركيز الحمض', 'زمن الانتهاء', 'سرعة الفقاعات'],
  },
  {
    id: 'co2_prep',
    stage: 'm3',
    stageLabel: 'الثالث المتوسط',
    name: '5. تحضير غاز ثنائي أكسيد الكربون والكشف عنه',
    goal: 'تحضير غاز CO₂ من تفاعل الكربونات مع الخل وتمريره في ماء الجير الرائق للكشف عنه بتكون راسب أبيض.',
    tools: ['كربونات الكالسيوم أو بيكربونات الصوديوم', 'خل مخفف', 'دورق مخروطي', 'أنبوب توصيل', 'ماء الجير الرائق', 'أنبوب اختبار'],
    steps: [
      'ضع كمية مناسبة من بيكربونات الصوديوم أو كربونات الكالسيوم داخل الدورق المخروطي، ثم أضف الخل وأغلق الفوهة بسدادة ذات أنبوب توصيل.',
      'وجّه نهاية أنبوب التوصيل إلى أنبوب اختبار يحتوي على ماء الجير الرائق لمراقبة الغاز المتصاعد.',
      'سجّل تعكّر ماء الجير نتيجة تفاعل غاز CO₂ معه ودوّن معادلة التفاعل.',
    ],
    law: 'CaCO₃ + 2CH₃COOH → Ca(CH₃COO)₂ + H₂O + CO₂↑  |  Ca(OH)₂ + CO₂ → CaCO₃↓ + H₂O',
    concl: 'يتصاعد غاز CO₂ عديم اللون، وعند مروره في ماء الجير الرائق يتفاعل معه مكوّناً كربونات الكالسيوم البيضاء غير الذائبة فيتعكر المحلول.',
    logHeaders: ['الزمن (ث)', 'حالة الفوران', 'عكارة ماء الجير', 'الملاحظة'],
  },
  {
    id: 'conductivity',
    stage: 'm3',
    stageLabel: 'الثالث المتوسط',
    name: '6. التوصيل الكهربائي للمحاليل المائية',
    goal: 'توضيح دور الأيونات الحرة الحركة في المحاليل الإلكتروليتية لنقل التيار الكهربائي مقارنة بالماء المقطر ومحلول السكر.',
    tools: ['ماء مقطر', 'محلول ملح الطعام NaCl', 'محلول سكر', 'بطارية جافة', 'مصباح صغير', 'أسلاك توصيل', 'أقطاب غرافيت', 'كأس زجاجي'],
    steps: [
      'صل البطارية والمصباح والأقطاب على التوالي واغمر طرفي القطبين في الكأس دون تلامسهما.',
      'اختبر الماء المقطر أولاً ولاحظ حالة المصباح، ثم اختبر محلول السكر.',
      'اختبر محلول ملح الطعام (مع غسل وتجفيف الأقطاب بين كل اختبار) وقارن شدة إضاءة المصباح.',
    ],
    law: 'المحاليل الإلكتروليتية (Na⁺ + Cl⁻) توصل التيار الكهربائي | الجزيئات غير المتأينة (السكر والماء النقي) لا توصل',
    concl: 'يضيء المصباح بقوة في محلول ملح الطعام لتفككه إلى أيونات حرة (Na⁺ و Cl⁻) تنقل الشحنات، بينما لا يضيء في الماء المقطر أو محلول السكر لخلوهما من الأيونات الحرة.',
    logHeaders: ['المحلول', 'التفكك الأيوني', 'التيار (mA)', 'إضاءة المصباح'],
  },
  // Secondary / Advanced 3D extensions
  {
    id: 'periodic_3d',
    stage: 'sec',
    stageLabel: 'الإعدادية (3D)',
    name: '7. الجدول الدوري وحالات المادة والذرة 3D',
    goal: 'استعراض العناصر الـ118 في جدول دوري ثلاثي الأبعاد وفحص التوزيع الإلكتروني والبنية الذرية.',
    tools: ['محاكي العناصر والذرات ثلاثي الأبعاد'],
    steps: [
      'اختر وضع الجدول الدوري أو الذرة 3D من الشريط العلوي.',
      'اضغط على أي عنصر لعرض عدده الذري وكتلته وتوزيعه الإلكتروني.',
    ],
    law: 'Z = عدد البروتونات = عدد الإلكترونات في الذرة المتعادلة',
    concl: 'يتدرج الجدول الدوري في خصائصه وفق العدد الذري وتوزيع الإلكترونات في المدارات.',
    logHeaders: ['العنصر', 'العدد الذري', 'الحالة'],
  },
  {
    id: 'vsepr_3d',
    stage: 'sec',
    stageLabel: 'الإعدادية (3D)',
    name: '8. الأشكال الهندسية للجزيئات (VSEPR) والشبكة البلورية 3D',
    goal: 'استكشاف الهندسة الفراغية للجزيئات ثلاثية الأبعاد وزوايا الروابط والبلورة الأيونية NaCl.',
    tools: ['نماذج جزيئية ثلاثية الأبعاد'],
    steps: [
      'اختر الجزيء (H₂O، CH₄، CO₂، NH₃، NaCl).',
      'دوّر المجسم بالأصبع أو الفأرة واضغط على أي ذرة لعرض خصائصها.',
    ],
    law: 'تنافر أزواج إلكترونات التكافؤ يحدد الزوايا الفراغية للجزيء',
    concl: 'تقل زاوية الرابطة بوجود أزواج إلكترونية غير رابطة مثل الماء (104.5°) مقارنة بالميثان (109.5°).',
    logHeaders: ['الجزيء', 'الشكل الفراغي', 'الزاوية'],
  },
  {
    id: 'titration',
    stage: 'sec',
    stageLabel: 'السادس الإعدادي',
    name: '9. التسحيح الحمضي-القاعدي (HCl + NaOH)',
    goal: 'تحديد نقطة التكافؤ على منحنى الـ pH عند معايرة حمض HCl بقاعدة NaOH.',
    tools: ['سحاحة NaOH', 'دورق HCl', 'دليل الفينولفثالين', 'مقياس pH'],
    steps: [
      'أضف القاعدة NaOH من السحاحة تدريجياً.',
      'راقب تغير لون الدليل عند pH = 7.',
    ],
    law: 'M₁ · V₁ = M₂ · V₂',
    concl: 'عند نقطة التكافؤ يتعادل عدد مولات H⁺ مع OH⁻ ويلوّن الفينولفثالين المحلول بالوردي الفاتح.',
    logHeaders: ['حجم NaOH (mL)', 'قراءة pH', 'الحالة'],
  },
];

interface MolAtomSpec {
  sym: string;
  color: number;
  radius: number;
  pos: [number, number, number];
  info: string;
}

interface MolSpec {
  id: string;
  formula: string;
  name: string;
  shape: string;
  angle: string;
  polarity: string;
  atoms: MolAtomSpec[];
  bonds: Array<[number, number, number]>;
}

const MOLECULES: MolSpec[] = [
  {
    id: 'h2o',
    formula: 'H₂O',
    name: 'جزيء الماء',
    shape: 'منحنٍ (Angular)',
    angle: '104.5°',
    polarity: 'قطبي',
    atoms: [
      { sym: 'O', color: 0xef4444, radius: 0.72, pos: [0, 0.25, 0], info: 'الأكسجين (O): سالبية 3.44 مع زوجين غير رابطين' },
      { sym: 'H', color: 0xf8fafc, radius: 0.42, pos: [-1.18, -0.58, 0], info: 'هيدروجين 1' },
      { sym: 'H', color: 0xf8fafc, radius: 0.42, pos: [1.18, -0.58, 0], info: 'هيدروجين 2' },
    ],
    bonds: [[0, 1, 1], [0, 2, 1]],
  },
  {
    id: 'ch4',
    formula: 'CH₄',
    name: 'جزيء الميثان',
    shape: 'رباعي الأوجه منتظم',
    angle: '109.5°',
    polarity: 'غير قطبي',
    atoms: [
      { sym: 'C', color: 0x334155, radius: 0.68, pos: [0, 0, 0], info: 'كربون مركزي (تهجين sp³)' },
      { sym: 'H', color: 0xf8fafc, radius: 0.4, pos: [0, 1.45, 0], info: 'هيدروجين 1' },
      { sym: 'H', color: 0xf8fafc, radius: 0.4, pos: [1.37, -0.48, 0], info: 'هيدروجين 2' },
      { sym: 'H', color: 0xf8fafc, radius: 0.4, pos: [-0.68, -0.48, 1.18], info: 'هيدروجين 3' },
      { sym: 'H', color: 0xf8fafc, radius: 0.4, pos: [-0.68, -0.48, -1.18], info: 'هيدروجين 4' },
    ],
    bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]],
  },
  {
    id: 'co2',
    formula: 'CO₂',
    name: 'ثنائي أكسيد الكربون',
    shape: 'خطي (Linear)',
    angle: '180°',
    polarity: 'غير قطبي',
    atoms: [
      { sym: 'C', color: 0x334155, radius: 0.64, pos: [0, 0, 0], info: 'كربون مركزي (تهجين sp)' },
      { sym: 'O', color: 0xef4444, radius: 0.7, pos: [-1.7, 0, 0], info: 'أكسجين يمين برابطة مزدوجة' },
      { sym: 'O', color: 0xef4444, radius: 0.7, pos: [1.7, 0, 0], info: 'أكسجين يسار برابطة مزدوجة' },
    ],
    bonds: [[0, 1, 2], [0, 2, 2]],
  },
  {
    id: 'nh3',
    formula: 'NH₃',
    name: 'الأمونيا',
    shape: 'هرمي ثلاثي القاعدة',
    angle: '107°',
    polarity: 'قطبي',
    atoms: [
      { sym: 'N', color: 0x3b82f6, radius: 0.68, pos: [0, 0.35, 0], info: 'نيتروجين مركزي' },
      { sym: 'H', color: 0xf8fafc, radius: 0.4, pos: [1.2, -0.45, 0], info: 'هيدروجين 1' },
      { sym: 'H', color: 0xf8fafc, radius: 0.4, pos: [-0.6, -0.45, 1.04], info: 'هيدروجين 2' },
      { sym: 'H', color: 0xf8fafc, radius: 0.4, pos: [-0.6, -0.45, -1.04], info: 'هيدروجين 3' },
    ],
    bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]],
  },
  {
    id: 'nacl',
    formula: 'NaCl',
    name: 'الشبكة البلورية لكلوريد الصوديوم',
    shape: 'بلورة مكعبة متمركزة الأوجه',
    angle: '90°',
    polarity: 'مركب أيوني',
    atoms: (() => {
      const arr: MolAtomSpec[] = [];
      for (let x = -1; x <= 1; x++) {
        for (let y = -1; y <= 1; y++) {
          for (let z = -1; z <= 1; z++) {
            const isNa = (x + y + z + 6) % 2 === 0;
            arr.push({
              sym: isNa ? 'Na⁺' : 'Cl⁻',
              color: isNa ? 0x8b5cf6 : 0x22c55e,
              radius: isNa ? 0.42 : 0.62,
              pos: [x * 1.45, y * 1.45, z * 1.45],
              info: isNa ? 'أيون الصوديوم Na⁺' : 'أيون الكلوريد Cl⁻',
            });
          }
        }
      }
      return arr;
    })(),
    bonds: [],
  },
];

function playFizzSound() {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const len = ctx.sampleRate * 0.25;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.45)) * 0.14;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 1800;
    src.connect(filt);
    filt.connect(ctx.destination);
    src.start();
  } catch {
    // ignore audio block
  }
}

const Molecule3DView: React.FC<{ mol: MolSpec; onAtomTap: (msg: string) => void }> = ({ mol, onAtomTap }) => {
  const tapRef = useRef(onAtomTap);
  tapRef.current = onAtomTap;

  const onSetup = useCallback(
    (ctx: ThreeSceneContext): ThreeSceneController => {
      const { scene, camera } = ctx;
      const root = new THREE.Group();
      scene.add(root);

      const meshes: Array<{ mesh: THREE.Mesh; info: string }> = [];
      mol.atoms.forEach((a) => {
        const mesh = new THREE.Mesh(
          new THREE.SphereGeometry(a.radius, 26, 18),
          new THREE.MeshStandardMaterial({ color: a.color, roughness: 0.25, metalness: 0.1 }),
        );
        mesh.position.set(a.pos[0], a.pos[1], a.pos[2]);
        root.add(mesh);
        meshes.push({ mesh, info: `${a.sym}: ${a.info}` });
      });

      mol.bonds.forEach(([ia, ib, order]) => {
        const p1 = new THREE.Vector3(...mol.atoms[ia].pos);
        const p2 = new THREE.Vector3(...mol.atoms[ib].pos);
        const dir = p2.clone().sub(p1);
        const len = dir.length();
        const mid = p1.clone().add(p2).multiplyScalar(0.5);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());

        for (let o = 0; o < order; o++) {
          const offset = order === 2 ? (o === 0 ? -0.11 : 0.11) : 0;
          const cyl = new THREE.Mesh(
            new THREE.CylinderGeometry(0.08, 0.08, len, 12),
            new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.3 }),
          );
          cyl.position.copy(mid);
          cyl.position.z += offset;
          cyl.quaternion.copy(q);
          root.add(cyl);
        }
      });

      const raycaster = new THREE.Raycaster();
      return {
        onFrame: (dt) => {
          root.rotation.y += dt * 0.32;
        },
        onPointerTap: (ndcX, ndcY) => {
          raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
          const hits = raycaster.intersectObjects(meshes.map((m) => m.mesh), false);
          if (hits.length > 0) {
            const found = meshes.find((m) => m.mesh === hits[0].object);
            if (found) tapRef.current(found.info);
          }
        },
      };
    },
    [mol],
  );

  return (
    <ThreeCanvas
      className="w-full h-full"
      cameraPos={[0, 2.2, mol.id === 'nacl' ? 8.8 : 5.4]}
      backgroundHex={0x0b1220}
      fogDensity={0}
      onSetup={onSetup}
      setupDeps={[mol.id]}
    />
  );
};

export const ChemistryLab: React.FC<ChemistryLabProps> = ({
  studentName,
  dark,
  onToggleDark,
  onGoHome,
  onProgressChange,
}) => {
  const [stageFilter, setStageFilter] = useState<ChemStageFilter>('all');
  const [expId, setExpId] = useState<string>('phy_chem_change');
  const [completedList, setCompletedList] = useState<string[]>(() => getCompletedExperiments('chemistry'));
  const [savedLogs, setSavedLogs] = useState<Array<Array<string | number>>>(() => getLabLogs('chemistry', 'phy_chem_change'));
  const [note, setNote] = useState<string>(() => getLabNote('chemistry', 'phy_chem_change'));
  const [reportOpen, setReportOpen] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);

  // Exp 1: Physical vs Chemical Change
  const [station1Tab, setStation1Tab] = useState<'ice' | 'sugar' | 'paper'>('ice');
  const [iceTemp, setIceTemp] = useState<number>(-5);
  const [sugarAdded, setSugarAdded] = useState(false);
  const [sugarStirred, setSugarStirred] = useState(false);
  const [sugarEvaporated, setSugarEvaporated] = useState(false);
  const [paperBurned, setPaperBurned] = useState(false);

  // Exp 2: Filtration & Evaporation
  const [mixStage, setMixStage] = useState<'init' | 'mixed' | 'filtered' | 'evaporated'>('init');
  const [evapHeat, setEvapHeat] = useState(0); // 0..100

  // Exp 3: Acids & Bases Indicators
  const [indicatorType, setIndicatorType] = useState<'litmus' | 'cabbage'>('litmus');
  const [testedTubes, setTestedTubes] = useState<Record<string, boolean>>({});
  const [tubeGuess, setTubeGuess] = useState<Record<string, string>>({});

  // Exp 4: Reaction Rate & Surface Area
  const [acidConc, setAcidConc] = useState(1.0);
  const [rateRunning, setRateRunning] = useState(false);
  const [rateTime, setRateTime] = useState(0);

  // Exp 5: CO2 Preparation & Limewater
  const [co2Started, setCo2Started] = useState(false);
  const [co2Progress, setCo2Progress] = useState(0); // 0..100 turbidity

  // Exp 6: Electrical Conductivity of Solutions
  const [condSolution, setCondSolution] = useState<'distilled' | 'sugar' | 'nacl'>('distilled');
  const [naclStrength, setNaclStrength] = useState(60); // 10..100%
  const [electrodesClean, setElectrodesClean] = useState(true);

  // Secondary 3D & Titration states
  const [molId, setMolId] = useState('h2o');
  const [atomTapInfo, setAtomTapInfo] = useState('اضغط على أي ذرة في المجسم 3D لعرض تفاصيلها.');
  const [naohVol, setNaohVol] = useState(0);

  // Animation tick
  const [animTick, setAnimTick] = useState(0);

  const visibleExps = useMemo(
    () => (stageFilter === 'all' ? CHEM_EXPS : CHEM_EXPS.filter((e) => e.stage === stageFilter)),
    [stageFilter],
  );

  const activeExp = useMemo(
    () => CHEM_EXPS.find((e) => e.id === expId) || CHEM_EXPS[0],
    [expId],
  );

  useEffect(() => {
    setSavedLogs(getLabLogs('chemistry', expId));
    setNote(getLabNote('chemistry', expId));
  }, [expId]);

  // Continuous loop for active animations (reaction rate, CO2 bubbles, ions, steam)
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setAnimTick((t) => (t + dt * 60) % 10000);

      if (expId === 'reaction_rate' && rateRunning) {
        setRateTime((rt) => {
          const next = rt + dt;
          if (next >= 28 / acidConc) {
            setRateRunning(false);
            return 28 / acidConc;
          }
          return next;
        });
      }

      if (expId === 'co2_prep' && co2Started) {
        setCo2Progress((p) => (p < 100 ? Math.min(100, p + dt * 16) : 100));
      }

      if (expId === 'filtration_evap' && mixStage === 'filtered' && evapHeat > 25) {
        setEvapHeat((h) => Math.min(100, h + dt * 14));
      }

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [expId, rateRunning, acidConc, co2Started, mixStage, evapHeat]);

  useEffect(() => {
    if (expId === 'filtration_evap' && mixStage === 'filtered' && evapHeat >= 98) {
      setMixStage('evaporated');
    }
  }, [expId, mixStage, evapHeat]);

  const recordLog = (row: Array<string | number>) => {
    setSavedLogs(appendLabLogs('chemistry', expId, [row]));
    if (!completedList.includes(expId)) {
      setCompletedList(toggleExperimentCompleted('chemistry', expId, true));
      onProgressChange?.();
    }
  };

  // Calculations
  const powderDuration = +(9 / acidConc).toFixed(1);
  const lumpDuration = +(24 / acidConc).toFixed(1);
  const powderPct = clamp((rateTime / powderDuration) * 100, 0, 100);
  const lumpPct = clamp((rateTime / lumpDuration) * 100, 0, 100);

  const condCurrentMa =
    condSolution === 'nacl' && electrodesClean
      ? Math.round(45 + naclStrength * 1.95)
      : condSolution === 'nacl'
        ? Math.round(35 + naclStrength * 1.5)
        : 0;

  const titrationPh = useMemo(() => {
    const c = 0.1;
    const va = 0.025;
    const vb = naohVol / 1000;
    const nA = c * va;
    const nB = c * vb;
    if (Math.abs(nA - nB) < 1e-6) return 7;
    if (nA > nB) return -Math.log10((nA - nB) / (va + vb));
    const pOH = -Math.log10((nB - nA) / (va + vb));
    return 14 - pOH;
  }, [naohVol]);

  const activeMol = useMemo(() => MOLECULES.find((m) => m.id === molId) || MOLECULES[0], [molId]);

  const TUBE_SAMPLES = [
    { id: 'lemon', name: 'عصير ليمون', type: 'حمض', litmusColor: '#ef4444', cabbageColor: '#f43f5e', pH: '2.4' },
    { id: 'vinegar', name: 'خل مخفف', type: 'حمض', litmusColor: '#f87171', cabbageColor: '#fb7185', pH: '3.1' },
    { id: 'water', name: 'ماء مقطر', type: 'متعادل', litmusColor: '#94a3b8', cabbageColor: '#8b5cf6', pH: '7.0' },
    { id: 'soap', name: 'بيكربونات / صابون', type: 'قاعدة', litmusColor: '#2563eb', cabbageColor: '#10b981', pH: '9.4' },
  ];

  const renderSvgStage = () => {
    const textCol = dark ? '#e2e8f0' : '#0f172a';
    const subCol = dark ? '#94a3b8' : '#475569';
    const glassStroke = dark ? '#94a3b8' : '#334155';

    // 1. Physical vs Chemical Change
    if (expId === 'phy_chem_change') {
      const iceState =
        iceTemp <= 0 ? 'صلب (مكعب ثلج)' : iceTemp < 100 ? 'سائل (ماء)' : 'غاز (بخار ماء)';
      const iceH = iceTemp <= 0 ? 52 : clamp(52 - (iceTemp / 15) * 40, 8, 52);
      const waterLevel = iceTemp <= 0 ? 18 : iceTemp < 100 ? 64 : clamp(64 - ((iceTemp - 100) / 20) * 32, 22, 64);

      return (
        <svg viewBox="0 0 920 500" className="w-full aspect-[920/500] max-h-full select-none">
          <rect x="0" y="420" width="920" height="80" fill={dark ? '#1e293b' : '#cbd5e1'} />
          <text x="460" y="34" fontSize="18" fontWeight="bold" fill={textCol} textAnchor="middle">
            مختبر التمييز بين التغير الفيزيائي والتغير الكيميائي
          </text>

          {/* Station 1: Ice Heating */}
          <g opacity={station1Tab === 'ice' ? 1 : 0.48} onClick={() => setStation1Tab('ice')} className="cursor-pointer">
            <rect x="35" y="65" width="265" height="340" rx="16" fill={dark ? '#0f172a' : '#f8fafc'} stroke={station1Tab === 'ice' ? '#0ea5e9' : glassStroke} strokeWidth={station1Tab === 'ice' ? 3 : 1.5} />
            <text x="167" y="92" fontSize="14" fontWeight="bold" fill="#0ea5e9" textAnchor="middle">1. الثلج والتسخين (فيزيائي)</text>

            {/* Bunsen Burner */}
            <rect x="132" y="352" width="70" height="14" rx="4" fill="#475569" />
            <rect x="159" y="318" width="16" height="36" fill="#64748b" />
            {iceTemp > 20 && (
              <path
                d={`M167,${316 - Math.min(26, (iceTemp - 20) * 0.25)} Q155,305 167,318 Q179,305 167,${316 - Math.min(26, (iceTemp - 20) * 0.25)}`}
                fill="#f97316"
              />
            )}

            {/* Beaker */}
            <path d="M107,145 L107,285 Q107,295 117,295 L217,295 Q227,295 227,285 L227,145" fill="#e0f2fe" fillOpacity="0.18" stroke={glassStroke} strokeWidth="3" />
            {/* Liquid */}
            <rect x="110" y={292 - waterLevel} width="114" height={waterLevel} rx="4" fill="#38bdf8" fillOpacity="0.65" />
            {/* Ice Cube */}
            {iceH > 10 && (
              <rect
                x="140"
                y={285 - waterLevel * 0.4 - iceH * 0.6}
                width={iceH}
                height={iceH}
                rx="6"
                fill="#bae6fd"
                stroke="#7dd3fc"
                strokeWidth="2"
              />
            )}
            {/* Steam */}
            {iceTemp >= 95 && [0, 1, 2, 3].map((i) => (
              <circle
                key={i}
                cx={135 + i * 22}
                cy={140 - ((animTick * 1.4 + i * 25) % 55)}
                r="7"
                fill="#cbd5e1"
                opacity="0.55"
              />
            ))}

            {/* Thermometer */}
            <rect x="242" y="135" width="12" height="145" rx="6" fill={dark ? '#1e293b' : '#fff'} stroke={glassStroke} strokeWidth="1.5" />
            <rect x="245" y={265 - clamp((iceTemp + 10) * 0.9, 5, 118)} width="6" height={clamp((iceTemp + 10) * 0.9, 5, 118)} rx="3" fill="#ef4444" />
            <text x="167" y="388" fontSize="13" fontWeight="bold" fill={textCol} textAnchor="middle">
              {iceTemp}°C — {iceState}
            </text>
          </g>

          {/* Station 2: Sugar Dissolution + Evaporation */}
          <g opacity={station1Tab === 'sugar' ? 1 : 0.48} onClick={() => setStation1Tab('sugar')} className="cursor-pointer">
            <rect x="327" y="65" width="265" height="340" rx="16" fill={dark ? '#0f172a' : '#f8fafc'} stroke={station1Tab === 'sugar' ? '#10b981' : glassStroke} strokeWidth={station1Tab === 'sugar' ? 3 : 1.5} />
            <text x="460" y="92" fontSize="14" fontWeight="bold" fill="#10b981" textAnchor="middle">2. ذوبان السكر والتبخير (فيزيائي)</text>

            {/* Beaker */}
            <path d="M395,155 L395,305 Q395,315 405,315 L515,315 Q525,315 525,305 L525,155" fill="#e0f2fe" fillOpacity="0.18" stroke={glassStroke} strokeWidth="3" />
            {!sugarEvaporated && (
              <rect x="398" y="210" width="124" height="102" rx="4" fill={sugarStirred ? '#7dd3fc' : '#38bdf8'} fillOpacity="0.55" />
            )}
            {/* Sugar crystals */}
            {sugarAdded && (!sugarStirred || sugarEvaporated) && [0, 1, 2, 3, 4, 5, 6].map((i) => (
              <rect key={i} x={415 + i * 14} y={302 - (i % 2) * 6} width="7" height="7" rx="1" fill="#f8fafc" stroke="#94a3b8" />
            ))}
            {/* Dissolved sugar molecules */}
            {sugarAdded && sugarStirred && !sugarEvaporated && [0, 1, 2, 3, 4, 5].map((i) => (
              <circle key={i} cx={418 + i * 16} cy={235 + ((animTick + i * 17) % 55)} r="3.5" fill="#fef08a" opacity="0.85" />
            ))}
            {/* Stirring Rod */}
            <line x1="485" y1="125" x2={sugarStirred ? 445 : 460} y2="295" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />

            <text x="460" y="346" fontSize="12" fontWeight="bold" fill={textCol} textAnchor="middle">
              {!sugarAdded ? 'ماء نقي بانتظار السكر' : !sugarStirred ? 'ترسّب السكر في القاع' : !sugarEvaporated ? 'محلول سكري (الطعم حلو باقٍ)' : 'تبخّر الماء وعادت بلورات السكر!'}
            </text>
            <text x="460" y="388" fontSize="12" fill={subCol} textAnchor="middle">يمكن استعادة السكر بالتبخير</text>
          </g>

          {/* Station 3: Burning Paper */}
          <g opacity={station1Tab === 'paper' ? 1 : 0.48} onClick={() => setStation1Tab('paper')} className="cursor-pointer">
            <rect x="620" y="65" width="265" height="340" rx="16" fill={dark ? '#0f172a' : '#f8fafc'} stroke={station1Tab === 'paper' ? '#ef4444' : glassStroke} strokeWidth={station1Tab === 'paper' ? 3 : 1.5} />
            <text x="752" y="92" fontSize="14" fontWeight="bold" fill="#ef4444" textAnchor="middle">3. احتراق الورق (كيميائي)</text>

            {/* Fireproof Dish */}
            <path d="M675,305 L830,305 L805,335 L700,335 Z" fill="#64748b" stroke={glassStroke} strokeWidth="2" />
            {!paperBurned ? (
              <g>
                <rect x="705" y="210" width="94" height="82" rx="4" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" transform="rotate(-6 752 251)" />
                <line x1="720" y1="230" x2="780" y2="225" stroke="#94a3b8" strokeWidth="2" />
                <line x1="722" y1="250" x2="782" y2="245" stroke="#94a3b8" strokeWidth="2" />
                <text x="752" y="280" fontSize="11" fill="#475569" textAnchor="middle">ورقة سليمة</text>
              </g>
            ) : (
              <g>
                {/* Ash pile */}
                <path d="M695,304 Q752,272 810,304 Z" fill="#1e293b" />
                <circle cx="735" cy="296" r="5" fill="#334155" />
                <circle cx="770" cy="294" r="6" fill="#0f172a" />
                {/* Smoke */}
                {[0, 1, 2, 3].map((i) => (
                  <circle
                    key={i}
                    cx={730 + i * 16 + Math.sin(animTick * 0.08 + i) * 8}
                    cy={275 - ((animTick * 1.2 + i * 32) % 95)}
                    r={8 + i * 2}
                    fill="#94a3b8"
                    opacity="0.45"
                  />
                ))}
                {/* Glowing ember */}
                <circle cx="752" cy="295" r="4" fill="#f97316" />
              </g>
            )}
            <text x="752" y="366" fontSize="12.5" fontWeight="bold" fill={paperBurned ? '#ef4444' : textCol} textAnchor="middle">
              {paperBurned ? 'تكون رماد ودخان (مادة جديدة!)' : 'اضغط زر الإشعال للملاحظة'}
            </text>
            <text x="752" y="388" fontSize="12" fill={subCol} textAnchor="middle">
              {paperBurned ? 'لا يعود الرماد ورقاً أبداً' : 'ورق سليلوز قبل الاحتراق'}
            </text>
          </g>
        </svg>
      );
    }

    // 2. Filtration & Evaporation
    if (expId === 'filtration_evap') {
      return (
        <svg viewBox="0 0 920 500" className="w-full aspect-[920/500] max-h-full select-none">
          <rect x="0" y="420" width="920" height="80" fill={dark ? '#1e293b' : '#cbd5e1'} />
          <text x="460" y="34" fontSize="18" fontWeight="bold" fill={textCol} textAnchor="middle">
            فصل مخلوط الرمل والملح والماء بالترشيح والتبخير
          </text>

          {/* Step 1: Mixing Beaker */}
          <g>
            <text x="165" y="75" fontSize="14" fontWeight="bold" fill="#0ea5e9" textAnchor="middle">1. كأس المزج (رمل + ملح + ماء)</text>
            <path d="M95,120 L95,315 Q95,330 110,330 L220,330 Q235,330 235,315 L235,120" fill="#e0f2fe" fillOpacity="0.16" stroke={glassStroke} strokeWidth="3" />
            <rect x="98" y={mixStage === 'init' ? 200 : mixStage === 'mixed' ? 200 : 285} width="134" height={mixStage === 'init' ? 127 : mixStage === 'mixed' ? 127 : 42} rx="4" fill="#38bdf8" fillOpacity="0.45" />
            {/* Sand particles */}
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <circle
                key={i}
                cx={112 + i * 15}
                cy={mixStage === 'mixed' ? 235 + Math.sin(animTick * 0.1 + i) * 35 : 318 - (i % 2) * 6}
                r="4"
                fill="#d97706"
              />
            ))}
            {/* Salt crystals before mixing */}
            {mixStage === 'init' && [0, 1, 2, 3, 4].map((i) => (
              <rect key={i} x={120 + i * 20} y="310" width="6" height="6" fill="#f8fafc" stroke="#94a3b8" />
            ))}
            <text x="165" y="365" fontSize="12" fill={textCol} textAnchor="middle">
              {mixStage === 'init' ? 'ملح ورمل في الماء' : mixStage === 'mixed' ? 'ذاب الملح وبقي الرمل عالقاً' : 'تم سكب المزيج للقمع'}
            </text>
          </g>

          {/* Arrow 1 -> 2 */}
          <path d="M258,220 L318,220" stroke="#38bdf8" strokeWidth="3" strokeDasharray="6 4" />

          {/* Step 2: Funnel + Filter Paper + Clean Beaker */}
          <g>
            <text x="455" y="75" fontSize="14" fontWeight="bold" fill="#f59e0b" textAnchor="middle">2. القمع وورقة الترشيح</text>
            {/* Stand */}
            <rect x="530" y="95" width="10" height="325" fill="#475569" />
            <rect x="495" y="408" width="80" height="12" fill="#334155" />
            <line x1="455" y1="175" x2="535" y2="175" stroke="#64748b" strokeWidth="6" />
            {/* Funnel */}
            <polygon points="390,115 520,115 466,215 444,215" fill="#e0f2fe" fillOpacity="0.22" stroke={glassStroke} strokeWidth="2.5" />
            <rect x="448" y="215" width="14" height="45" fill="#e0f2fe" fillOpacity="0.25" stroke={glassStroke} strokeWidth="2" />
            {/* Filter Paper cone */}
            <polygon points="396,118 514,118 455,205" fill="#f8fafc" fillOpacity="0.88" stroke="#cbd5e1" strokeWidth="1.5" />
            {/* Trapped Sand on Filter Paper */}
            {(mixStage === 'filtered' || mixStage === 'evaporated') && [0, 1, 2, 3, 4, 5, 6].map((i) => (
              <circle key={i} cx={426 + i * 10} cy={156 + (i % 3) * 8} r="4.2" fill="#b45309" />
            ))}
            {/* Dripping filtrate */}
            {mixStage === 'filtered' && (
              <circle cx="455" cy={265 + ((animTick * 2.5) % 45)} r="4" fill="#38bdf8" />
            )}
            {/* Clean Lower Beaker */}
            <path d="M398,280 L398,395 Q398,408 412,408 L498,408 Q512,408 512,395 L512,280" fill="#e0f2fe" fillOpacity="0.16" stroke={glassStroke} strokeWidth="3" />
            {mixStage === 'filtered' && (
              <rect x="401" y="330" width="108" height="75" rx="4" fill="#38bdf8" fillOpacity="0.55" />
            )}
            <text x="455" y="455" fontSize="12" fill={textCol} textAnchor="middle">
              {mixStage === 'filtered' || mixStage === 'evaporated' ? 'احتجزت الورقة حبيبات الرمل ومرّ المحلول الملحي' : 'بانتظار سكب المزيج'}
            </text>
          </g>

          {/* Arrow 2 -> 3 */}
          <path d="M565,220 L625,220" stroke="#10b981" strokeWidth="3" strokeDasharray="6 4" />

          {/* Step 3: Evaporating Dish + Burner */}
          <g>
            <text x="760" y="75" fontSize="14" fontWeight="bold" fill="#10b981" textAnchor="middle">3. طبق التبخير والتبلور</text>
            {/* Tripod & Burner */}
            <line x1="700" y1="265" x2="820" y2="265" stroke="#64748b" strokeWidth="5" />
            <line x1="712" y1="265" x2="698" y2="418" stroke="#475569" strokeWidth="4" />
            <line x1="808" y1="265" x2="822" y2="418" stroke="#475569" strokeWidth="4" />
            <rect x="742" y="335" width="36" height="82" fill="#475569" rx="4" />
            {(evapHeat > 20 || mixStage === 'evaporated') && (
              <path d="M760,295 Q742,320 760,335 Q778,320 760,295" fill="#f97316" />
            )}
            {/* Porcelain Dish */}
            <path d="M690,225 Q760,290 830,225 Z" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2.5" />
            {/* Salt solution evaporating */}
            {mixStage === 'filtered' && evapHeat > 0 && (
              <ellipse cx="760" cy="236" rx="52" ry="11" fill="#38bdf8" fillOpacity={clamp(1 - evapHeat / 100, 0.1, 0.7)} />
            )}
            {/* Steam */}
            {mixStage === 'filtered' && evapHeat > 30 && [0, 1, 2, 3].map((i) => (
              <circle key={i} cx={725 + i * 22} cy={210 - ((animTick * 1.6 + i * 24) % 70)} r="7" fill="#cbd5e1" opacity="0.6" />
            ))}
            {/* Precipitated White Salt Crystals */}
            {mixStage === 'evaporated' && [0, 1, 2, 3, 4, 5, 6].map((i) => (
              <rect key={i} x={726 + i * 11} y={244 + (i % 2) * 5} width="8" height="8" rx="1" fill="#ffffff" stroke="#64748b" strokeWidth="1.2" />
            ))}
            <text x="760" y="455" fontSize="12" fill={mixStage === 'evaporated' ? '#10b981' : textCol} textAnchor="middle" fontWeight="bold">
              {mixStage === 'evaporated' ? 'تبخر الماء وترسّبت بلورات الملح النقي!' : 'المحلول الصافي يُسخّن حتى التبلور'}
            </text>
          </g>
        </svg>
      );
    }

    // 3. Acids & Bases Indicators
    if (expId === 'acids_bases') {
      return (
        <svg viewBox="0 0 920 500" className="w-full aspect-[920/500] max-h-full select-none">
          <rect x="0" y="425" width="920" height="75" fill={dark ? '#1e293b' : '#cbd5e1'} />
          <text x="460" y="36" fontSize="18" fontWeight="bold" fill={textCol} textAnchor="middle">
            الكشف عن الحموض والقواعد باستخدام {indicatorType === 'litmus' ? 'ورق تباع الشمس' : 'كاشف الملفوف الأحمر الطبيعي'}
          </text>

          {/* Test tube wooden rack */}
          <rect x="95" y="340" width="730" height="22" rx="6" fill="#92400e" />
          <rect x="115" y="362" width="22" height="63" fill="#78350f" />
          <rect x="783" y="362" width="22" height="63" fill="#78350f" />
          <rect x="105" y="180" width="710" height="14" rx="4" fill="#b45309" />

          {TUBE_SAMPLES.map((s, idx) => {
            const cx = 195 + idx * 175;
            const tested = Boolean(testedTubes[s.id]);
            const liqCol = tested
              ? indicatorType === 'litmus'
                ? s.litmusColor
                : s.cabbageColor
              : s.id === 'lemon'
                ? '#fef08a'
                : s.id === 'soap'
                  ? '#e0f2fe'
                  : '#f1f5f9';

            return (
              <g
                key={s.id}
                onClick={() => {
                  setTestedTubes((prev) => ({ ...prev, [s.id]: true }));
                  playFizzSound();
                }}
                className="cursor-pointer"
              >
                {/* Tube Body */}
                <path
                  d={`M${cx - 28},115 L${cx - 28},320 A28,28 0 0,0 ${cx + 28},320 L${cx + 28},115`}
                  fill="#e0f2fe"
                  fillOpacity="0.16"
                  stroke={glassStroke}
                  strokeWidth="3"
                />
                {/* Solution inside tube */}
                <path
                  d={`M${cx - 25},215 L${cx - 25},318 A25,25 0 0,0 ${cx + 25},318 L${cx + 25},215 Z`}
                  fill={liqCol}
                  fillOpacity="0.82"
                />
                {/* Litmus strip if tested */}
                {tested && indicatorType === 'litmus' && (
                  <g>
                    <rect x={cx - 6} y="135" width="12" height="110" rx="2" fill="#e2e8f0" stroke="#64748b" />
                    <rect x={cx - 6} y="205" width="12" height="40" rx="2" fill={s.litmusColor} />
                  </g>
                )}
                {/* Label badge */}
                <text x={cx} y="98" fontSize="14" fontWeight="bold" fill={textCol} textAnchor="middle">
                  {idx + 1}. {s.name}
                </text>
                <text x={cx} y="395" fontSize="12.5" fontWeight="bold" fill={tested ? '#0ea5e9' : subCol} textAnchor="middle">
                  {tested ? `pH = ${s.pH} (${s.type})` : 'اضغط لإضافة الكاشف'}
                </text>
              </g>
            );
          })}
        </svg>
      );
    }

    // 4. Reaction Rate & Surface Area
    if (expId === 'reaction_rate') {
      const lumpRemain = clamp(1 - lumpPct / 100, 0, 1);
      const powderRemain = clamp(1 - powderPct / 100, 0, 1);
      const lumpBubbles = rateRunning && lumpRemain > 0.02 ? 4 : 0;
      const powderBubbles = rateRunning && powderRemain > 0.02 ? 14 : 0;

      return (
        <svg viewBox="0 0 920 500" className="w-full aspect-[920/500] max-h-full select-none">
          <rect x="0" y="425" width="920" height="75" fill={dark ? '#1e293b' : '#cbd5e1'} />
          <text x="460" y="35" fontSize="18" fontWeight="bold" fill={textCol} textAnchor="middle">
            تأثير مساحة السطح في سرعة التفاعل الكيميائي (نفس الكتلة ونفس حجم الخل)
          </text>

          {/* Left Beaker: Solid Whole Piece */}
          <g>
            <text x="235" y="74" fontSize="15" fontWeight="bold" fill="#0ea5e9" textAnchor="middle">
              الكأس (1): قطعة صلبة كاملة
            </text>
            <path d="M140,120 L140,340 Q140,356 156,356 L314,356 Q330,356 330,340 L330,120" fill="#e0f2fe" fillOpacity="0.16" stroke={glassStroke} strokeWidth="3.5" />
            <rect x="144" y="205" width="182" height="147" rx="6" fill="#bae6fd" fillOpacity="0.5" />
            {/* Whole tablet/limestone */}
            {lumpRemain > 0.04 && (
              <rect
                x={235 - 32 * lumpRemain}
                y={346 - 26 * lumpRemain}
                width={64 * lumpRemain}
                height={26 * lumpRemain}
                rx="6"
                fill="#f8fafc"
                stroke="#64748b"
                strokeWidth="2"
              />
            )}
            {Array.from({ length: lumpBubbles }).map((_, i) => (
              <circle
                key={i}
                cx={210 + i * 16}
                cy={330 - ((animTick * 1.4 + i * 28) % 120)}
                r="4"
                fill="#ffffff"
                opacity="0.85"
              />
            ))}
            <text x="235" y="388" fontSize="13" fontWeight="bold" fill={textCol} textAnchor="middle">
              الاكتمال: {Math.round(lumpPct)}% | {lumpRemain <= 0.02 ? `انتهى في ${lumpDuration} ث` : 'تفاعل بطيء'}
            </text>
          </g>

          {/* Center Digital Dual Stopwatch */}
          <g>
            <rect x="382" y="120" width="156" height="96" rx="14" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />
            <text x="460" y="148" fontSize="12" fill="#94a3b8" textAnchor="middle">ساعة الإيقاف الرقمية</text>
            <text x="460" y="188" fontSize="28" fontWeight="bold" fill="#38bdf8" textAnchor="middle" fontFamily="monospace">
              {rateTime.toFixed(1)} s
            </text>
          </g>

          {/* Right Beaker: Powdered */}
          <g>
            <text x="685" y="74" fontSize="15" fontWeight="bold" fill="#10b981" textAnchor="middle">
              الكأس (2): مسحوق ناعم (نفس الكتلة)
            </text>
            <path d="M590,120 L590,340 Q590,356 606,356 L764,356 Q780,356 780,340 L780,120" fill="#e0f2fe" fillOpacity="0.16" stroke={glassStroke} strokeWidth="3.5" />
            <rect x="594" y="205" width="182" height="147" rx="6" fill="#bae6fd" fillOpacity="0.5" />
            {/* Powder granules */}
            {powderRemain > 0.04 && [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <circle
                key={i}
                cx={625 + i * 17}
                cy={342 - (i % 2) * 5}
                r={5.5 * powderRemain}
                fill="#f8fafc"
                stroke="#64748b"
              />
            ))}
            {Array.from({ length: powderBubbles }).map((_, i) => (
              <circle
                key={i}
                cx={608 + ((i * 23) % 154)}
                cy={335 - ((animTick * 3.1 + i * 19) % 130)}
                r={3.5 + (i % 3)}
                fill="#ffffff"
                opacity="0.9"
              />
            ))}
            <text x="685" y="388" fontSize="13" fontWeight="bold" fill={textCol} textAnchor="middle">
              الاكتمال: {Math.round(powderPct)}% | {powderRemain <= 0.02 ? `انتهى في ${powderDuration} ث!` : 'فوران سريع جداً'}
            </text>
          </g>
        </svg>
      );
    }

    // 5. CO2 Preparation & Limewater Test
    if (expId === 'co2_prep') {
      const milkOpacity = clamp(co2Progress / 100, 0, 0.92);
      return (
        <svg viewBox="0 0 920 500" className="w-full aspect-[920/500] max-h-full select-none">
          <rect x="0" y="425" width="920" height="75" fill={dark ? '#1e293b' : '#cbd5e1'} />
          <text x="460" y="36" fontSize="18" fontWeight="bold" fill={textCol} textAnchor="middle">
            تحضير غاز ثنائي أكسيد الكربون CO₂ والكشف عنه بماء الجير الرائق
          </text>

          {/* Conical Flask (الدورق المخروطي) */}
          <path d="M265,155 L265,195 L175,375 Q170,390 190,390 L380,390 Q400,390 395,375 L305,195 L305,155" fill="#e0f2fe" fillOpacity="0.16" stroke={glassStroke} strokeWidth="3.5" />
          {/* Vinegar + Carbonate inside flask */}
          <path d="M188,348 L382,348 L394,376 Q397,388 380,388 L190,388 Q173,388 176,376 Z" fill="#fef3c7" fillOpacity={co2Started ? 0.72 : 0.35} />
          {/* White Carbonate Powder */}
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <circle key={i} cx={230 + i * 22} cy="380" r="6" fill="#ffffff" stroke="#cbd5e1" />
          ))}
          {/* Effervescence bubbles */}
          {co2Started && [0, 1, 2, 3, 4, 5, 6].map((i) => (
            <circle
              key={i}
              cx={235 + i * 18}
              cy={370 - ((animTick * 2.2 + i * 25) % 140)}
              r="4.5"
              fill="#e2e8f0"
            />
          ))}

          {/* Rubber Stopper */}
          <polygon points="258,138 312,138 306,166 264,166" fill="#334155" />

          {/* Delivery Tube */}
          <path
            d="M285,150 L285,95 Q285,80 300,80 L615,80 Q630,80 630,95 L630,335"
            fill="none"
            stroke="#94a3b8"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M285,150 L285,95 Q285,80 300,80 L615,80 Q630,80 630,95 L630,335"
            fill="none"
            stroke="#e0f2fe"
            strokeWidth="4"
            strokeLinecap="round"
          />
          {/* Gas pulses along delivery tube */}
          {co2Started && [0, 1, 2, 3].map((i) => {
            const t = ((animTick * 2 + i * 80) % 320);
            const x = 300 + t;
            return <circle key={i} cx={x} cy="80" r="3.5" fill="#38bdf8" />;
          })}

          {/* Test Tube Rack + Limewater Tube */}
          <rect x="570" y="382" width="120" height="42" rx="6" fill="#78350f" />
          <path d="M595,155 L595,355 A35,35 0 0,0 665,355 L665,155" fill="#e0f2fe" fillOpacity="0.18" stroke={glassStroke} strokeWidth="3.5" />
          {/* Limewater turning milky white */}
          <path
            d="M598,245 L598,354 A32,32 0 0,0 662,354 L662,245 Z"
            fill="#bae6fd"
            fillOpacity={0.35}
          />
          <path
            d="M598,245 L598,354 A32,32 0 0,0 662,354 L662,245 Z"
            fill="#f8fafc"
            fillOpacity={milkOpacity}
          />
          {/* CO2 bubbles emerging at tube tip */}
          {co2Started && [0, 1, 2, 3].map((i) => (
            <circle key={i} cx={622 + (i % 3) * 8} cy={332 - ((animTick * 1.8 + i * 22) % 85)} r="4" fill="#ffffff" />
          ))}

          {/* Labels */}
          <text x="285" y="415" fontSize="13" fontWeight="bold" fill={textCol} textAnchor="middle">
            دورق مخروطي: كربونات + خل مخفف
          </text>
          <text x="630" y="446" fontSize="13" fontWeight="bold" fill={co2Progress > 40 ? '#0ea5e9' : textCol} textAnchor="middle">
            ماء الجير الرائق Ca(OH)₂ — العكارة: {Math.round(co2Progress)}%
          </text>
        </svg>
      );
    }

    // 6. Electrical Conductivity of Solutions
    if (expId === 'conductivity') {
      const bulbLit = condSolution === 'nacl';
      const glowAlpha = bulbLit ? clamp(condCurrentMa / 240, 0.25, 0.95) : 0;
      return (
        <svg viewBox="0 0 920 500" className="w-full aspect-[920/500] max-h-full select-none">
          <rect x="0" y="425" width="920" height="75" fill={dark ? '#1e293b' : '#cbd5e1'} />
          <text x="460" y="34" fontSize="18" fontWeight="bold" fill={textCol} textAnchor="middle">
            التوصيل الكهربائي للمحاليل المائية ودور الأيونات الحرة
          </text>

          {/* Circuit Wires */}
          <path d="M220,175 L220,95 L420,95" fill="none" stroke="#ef4444" strokeWidth="4" />
          <path d="M480,95 L680,95 L680,220 L530,220" fill="none" stroke="#ef4444" strokeWidth="4" />
          <path d="M390,220 L220,220 L220,255" fill="none" stroke="#3b82f6" strokeWidth="4" />

          {/* Battery */}
          <rect x="175" y="175" width="90" height="80" rx="10" fill="#1e293b" stroke="#64748b" strokeWidth="2.5" />
          <text x="220" y="212" fontSize="14" fontWeight="bold" fill="#fbbf24" textAnchor="middle">بطارية 9V</text>
          <text x="220" y="236" fontSize="12" fill="#94a3b8" textAnchor="middle">+  /  −</text>

          {/* Bulb */}
          {bulbLit && (
            <circle cx="450" cy="95" r={36 + glowAlpha * 28} fill="#fde047" opacity={glowAlpha * 0.45} />
          )}
          <circle cx="450" cy="95" r="28" fill={bulbLit ? '#fef08a' : '#334155'} stroke="#64748b" strokeWidth="2.5" />
          <path d="M438,95 Q450,76 462,95" fill="none" stroke={bulbLit ? '#ea580c' : '#94a3b8'} strokeWidth="3" />
          <text x="450" y="142" fontSize="12.5" fontWeight="bold" fill={bulbLit ? '#f59e0b' : subCol} textAnchor="middle">
            {bulbLit ? `المصباح مضيء (${condCurrentMa} mA)` : 'المصباح مطفأ (0 mA)'}
          </text>

          {/* Ammeter */}
          <rect x="625" y="135" width="110" height="58" rx="10" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
          <text x="680" y="158" fontSize="11" fill="#94a3b8" textAnchor="middle">الأميتر الرقمي</text>
          <text x="680" y="182" fontSize="18" fontWeight="bold" fill="#38bdf8" textAnchor="middle" fontFamily="monospace">
            {condCurrentMa} mA
          </text>

          {/* Beaker + Graphite Electrodes */}
          <path d="M335,205 L335,395 Q335,415 355,415 L565,415 Q585,415 585,395 L585,205" fill="#e0f2fe" fillOpacity="0.16" stroke={glassStroke} strokeWidth="3.5" />
          <rect
            x="338"
            y="260"
            width="244"
            height="152"
            rx="8"
            fill={condSolution === 'distilled' ? '#bae6fd' : condSolution === 'sugar' ? '#fef3c7' : '#a7f3d0'}
            fillOpacity="0.48"
          />
          {/* Left & Right Graphite Electrodes */}
          <rect x="380" y="212" width="22" height="155" rx="4" fill="#334155" stroke="#0f172a" />
          <rect x="518" y="212" width="22" height="155" rx="4" fill="#334155" stroke="#0f172a" />
          <text x="391" y="205" fontSize="12" fontWeight="bold" fill="#3b82f6" textAnchor="middle">قطب (−)</text>
          <text x="529" y="205" fontSize="12" fontWeight="bold" fill="#ef4444" textAnchor="middle">قطب (+)</text>

          {/* Free Ions or Neutral Molecules */}
          {condSolution === 'nacl' && [0, 1, 2, 3].map((i) => {
            const drift = ((animTick * 1.3 + i * 28) % 90);
            return (
              <g key={i}>
                <circle cx={495 - drift} cy={285 + i * 30} r="10" fill="#8b5cf6" />
                <text x={495 - drift} y={289 + i * 30} fontSize="9" fontWeight="bold" fill="#fff" textAnchor="middle">Na⁺</text>
                <circle cx={420 + drift} cy={298 + i * 28} r="10" fill="#10b981" />
                <text x={420 + drift} y={302 + i * 28} fontSize="9" fontWeight="bold" fill="#fff" textAnchor="middle">Cl⁻</text>
              </g>
            );
          })}
          {condSolution === 'sugar' && [0, 1, 2, 3].map((i) => (
            <g key={i}>
              <circle cx={420 + i * 28} cy={315 + (i % 2) * 32} r="10" fill="#f59e0b" opacity="0.85" />
              <text x={420 + i * 28} y={319 + (i % 2) * 32} fontSize="8" fontWeight="bold" fill="#fff" textAnchor="middle">سكر</text>
            </g>
          ))}
        </svg>
      );
    }

    // 9. Secondary Titration
    const flaskCol = titrationPh >= 8.2 ? '#f472b6' : '#e0f2fe';
    return (
      <svg viewBox="0 0 920 500" className="w-full aspect-[920/500] max-h-full select-none">
        <rect x="0" y="425" width="920" height="75" fill={dark ? '#1e293b' : '#cbd5e1'} />
        <text x="460" y="34" fontSize="18" fontWeight="bold" fill={textCol} textAnchor="middle">
          المعايرة الحمضية-القاعدية (25 mL HCl + NaOH) — pH = {titrationPh.toFixed(2)}
        </text>
        {/* Burette */}
        <rect x="255" y="75" width="22" height="190" fill="#e0f2fe" fillOpacity="0.25" stroke={glassStroke} strokeWidth="2" />
        <rect x="257" y={80 + (naohVol / 50) * 165} width="18" height={Math.max(8, 175 - (naohVol / 50) * 165)} fill="#38bdf8" fillOpacity="0.6" />
        {/* Flask */}
        <path d="M250,285 L250,310 L210,395 L322,395 L282,310 L282,285" fill={flaskCol} fillOpacity="0.65" stroke={glassStroke} strokeWidth="3" />
        {/* Live pH Curve */}
        <rect x="430" y="85" width="430" height="295" rx="12" fill={dark ? '#0f172a' : '#ffffff'} stroke={glassStroke} strokeWidth="1.5" />
        <line x1="470" y1="340" x2="830" y2="340" stroke={subCol} strokeWidth="1.5" />
        <line x1="470" y1="115" x2="470" y2="340" stroke={subCol} strokeWidth="1.5" />
        <polyline
          fill="none"
          stroke="#8b5cf6"
          strokeWidth="3.5"
          points={Array.from({ length: 51 }, (_, v) => {
            const c = 0.1;
            const nA = c * 0.025;
            const nB = c * (v / 1000);
            const ph = Math.abs(nA - nB) < 1e-6 ? 7 : nA > nB ? -Math.log10((nA - nB) / (0.025 + v / 1000)) : 14 + Math.log10((nB - nA) / (0.025 + v / 1000));
            return `${470 + (v / 50) * 350},${340 - (clamp(ph, 0, 14) / 14) * 215}`;
          }).join(' ')}
        />
        <circle cx={470 + (naohVol / 50) * 350} cy={340 - (clamp(titrationPh, 0, 14) / 14) * 215} r="6.5" fill="#ef4444" stroke="#fff" strokeWidth="2" />
        <text x="645" y="366" fontSize="12" fill={textCol} textAnchor="middle">حجم القاعدة NaOH المضاف (mL): {naohVol.toFixed(1)}</text>
      </svg>
    );
  };

  return (
    <LabShell
      title="مختبر الكيمياء التفاعلي"
      subtitle="تجارب دليل المرحلة المتوسطة (1–6) + الإعدادية 3D"
      accentBgClass="bg-[#7c3aed] dark:bg-[#4c1d95]"
      icon={<FlaskConical className="w-4 h-4" />}
      dark={dark}
      onToggleDark={onToggleDark}
      onGoHome={onGoHome}
      stageRef={stageRef}
      isCompleted={completedList.includes(expId)}
      onToggleComplete={() => {
        setCompletedList(toggleExperimentCompleted('chemistry', expId));
        onProgressChange?.();
      }}
      onOpenReport={() => setReportOpen(true)}
      hideDesktopAside={expId === 'periodic_3d'}
      sideMenu={(closeMenu) => (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                ['all', 'كل الصفوف'],
                ['m1', 'الأول المتوسط'],
                ['m2', 'الثاني المتوسط'],
                ['m3', 'الثالث المتوسط'],
                ['sec', 'الإعدادية 3D'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setStageFilter(k);
                  const first = k === 'all' ? CHEM_EXPS[0] : CHEM_EXPS.find((x) => x.stage === k);
                  if (first) setExpId(first.id);
                }}
                className={`min-h-[38px] rounded-xl px-2.5 py-1.5 text-xs font-bold cursor-pointer ${
                  stageFilter === k
                    ? 'bg-violet-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            {visibleExps.map((ex) => {
              const active = ex.id === expId;
              const done = completedList.includes(ex.id);
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => {
                    setExpId(ex.id);
                    closeMenu();
                  }}
                  className={`w-full min-h-[44px] flex items-center justify-between gap-2 rounded-xl border p-2.5 text-right text-xs transition-colors cursor-pointer ${
                    active
                      ? 'border-violet-500 bg-violet-50 dark:bg-violet-950/50 text-violet-900 dark:text-violet-200 font-extrabold'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div>
                    <div className="text-[10px] font-bold text-violet-600 dark:text-violet-400">{ex.stageLabel}</div>
                    <div>{ex.name}</div>
                  </div>
                  {done && <span className="shrink-0 text-emerald-600 dark:text-emerald-400 font-bold">✓</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}
      headerControls={
        <div className="flex items-center gap-1.5">
          <select
            value={stageFilter}
            onChange={(e) => {
              const nf = e.target.value as ChemStageFilter;
              setStageFilter(nf);
              const first = nf === 'all' ? CHEM_EXPS[0] : CHEM_EXPS.find((x) => x.stage === nf);
              if (first) setExpId(first.id);
            }}
            className="h-8 rounded-lg bg-white/15 px-2 text-xs font-bold text-white outline-none cursor-pointer"
          >
            <option value="all" className="text-slate-900">كل الصفوف</option>
            <option value="m1" className="text-slate-900">الأول المتوسط (1–2)</option>
            <option value="m2" className="text-slate-900">الثاني المتوسط (3–4)</option>
            <option value="m3" className="text-slate-900">الثالث المتوسط (5–6)</option>
            <option value="sec" className="text-slate-900">الإعدادية 3D</option>
          </select>

          <select
            value={expId}
            onChange={(e) => setExpId(e.target.value)}
            className="h-8 max-w-[180px] sm:max-w-[270px] rounded-lg bg-white/15 px-2 text-xs font-bold text-white outline-none cursor-pointer"
          >
            {visibleExps.map((ex) => (
              <option key={ex.id} value={ex.id} className="text-slate-900">
                {ex.name}
              </option>
            ))}
          </select>
        </div>
      }
      sideControls={
        <div className="space-y-3">
          {expId === 'phy_chem_change' && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-1">
                {([['ice', '1. الثلج'], ['sugar', '2. السكر'], ['paper', '3. الورق']] as const).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setStation1Tab(k)}
                    className={`rounded-lg py-2 text-xs font-bold cursor-pointer ${station1Tab === k ? 'bg-violet-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              {station1Tab === 'ice' && (
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-bold"><span>حرارة التسخين</span><span>{iceTemp} °C</span></div>
                  <input type="range" min={-10} max={120} step={5} value={iceTemp} onChange={(e) => setIceTemp(Number(e.target.value))} className="w-full accent-violet-600" />
                  <button type="button" onClick={() => setIceTemp(-5)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 py-2 text-xs font-bold cursor-pointer">❄ تبريد وإعادة التجميد</button>
                </div>
              )}
              {station1Tab === 'sugar' && (
                <div className="space-y-2">
                  <button type="button" onClick={() => { setSugarAdded(true); setSugarEvaporated(false); }} className="w-full rounded-xl bg-sky-600 text-white py-2 text-xs font-bold cursor-pointer">🥄 أضف مسحوق السكر</button>
                  <button type="button" onClick={() => setSugarStirred(true)} disabled={!sugarAdded} className="w-full rounded-xl bg-emerald-600 text-white py-2 text-xs font-bold cursor-pointer disabled:opacity-50">🌀 تحريك المزيج حتى الذوبان</button>
                  <button type="button" onClick={() => setSugarEvaporated(true)} disabled={!sugarStirred} className="w-full rounded-xl bg-amber-600 text-white py-2 text-xs font-bold cursor-pointer disabled:opacity-50">🔥 تبخير الماء لاستعادة السكر</button>
                  <button type="button" onClick={() => { setSugarAdded(false); setSugarStirred(false); setSugarEvaporated(false); }} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 py-1.5 text-xs font-bold cursor-pointer">إعادة التجربة</button>
                </div>
              )}
              {station1Tab === 'paper' && (
                <div className="space-y-2">
                  <button type="button" onClick={() => { setPaperBurned(true); playFizzSound(); }} className="w-full rounded-xl bg-rose-600 text-white py-2.5 text-xs font-bold cursor-pointer">🔥 احرق قطعة الورق فوق اللهب</button>
                  <button type="button" onClick={() => setPaperBurned(false)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 py-2 text-xs font-bold cursor-pointer">📄 إحضار ورقة جديدة</button>
                </div>
              )}
              <button
                type="button"
                onClick={() => recordLog([
                  station1Tab === 'ice' ? 'الثلج' : station1Tab === 'sugar' ? 'السكر' : 'الورق',
                  station1Tab === 'paper' ? 'احتراق' : station1Tab === 'ice' ? `${iceTemp}°C` : 'ذوبان/تبخير',
                  station1Tab === 'paper' ? 'رماد ودخان' : 'بقاء طبيعة المادة',
                  station1Tab === 'paper' ? 'تغير كيميائي' : 'تغير فيزيائي',
                ])}
                className="w-full rounded-xl bg-emerald-600 text-white py-2 text-xs font-bold cursor-pointer"
              >
                📌 سجّل النتيجة في الجدول
              </button>
            </div>
          )}

          {expId === 'filtration_evap' && (
            <div className="space-y-2.5">
              <button type="button" onClick={() => setMixStage('mixed')} className="w-full rounded-xl bg-sky-600 text-white py-2 text-xs font-bold cursor-pointer">1️⃣ امزج الرمل والملح مع الماء وحرّك</button>
              <button type="button" onClick={() => { setMixStage('filtered'); setEvapHeat(0); }} className="w-full rounded-xl bg-amber-600 text-white py-2 text-xs font-bold cursor-pointer">2️⃣ اسكب المزيج في قمع الترشيح</button>
              <button type="button" onClick={() => { setMixStage('filtered'); setEvapHeat(60); }} className="w-full rounded-xl bg-rose-600 text-white py-2 text-xs font-bold cursor-pointer">3️⃣ سخّن المحلول في طبق التبخير</button>
              <button type="button" onClick={() => { setMixStage('init'); setEvapHeat(0); }} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 py-1.5 text-xs font-bold cursor-pointer">إعادة البداية</button>
              <button
                type="button"
                onClick={() => recordLog([
                  mixStage === 'mixed' ? 'التحريك' : mixStage === 'filtered' ? 'الترشيح' : 'التبخير',
                  mixStage === 'evaporated' ? 'بلورات الملح' : 'الرمل',
                  mixStage === 'evaporated' ? 'التسخين والتبلور' : 'ورقة الترشيح',
                  'فصل ناجح',
                ])}
                className="w-full rounded-xl bg-emerald-600 text-white py-2 text-xs font-bold cursor-pointer"
              >
                📌 سجّل مرحلة الفصل
              </button>
            </div>
          )}

          {expId === 'acids_bases' && (
            <div className="space-y-3">
              <div className="flex gap-1.5">
                <button type="button" onClick={() => setIndicatorType('litmus')} className={`flex-1 rounded-lg py-2 text-xs font-bold cursor-pointer ${indicatorType === 'litmus' ? 'bg-violet-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>ورق تباع الشمس</button>
                <button type="button" onClick={() => setIndicatorType('cabbage')} className={`flex-1 rounded-lg py-2 text-xs font-bold cursor-pointer ${indicatorType === 'cabbage' ? 'bg-violet-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>كاشف طبيعي</button>
              </div>
              <button
                type="button"
                onClick={() => {
                  const all: Record<string, boolean> = {};
                  TUBE_SAMPLES.forEach((s) => { all[s.id] = true; });
                  setTestedTubes(all);
                  playFizzSound();
                }}
                className="w-full rounded-xl bg-sky-600 text-white py-2 text-xs font-bold cursor-pointer"
              >
                💧 اختبر الأنابيب الأربعة كلها
              </button>
              <div className="space-y-1.5">
                {TUBE_SAMPLES.map((s) => (
                  <div key={s.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold">{s.name}</span>
                    <select
                      value={tubeGuess[s.id] || ''}
                      onChange={(e) => setTubeGuess((prev) => ({ ...prev, [s.id]: e.target.value }))}
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs font-bold"
                    >
                      <option value="">صنّف العينة...</option>
                      <option value="حمض">حمضي</option>
                      <option value="قاعدة">قاعدي</option>
                      <option value="متعادل">متعادل</option>
                    </select>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  const rows = TUBE_SAMPLES.map((s) => [s.name, indicatorType === 'litmus' ? 'تباع الشمس' : 'كاشف طبيعي', `pH ${s.pH}`, s.type]);
                  setSavedLogs(appendLabLogs('chemistry', expId, rows));
                  if (!completedList.includes(expId)) {
                    setCompletedList(toggleExperimentCompleted('chemistry', expId, true));
                    onProgressChange?.();
                  }
                }}
                className="w-full rounded-xl bg-emerald-600 text-white py-2 text-xs font-bold cursor-pointer"
              >
                📌 سجّل تصنيف العينات
              </button>
            </div>
          )}

          {expId === 'reaction_rate' && (
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs font-bold mb-1"><span>تركيز الخل / الحمض</span><span>{acidConc.toFixed(1)} M</span></div>
                <input type="range" min={0.5} max={2.0} step={0.25} value={acidConc} onChange={(e) => setAcidConc(Number(e.target.value))} className="w-full accent-violet-600" />
              </div>
              <button
                type="button"
                onClick={() => { setRateTime(0); setRateRunning(true); playFizzSound(); }}
                className="w-full rounded-xl bg-violet-600 text-white py-2.5 text-xs font-bold cursor-pointer"
              >
                ▶ ابدأ التفاعل وساعة الإيقاف
              </button>
              <button
                type="button"
                onClick={() => { setRateRunning(false); setRateTime(0); }}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 py-1.5 text-xs font-bold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 inline ml-1" /> تصفير
              </button>
              <button
                type="button"
                onClick={() => recordLog(['قطعة vs مسحوق', `${acidConc.toFixed(1)} M`, `${powderDuration}s / ${lumpDuration}s`, 'المسحوق أسرع'])}
                className="w-full rounded-xl bg-emerald-600 text-white py-2 text-xs font-bold cursor-pointer"
              >
                📌 سجّل المقارنة الزمنية
              </button>
            </div>
          )}

          {expId === 'co2_prep' && (
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => { setCo2Started(true); playFizzSound(); }}
                className="w-full rounded-xl bg-violet-600 text-white py-2.5 text-xs font-bold cursor-pointer"
              >
                🧪 أضف الخل وأغلق السدادة
              </button>
              <button
                type="button"
                onClick={() => { setCo2Started(false); setCo2Progress(0); }}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 py-2 text-xs font-bold cursor-pointer"
              >
                🔄 تنظيف وتجديد ماء الجير
              </button>
              <button
                type="button"
                onClick={() => recordLog([`${Math.round(co2Progress / 16)} ث`, co2Started ? 'فوران نشط' : 'ساكن', `${Math.round(co2Progress)}%`, co2Progress > 50 ? 'تعكّر ماء الجير (CO₂ موجود)' : 'بداية التفاعل'])}
                className="w-full rounded-xl bg-emerald-600 text-white py-2 text-xs font-bold cursor-pointer"
              >
                📌 سجّل ملاحظة الكشف
              </button>
            </div>
          )}

          {expId === 'conductivity' && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                {([
                  ['distilled', '1. ماء مقطر (نقي)'],
                  ['sugar', '2. محلول السكر'],
                  ['nacl', '3. محلول ملح الطعام NaCl'],
                ] as const).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setCondSolution(k)}
                    className={`w-full rounded-xl px-3 py-2 text-xs font-bold text-right cursor-pointer ${condSolution === k ? 'bg-violet-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              {condSolution === 'nacl' && (
                <div>
                  <div className="flex justify-between text-xs font-bold mb-1"><span>تركيز الملح المذاب</span><span>{naclStrength}%</span></div>
                  <input type="range" min={10} max={100} step={5} value={naclStrength} onChange={(e) => setNaclStrength(Number(e.target.value))} className="w-full accent-violet-600" />
                </div>
              )}
              <button
                type="button"
                onClick={() => setElectrodesClean(true)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 py-2 text-xs font-bold cursor-pointer"
              >
                🧽 غسل وتجفيف الأقطاب بين الاختبارات
              </button>
              <button
                type="button"
                onClick={() => recordLog([
                  condSolution === 'distilled' ? 'ماء مقطر' : condSolution === 'sugar' ? 'محلول السكر' : 'محلول ملح الطعام',
                  condSolution === 'nacl' ? 'أيونات حرة Na⁺ / Cl⁻' : 'لا توجد أيونات حرة',
                  `${condCurrentMa} mA`,
                  condSolution === 'nacl' ? 'يضيء بقوة' : 'لا يضيء',
                ])}
                className="w-full rounded-xl bg-emerald-600 text-white py-2 text-xs font-bold cursor-pointer"
              >
                📌 سجّل التوصيل الكهربائي
              </button>
            </div>
          )}

          {expId === 'vsepr_3d' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-1.5">
                {MOLECULES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMolId(m.id)}
                    className={`rounded-xl px-2.5 py-2 text-xs font-bold cursor-pointer ${molId === m.id ? 'bg-violet-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}
                  >
                    {m.formula} — {m.name}
                  </button>
                ))}
              </div>
              <div className="rounded-xl bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800 p-3 text-xs space-y-1">
                <div><strong>الشكل:</strong> {activeMol.shape} | <strong>الزاوية:</strong> {activeMol.angle}</div>
                <div className="text-violet-900 dark:text-violet-300">{atomTapInfo}</div>
              </div>
            </div>
          )}

          {expId === 'titration' && (
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs font-bold mb-1"><span>حجم NaOH المضاف</span><span>{naohVol.toFixed(1)} mL</span></div>
                <input type="range" min={0} max={50} step={0.5} value={naohVol} onChange={(e) => setNaohVol(Number(e.target.value))} className="w-full accent-violet-600" />
              </div>
              <button type="button" onClick={() => recordLog([naohVol.toFixed(1), titrationPh.toFixed(2), titrationPh >= 8.2 ? 'نهاية التسحيح' : 'مستمر'])} className="w-full rounded-xl bg-emerald-600 text-white py-2 text-xs font-bold cursor-pointer">
                📌 سجّل قراءة pH
              </button>
            </div>
          )}

          {expId === 'periodic_3d' && (
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              تفاعل مباشرة مع الجدول الدوري والذرة ثلاثية الأبعاد على المنصة واضغط على أي عنصر لعرض خصائصه الكيميائية.
            </p>
          )}
        </div>
      }
      sideReadings={
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">القياسات المسجلة ({savedLogs.length})</span>
            {savedLogs.length > 0 && (
              <button
                type="button"
                onClick={() => { clearLabLogs('chemistry', expId); setSavedLogs([]); }}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> مسح
              </button>
            )}
          </div>
          {savedLogs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-center text-xs text-slate-500">
              نفّذ التجربة واضغط «سجّل» لإضافة القراءات هنا وإدراجها في التقرير.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-[11px] text-center tabular-nums">
                <thead className="bg-slate-100 dark:bg-slate-800">
                  <tr>{activeExp.logHeaders.map((h, i) => <th key={i} className="p-1.5">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {savedLogs.map((r, i) => (
                    <tr key={i} className="border-t border-slate-100 dark:border-slate-800">
                      {r.map((c, j) => <td key={j} className="p-1.5">{c}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      }
      sideExplain={
        <div className="space-y-3 text-xs leading-relaxed">
          <div className="rounded-xl bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800 p-3">
            <div className="text-[11px] font-bold text-violet-700 dark:text-violet-300 mb-0.5">{activeExp.stageLabel}</div>
            <h3 className="font-extrabold text-sm text-violet-950 dark:text-white">{activeExp.name}</h3>
            <p className="mt-1">{activeExp.goal}</p>
          </div>
          <div>
            <div className="font-bold mb-1">الأدوات والمواد:</div>
            <p className="text-slate-600 dark:text-slate-300">{activeExp.tools.join('، ')}.</p>
          </div>
          <div>
            <div className="font-bold mb-1">خطوات العمل (حسب الدليل):</div>
            <ol className="list-decimal pr-4 space-y-1">
              {activeExp.steps.map((s, i) => <li key={i}>{s}</li>)}
            </ol>
          </div>
          <div dir="ltr" className="rounded-xl bg-slate-900 text-violet-200 p-2.5 font-mono-num text-[11px]">
            {activeExp.law}
          </div>
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3">
            <div className="font-bold text-emerald-900 dark:text-emerald-300 mb-1">الاستنتاج العلمي:</div>
            <p>{activeExp.concl}</p>
          </div>
        </div>
      }
      sideNotes={
        <textarea
          rows={6}
          value={note}
          onChange={(e) => { setNote(e.target.value); setLabNote('chemistry', expId, e.target.value); }}
          placeholder="اكتب مشاهداتك واستنتاجك الكيميائي ليُحفظ في دفترك..."
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-xs leading-relaxed"
        />
      }
    >
      {expId === 'periodic_3d' ? (
        <Material3DSimulator />
      ) : expId === 'vsepr_3d' ? (
        <div className="w-full min-h-[340px] h-full flex flex-col">
          <div className="flex-1 min-h-[300px]">
            <Molecule3DView mol={activeMol} onAtomTap={setAtomTapInfo} />
          </div>
          <div className="lg:hidden p-3 bg-slate-900 text-violet-200 text-xs border-t border-slate-800 space-y-1">
            <div className="font-bold">{activeMol.formula} — {activeMol.name} ({activeMol.shape} | {activeMol.angle})</div>
            <div>{atomTapInfo}</div>
          </div>
        </div>
      ) : (
        <div className="w-full lg:h-full flex flex-col items-center justify-center p-2 sm:p-4 gap-3">
          {renderSvgStage()}
          <div className="lg:hidden w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-xs space-y-2 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-extrabold text-violet-700 dark:text-violet-300">{activeExp.name}</span>
              <span className="text-[11px] text-slate-500">{activeExp.stageLabel}</span>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-2.5 leading-relaxed text-slate-700 dark:text-slate-200">
              {expId === 'phy_chem_change' && (
                station1Tab === 'ice'
                  ? `المحطة 1 (الثلج): الحرارة ${iceTemp}°C — الحالة: ${iceTemp <= 0 ? 'صلب' : iceTemp < 100 ? 'سائل' : 'بخار ماء'} (تغير فيزيائي).`
                  : station1Tab === 'sugar'
                    ? `المحطة 2 (السكر): ${!sugarAdded ? 'أضف السكر ثم حرّك' : !sugarStirred ? 'ترسّب السكر في القاع' : !sugarEvaporated ? 'محلول سكري متجانس' : 'تبخر الماء واستعيدت بلورات السكر'} (تغير فيزيائي).`
                    : `المحطة 3 (الورق): ${paperBurned ? 'احترق الورق وتكون رماد ودخان (تغير كيميائي لا رجعة فيه).' : 'ورقة سليمة قبل الاحتراق.'}`
              )}
              {expId === 'filtration_evap' && `المرحلة الحالية: ${mixStage === 'init' ? 'مخلوط رمل وملح وماء' : mixStage === 'mixed' ? 'تم المزج: ذاب الملح وبقي الرمل عالقاً' : mixStage === 'filtered' ? 'الترشيح: حجز الرمل ومرور المحلول الملحي' : 'التبخير: ترسّبت بلورات الملح النقي'}.`}
              {expId === 'acids_bases' && `الكاشف: ${indicatorType === 'litmus' ? 'ورق تباع الشمس' : 'الملفوف الأحمر'} — تم اختبار ${Object.values(testedTubes).filter(Boolean).length} من 4 أنابيب.`}
              {expId === 'reaction_rate' && `الزمن: ${rateTime.toFixed(1)} ث | تركيز الحمض: ${acidConc.toFixed(1)} M | قطعة (${lumpDuration} ث) مقابل مسحوق (${powderDuration} ث).`}
              {expId === 'co2_prep' && `حالة التفاعل: ${co2Started ? `فوران نشط — تعكّر ماء الجير ${Math.round(co2Progress)}%` : 'أضف الخل لبدء تصاعد CO₂'}.`}
              {expId === 'conductivity' && `المحلول: ${condSolution === 'distilled' ? 'ماء مقطر' : condSolution === 'sugar' ? 'محلول السكر' : 'محلول ملح الطعام'} — شدة التيار: ${condCurrentMa} mA (${condSolution === 'nacl' ? 'المصباح يضيء لوجود أيونات حرة' : 'لا يضيء'}).`}
              {expId === 'titration' && `حجم NaOH المضاف: ${naohVol.toFixed(1)} mL | قيمة pH: ${titrationPh.toFixed(2)} (${titrationPh >= 8.2 ? 'نقطة التكافؤ — تغير لون الدليل' : 'وسط حمضي'}).`}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">اضغط «التحكم» من الشريط السفلي لتنفيذ الخطوات أو «القياسات» للعرض في الجدول.</p>
          </div>
        </div>
      )}

      <LabReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        labId="chemistry"
        expId={activeExp.id}
        defaultTitle={activeExp.name}
        stageLabel={activeExp.stageLabel}
        studentName={studentName}
        goal={activeExp.goal}
        law={activeExp.law}
        tools={activeExp.tools}
        defaultObservations={note}
        defaultConclusion={activeExp.concl}
        logHeaders={activeExp.logHeaders}
        savedLogs={savedLogs}
        stageRef={stageRef}
        accentColorHex="#7c3aed"
      />
    </LabShell>
  );
};
