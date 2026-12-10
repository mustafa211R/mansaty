import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Dna, Trash2 } from 'lucide-react';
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

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export interface BiologyLabProps {
  studentName: string;
  dark: boolean;
  onToggleDark: () => void;
  onGoHome: () => void;
  onProgressChange?: () => void;
}

type BioStageFilter = 'all' | 'm1' | 'm2' | 'm3' | 'sec';

interface BioExpMeta {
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

const BIO_EXPS: BioExpMeta[] = [
  {
    id: 'cell_microscope',
    stage: 'm1',
    stageLabel: 'الأول المتوسط',
    name: '7. فحص الخلية النباتية والخلية الحيوانية بالمجهر الضوئي',
    goal: 'تحضير شريحة قشرة البصل ومسحة الفم ومقارنة الجدار الخلوي والنواة والسيتوبلازم بالمجهر الضوئي و3D.',
    tools: ['مجهر ضوئي مركب', 'شرائح وأغطية زجاجية', 'قشرة بصل رقيقة', 'مسحة فم', 'قطارة ماء', 'صبغة يود أو أزرق الميثيلين'],
    steps: [
      'افرد طبقة رقيقة من البشرة الداخلية للبصل على شريحة مع قطرة ماء ثم أضف الصبغة وضع غطاء الشريحة بزاوية مائلة لتجنب الفقاعات.',
      'افحص الشريحة بدءاً من العدسة الصغرى (40×) ثم المتوسطة (100×) والكبرى (400×)، وحدد الجدار الخلوي والنواة والسيتوبلازم.',
      'افحص الخلية الحيوانية وقارن غياب الجدار الخلوي والشكل غير المنتظم في الخلية الحيوانية.',
    ],
    law: 'الخلية النباتية: جدار خلوي + فجوة مركزية كبيرة + شكل هندسي | الخلية الحيوانية: غشاء بلازمي مرن دون جدار خلوي',
    concl: 'تمتلك الخلية النباتية جداراً خلوياً سليلوزياً يمنحها شكلاً مضلعاً منتظماً وفجوة عصارية كبيرة، بينما تفتقر الخلية الحيوانية للجدار الخلوي.',
    logHeaders: ['العينة', 'التكبير', 'الجدار الخلوي', 'التراكيب المرئية'],
  },
  {
    id: 'seed_growth',
    stage: 'm1',
    stageLabel: 'الأول المتوسط',
    name: '8. نمو البذور وتأثير الماء والضوء',
    goal: 'مقارنة نسبة الإنبات وطول الجذير والسويقة لبذور الفاصوليا/الحمص في ظروف: مضاء رطب، معتم رطب، وجاف.',
    tools: ['بذور فاصوليا أو حمص سليمة', 'أطباق صغيرة', 'قطن مبلل وجاف', 'ماء', 'مصدر ضوء'],
    steps: [
      'ضع كمية متساوية من القطن في ثلاثة أوعية ووزّع عدداً متماثلاً من البذور في كل وعاء.',
      'اجعل المجموعة الأولى في مكان مضيء رطب، والثانية معتمة رطبة، والثالثة جافة للمقارنة.',
      'راقب البذور يومياً وسجّل نسبة الإنبات وطول الجذير والسويقة.',
    ],
    law: 'الإنبات السليم يتطلب: الماء + الأكسجين + الحرارة المناسبة + الضوء لنمو السويقة الخضراء',
    concl: 'الماء ضروري لبدء إنبات البذور وانتفاخ الجنين، بينما يحدد الضوء اخضرار الأوراق واستقامة السويقة؛ فالبذور المعتمة تصفر وتطول سويقها بحثاً عن الضوء.',
    logHeaders: ['اليوم', 'نسبة الإنبات (مضاء رطب)', 'طول الجذير (سم)', 'طول السويقة (سم)'],
  },
  {
    id: 'transpiration',
    stage: 'm2',
    stageLabel: 'الثاني المتوسط',
    name: '9. ملاحظة النتح في النباتات الورقية',
    goal: 'إثبات فقدان النبات للماء على شكل بخار عبر الثغور وتكثفه كقطرات على الجدار الداخلي لكيس شفاف.',
    tools: ['نبتة صغيرة في أصيص', 'كيس بلاستيكي شفاف', 'خيط ربط', 'غطاء مانع لتبخر التربة', 'ميزان'],
    steps: [
      'غطِّ التربة في الأصيص بغطاء مانع للتبخر المباشر حتى يقتصر الفقد المائي على الأجزاء الهوائية.',
      'ضع كيساً بلاستيكياً شفافاً وجافاً حول مجموعة من الأوراق واربطه برفق دون خنق الساق.',
      'راقب تكوّن قطرات الماء على الجدار الداخلي للكيس وسجل انخفاض كتلة الأصيص عبر الزمن.',
    ],
    law: 'النتح = فقدان الماء كبخار عبر الثغور | يزداد بزيادة الضوء والحرارة ويقل بالرطوبة العالية',
    concl: 'تتجمع قطرات الماء داخل الكيس نتيجة تبخر الماء من ثغور الأوراق وتكثفه على البلاستيك، مما يؤكد قيام الأوراق بعملية النتح.',
    logHeaders: ['الزمن (ساعة)', 'الحرارة (°C)', 'نسبة الرطوبة', 'الماء المفقود (g)'],
  },
  {
    id: 'leaf_starch',
    stage: 'm2',
    stageLabel: 'الثاني المتوسط',
    name: '10. الكشف عن النشاء في الأوراق النباتية',
    goal: 'اختبار تكوّن النشاء في الأوراق المعرضة للضوء بإزالة الكلوروفيل وتفاعل اليود مقارنة بجزء مظلل.',
    tools: ['ورقة نبات خضراء', 'محلول اليود', 'كحول إيثيلي', 'حمام مائي ساخن', 'طبق بتري', 'ملقط'],
    steps: [
      'اغمر الورقة في الماء الساخن لإيقاف النشاط الحيوي وتليين الأنسجة.',
      'انقل الورقة إلى الكحول داخل حمام مائي دافئ (بعيداً عن اللهب المكشوف) لإزالة الكلوروفيل تدريجياً.',
      'اشطف الورقة بالماء الدافئ وابسطها في طبق بتري ثم أضف قطرات اليود ولاحظ التحول للون الأزرق الداكن.',
    ],
    law: 'الضوء + CO₂ + الماء → سكريات ← تُخزَّن كنشاء + محلول اليود → لون أزرق داكن / بنفسجي',
    concl: 'تتحول المناطق المعرّضة للضوء فقط إلى اللون الأزرق الداكن عند إضافة اليود لاحتوائها على النشاء الناتج عن البناء الضوئي، بينما لا يتغير لون الجزء المظلل.',
    logHeaders: ['الخطوة', 'حالة الورقة', 'استجابة اليود', 'الاستنتاج'],
  },
  {
    id: 'bone_joints',
    stage: 'm3',
    stageLabel: 'الثالث المتوسط',
    name: '11. دراسة بنية العظم والغضروف والمفاصل',
    goal: 'المقارنة بين النسيج العظمي الصلب والنسيج الغضروفي المرن والتعرف على أنواع المفاصل ودورها في تقليل الاحتكاك.',
    tools: ['نماذج تشريحية ومجهرية للعظم والغضروف', 'مخطط الجهاز الهيكلي', 'مجسم مفصل 3D'],
    steps: [
      'افحص الشريحة المجهرية لتحديد الفروق بين النسيج العظمي الصلب (قنوات هافرس) والغضروف المرن.',
      'اختر نوع المفصل (الكروي أو الرزي أو المحوري) وحرك زاوية الثني لملاحظة اتجاه الحركة المسموح به.',
      'اختبر إزالة الغضروف والسائل الزلالي لملاحظة دورهما الحاسم في تقليل الاحتكاك وحماية العظام.',
    ],
    law: 'المفصل الرزي: حركة بمستوى واحد (الركبة) | المفصل الكروي: حركة بكل الاتجاهات (الكتف) | الغضروف يقلل الاحتكاك',
    concl: 'يجمع الهيكل العظمي بين صلابة العظام ومرونة الغضاريف والسائل الزلالي داخل المفاصل لتسهيل الحركة دون تآكل.',
    logHeaders: ['المفصل', 'الزاوية', 'حالة الغضروف', 'الحركة المسموح بها'],
  },
  {
    id: 'pulse_breathing',
    stage: 'm3',
    stageLabel: 'الثالث المتوسط',
    name: '12. قياس معدل التنفس والنبض قبل الجهد البدني وبعده',
    goal: 'رصد استجابة القلب والجهاز التنفسي لزيادة حاجة العضلات للأكسجين أثناء النشاط البدني وبعد الراحة.',
    tools: ['ساعة توقيت', 'جهاز تخطيط النبض والتنفس', 'دفتر تسجيل البيانات'],
    steps: [
      'اجلس بهدوء وقس عدد مرات الشهيق والزفير وعدد نبضات القلب خلال دقيقة واحدة كقراءة راحة.',
      'قم بنشاط بدني خفيف ومضبوط (مشي سريع / صعود درج لمدة دقيقة).',
      'أعد قياس التنفس والنبض مباشرة بعد التمرين ثم بعد دقيقتين من الراحة وقارن النتائج.',
    ],
    law: 'زيادة المجهود البدني ← زيادة استهلاك O₂ وإنتاج CO₂ ← ارتفاع معدل النبض والتنفس لإيصال الأكسجين',
    concl: 'يرتفع كل من معدل النبض ومعدل التنفس بشكل واضح مباشرة بعد الجهد البدني لتزويد العضلات بالأكسجين والتخلص من CO₂، ثم يعودان تدريجياً نحو المعدل الطبيعي أثناء الراحة.',
    logHeaders: ['الحالة', 'النبض (نبضة/دقيقة)', 'التنفس (مرة/دقيقة)', 'التقييم'],
  },
  // Secondary extensions
  {
    id: 'photosynth',
    stage: 'sec',
    stageLabel: 'الإعدادية (إضافي)',
    name: '13. سرعة البناء الضوئي في نبات الإيلوديا (Elodea)',
    goal: 'حساب معدل تصاعد فقاعات الأكسجين بدلالة شدة الضوء وتركيز CO₂ ودرجة الحرارة.',
    tools: ['نبات مائي Elodea', 'مصباح متدرج المسافة', 'محلول بيكربونات'],
    steps: [
      'غيّر شدة الإضاءة وتركيز CO₂ ودرجة الحرارة.',
      'راقب تغير عدد فقاعات الأكسجين المتصاعدة في الدقيقة.',
    ],
    law: '6CO₂ + 6H₂O + ضوء → C₆H₁₂O₆ + 6O₂↑',
    concl: 'يزداد معدل البناء الضوئي بزيادة شدة الضوء وتركيز CO₂ حتى حد التشبع، وتقل الكفاءة فوق 38°C.',
    logHeaders: ['الضوء (%)', 'الحرارة (°C)', 'الفقاعات / دقيقة'],
  },
  {
    id: 'genetics_blood',
    stage: 'sec',
    stageLabel: 'الإعدادية (إضافي)',
    name: '14. الوراثة المندلية (مربع بانيت) وفصائل الدم ABO / Rh',
    goal: 'حساب النسب الوراثية والظاهرية في مربع بانيت وفحص توافق نقل الدم.',
    tools: ['مربع بانيت التفاعلي', 'مختبر مطابقة فصائل الدم'],
    steps: [
      'اختر الطرز الوراثية للأب والأم لملاحظة النسب المندلية.',
      'اختبر توافق نقل الدم بين المتبرع والمستقبل.',
    ],
    law: 'الأليل السائد يظهر في الطراز النقي والهجين | O⁻ معطي عام و AB⁺ مستلم عام',
    concl: 'يتبع توريث الصفات المندلية قوانين الانعزال، ويعتمد توافق الدم على عدم تفاعل المستضدات مع الأجسام المضادة.',
    logHeaders: ['التجربة', 'المعطيات', 'النتيجة'],
  },
];

// 3D Cell Explorer
const Cell3DView: React.FC<{ cellType: 'animal' | 'plant'; onPickOrganelle: (info: string) => void }> = ({
  cellType,
  onPickOrganelle,
}) => {
  const pickRef = useRef(onPickOrganelle);
  pickRef.current = onPickOrganelle;

  const onSetup = useCallback(
    (ctx: ThreeSceneContext): ThreeSceneController => {
      const { scene, camera } = ctx;
      const root = new THREE.Group();
      scene.add(root);

      const pickables: Array<{ mesh: THREE.Object3D; info: string }> = [];

      if (cellType === 'plant') {
        const wall = new THREE.Mesh(
          new THREE.BoxGeometry(5.6, 3.8, 4.4),
          new THREE.MeshPhysicalMaterial({ color: 0x16a34a, transparent: true, opacity: 0.25, roughness: 0.4 }),
        );
        root.add(wall);
        pickables.push({ mesh: wall, info: 'الجدار الخلوي: جدار سليلوزي صلب يحمي الخلية النباتية ويعطيها شكلاً هندسياً.' });

        const vac = new THREE.Mesh(
          new THREE.SphereGeometry(1.35, 24, 18),
          new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65, roughness: 0.15 }),
        );
        vac.scale.set(1.25, 0.85, 1);
        vac.position.set(-0.6, 0, 0);
        root.add(vac);
        pickables.push({ mesh: vac, info: 'الفجوة المركزية: تخزن الماء والأملاح وتحفظ ضغط الامتلاء للخلية.' });

        for (let i = 0; i < 4; i++) {
          const ch = new THREE.Mesh(
            new THREE.CapsuleGeometry(0.32, 0.55, 8, 12),
            new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.35 }),
          );
          ch.position.set(1.5 - i * 0.9, i % 2 === 0 ? 1.15 : -1.15, (i % 2 === 0 ? 1 : -1) * 1.1);
          ch.rotation.z = Math.PI / 2;
          root.add(ch);
          pickables.push({ mesh: ch, info: 'البلاستيدة الخضراء: تحوي الكلوروفيل وتُجري عملية البناء الضوئي.' });
        }
      } else {
        const mem = new THREE.Mesh(
          new THREE.SphereGeometry(3.2, 32, 24),
          new THREE.MeshPhysicalMaterial({ color: 0xfb7185, transparent: true, opacity: 0.24, roughness: 0.3 }),
        );
        mem.scale.set(1.15, 0.9, 1);
        root.add(mem);
        pickables.push({ mesh: mem, info: 'الغشاء البلازمي: غشاء رقيق شبه منفذ يحيط بالخلية الحيوانية.' });
      }

      const nuc = new THREE.Mesh(
        new THREE.SphereGeometry(1.0, 28, 20),
        new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.3 }),
      );
      nuc.position.set(cellType === 'plant' ? 1.35 : 0, 0.2, 0);
      root.add(nuc);
      pickables.push({ mesh: nuc, info: 'النواة: مركز التحكم الوراثي وتحتوي على الـ DNA.' });

      for (let i = 0; i < 3; i++) {
        const mito = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.24, 0.5, 8, 12),
          new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 }),
        );
        mito.position.set(-1.3 + i * 1.1, -0.8 + (i % 2) * 1.3, 1.0 - i * 0.7);
        mito.rotation.set(0.5, i, 0.6);
        root.add(mito);
        pickables.push({ mesh: mito, info: 'الميتوكوندريا: بيوت الطاقة التي تولد ATP بالتنفس الخلوي.' });
      }

      const raycaster = new THREE.Raycaster();
      return {
        onFrame: (dt) => {
          root.rotation.y += dt * 0.25;
        },
        onPointerTap: (ndcX, ndcY) => {
          raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
          const hits = raycaster.intersectObjects(pickables.map((p) => p.mesh), false);
          if (hits.length > 0) {
            const found = pickables.find((p) => p.mesh === hits[0].object);
            if (found) pickRef.current(found.info);
          }
        },
      };
    },
    [cellType],
  );

  return (
    <ThreeCanvas
      className="w-full h-full"
      cameraPos={[0, 3.2, 9]}
      backgroundHex={0x0b1220}
      fogDensity={0.01}
      onSetup={onSetup}
      setupDeps={[cellType]}
    />
  );
};

// 3D Joint Model for Exp 11
const Joint3DView: React.FC<{ jointType: 'ball' | 'hinge' | 'pivot'; angle: number; hasCartilage: boolean }> = ({
  jointType,
  angle,
  hasCartilage,
}) => {
  const angleRef = useRef(angle);
  angleRef.current = angle;

  const onSetup = useCallback(
    (ctx: ThreeSceneContext): ThreeSceneController => {
      const { scene } = ctx;
      const root = new THREE.Group();
      scene.add(root);

      const boneMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 });
      const cartMat = new THREE.MeshStandardMaterial({
        color: hasCartilage ? 0x38bdf8 : 0xef4444,
        roughness: hasCartilage ? 0.15 : 0.85,
      });

      const upperBone = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 3.2, 20), boneMat);
      upperBone.position.set(0, 1.9, 0);
      root.add(upperBone);

      if (jointType === 'ball') {
        const socket = new THREE.Mesh(
          new THREE.SphereGeometry(1.05, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
          cartMat,
        );
        socket.position.set(0, 0.45, 0);
        socket.rotation.x = Math.PI;
        root.add(socket);
      } else {
        const condyle = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 1.6, 20), cartMat);
        condyle.rotation.z = Math.PI / 2;
        condyle.position.set(0, 0.25, 0);
        root.add(condyle);
      }

      const lowerPivot = new THREE.Group();
      lowerPivot.position.set(0, 0.1, 0);
      root.add(lowerPivot);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.78, 22, 18), cartMat);
      lowerPivot.add(head);

      const lowerBone = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.5, 3.2, 20), boneMat);
      lowerBone.position.set(0, -1.7, 0);
      lowerPivot.add(lowerBone);

      return {
        onFrame: () => {
          const rad = (angleRef.current * Math.PI) / 180;
          if (jointType === 'pivot') {
            lowerPivot.rotation.set(0, rad, 0);
          } else if (jointType === 'ball') {
            lowerPivot.rotation.set(rad * 0.6, 0, rad * 0.4);
          } else {
            lowerPivot.rotation.set(rad, 0, 0);
          }
        },
      };
    },
    [jointType, hasCartilage],
  );

  return (
    <ThreeCanvas
      className="w-full h-full"
      cameraPos={[5, 2, 6.5]}
      backgroundHex={0x0b1220}
      fogDensity={0.01}
      onSetup={onSetup}
      setupDeps={[jointType, hasCartilage]}
    />
  );
};

export const BiologyLab: React.FC<BiologyLabProps> = ({
  studentName,
  dark,
  onToggleDark,
  onGoHome,
  onProgressChange,
}) => {
  const [stageFilter, setStageFilter] = useState<BioStageFilter>('all');
  const [expId, setExpId] = useState<string>('cell_microscope');
  const [completedList, setCompletedList] = useState<string[]>(() => getCompletedExperiments('biology'));
  const [savedLogs, setSavedLogs] = useState<Array<Array<string | number>>>(() => getLabLogs('biology', 'cell_microscope'));
  const [note, setNote] = useState<string>(() => getLabNote('biology', 'cell_microscope'));
  const [reportOpen, setReportOpen] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);

  // Exp 7: Cell & Microscope
  const [cellMode, setCellMode] = useState<'onion' | 'cheek' | '3d_plant' | '3d_animal'>('onion');
  const [mag, setMag] = useState<40 | 100 | 400 | 1000>(400);
  const [focus, setFocus] = useState(85);
  const [stained, setStained] = useState(true);
  const [cell3DInfo, setCell3DInfo] = useState('اضغط على أي عضية داخل الخلية ثلاثية الأبعاد لعرض وظيفتها.');
  const scopeCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Exp 8: Seed Growth
  const [seedDay, setSeedDay] = useState(5);

  // Exp 9: Transpiration
  const [transHours, setTransHours] = useState(4);
  const [transLight, setTransLight] = useState(80);
  const [transTemp, setTransTemp] = useState(28);

  // Exp 10: Leaf Starch
  const [starchStep, setStarchStep] = useState<'fresh' | 'boiled' | 'alcohol' | 'rinsed' | 'iodine'>('fresh');
  const [hasDarkStrip, setHasDarkStrip] = useState(true);

  // Exp 11: Bones & Joints
  const [jointType, setJointType] = useState<'ball' | 'hinge' | 'pivot'>('hinge');
  const [jointAngle, setJointAngle] = useState(45);
  const [hasCartilage, setHasCartilage] = useState(true);
  const [jointView3D, setJointView3D] = useState(false);

  // Exp 12: Pulse & Breathing
  const [actPhase, setActPhase] = useState<'rest' | 'exercise' | 'recovery'>('rest');
  const [tick, setTick] = useState(0);

  // Secondary: Photosynthesis & Genetics
  const [lightLvl, setLightLvl] = useState(75);
  const [co2Lvl, setCo2Lvl] = useState(50);
  const [bioTemp, setBioTemp] = useState(26);
  const [pFather, setPFather] = useState<'AA' | 'Aa' | 'aa'>('Aa');
  const [pMother, setPMother] = useState<'AA' | 'Aa' | 'aa'>('Aa');
  const [donorBlood, setDonorBlood] = useState('O-');
  const [recBlood, setRecBlood] = useState('A+');

  const visibleExps = useMemo(
    () => (stageFilter === 'all' ? BIO_EXPS : BIO_EXPS.filter((e) => e.stage === stageFilter)),
    [stageFilter],
  );
  const activeExp = useMemo(() => BIO_EXPS.find((e) => e.id === expId) || BIO_EXPS[0], [expId]);

  useEffect(() => {
    setSavedLogs(getLabLogs('biology', expId));
    setNote(getLabNote('biology', expId));
  }, [expId]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setTick((t) => (t + dt * 60) % 10000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Draw Procedural Microscope Field
  useEffect(() => {
    if (expId !== 'cell_microscope' || cellMode === '3d_plant' || cellMode === '3d_animal') return;
    const cv = scopeCanvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const w = cv.width;
    const h = cv.height;
    const cx = w / 2;
    const cy = h / 2;
    const r = Math.min(w, h) * 0.44;
    const blurPx = Math.max(0, (100 - focus) * 0.08);

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, r);
    grad.addColorStop(0, '#f8fafc');
    grad.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.filter = blurPx > 0.2 ? `blur(${blurPx.toFixed(1)}px)` : 'none';

    const scale = mag === 40 ? 0.45 : mag === 100 ? 0.78 : mag === 400 ? 1.35 : 2.15;

    if (cellMode === 'onion') {
      const cw = 90 * scale;
      const ch = 48 * scale;
      for (let row = -5; row <= 5; row++) {
        for (let col = -4; col <= 4; col++) {
          const x = cx + col * cw + (row % 2 ? cw / 2 : 0) - cw / 2;
          const y = cy + row * ch - ch / 2;
          ctx.fillStyle = stained ? 'rgba(254, 240, 138, 0.45)' : 'rgba(226, 232, 240, 0.35)';
          ctx.strokeStyle = stained ? '#a16207' : '#64748b';
          ctx.lineWidth = Math.max(2, 2.5 * scale * 0.7);
          ctx.fillRect(x, y, cw, ch);
          ctx.strokeRect(x, y, cw, ch);
          // Central vacuole hint
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x + cw * 0.14, y + ch * 0.18, cw * 0.72, ch * 0.64);
          // Nucleus stained by iodine
          ctx.fillStyle = stained ? '#92400e' : '#94a3b8';
          ctx.beginPath();
          ctx.arc(x + cw * 0.75, y + ch * 0.5, 6.2 * scale, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      for (let i = 0; i < 9; i++) {
        const ox = cx + Math.sin(i * 2.1) * 85 * (scale > 1.2 ? 0.9 : 1);
        const oy = cy + Math.cos(i * 1.7) * 75 * (scale > 1.2 ? 0.9 : 1);
        ctx.fillStyle = stained ? 'rgba(147, 197, 253, 0.5)' : 'rgba(203, 213, 225, 0.42)';
        ctx.strokeStyle = stained ? '#2563eb' : '#64748b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(ox, oy, 36 * scale, 28 * scale, i * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Nucleus stained with methylene blue
        ctx.fillStyle = stained ? '#1e3a8a' : '#64748b';
        ctx.beginPath();
        ctx.arc(ox + 4, oy, 7.5 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(`التكبير: ${mag}× | ${cellMode === 'onion' ? 'قشرة البصل (نباتية)' : 'مسحة الفم (حيوانية)'}`, 16, 26);
  }, [expId, cellMode, mag, focus, stained]);

  const recordLog = (row: Array<string | number>) => {
    setSavedLogs(appendLabLogs('biology', expId, [row]));
    if (!completedList.includes(expId)) {
      setCompletedList(toggleExperimentCompleted('biology', expId, true));
      onProgressChange?.();
    }
  };

  // Calculations
  const seedGermLight = Math.min(100, Math.max(0, (seedDay - 1) * 16));
  const seedRadicleLight = +(Math.max(0, (seedDay - 1) * 0.65)).toFixed(1);
  const seedShootLight = +(Math.max(0, (seedDay - 2) * 0.85)).toFixed(1);

  const transLossG = +((transHours * (transLight / 100) * (transTemp / 25)) * 1.45).toFixed(1);

  const actBpm = actPhase === 'rest' ? 72 : actPhase === 'exercise' ? 128 : 88;
  const actResp = actPhase === 'rest' ? 16 : actPhase === 'exercise' ? 32 : 20;

  const photoRate = useMemo(() => {
    const tFactor = bioTemp < 10 || bioTemp > 42 ? 0.1 : Math.exp(-Math.pow((bioTemp - 28) / 14, 2));
    return Math.round(clamp((lightLvl / 100) * (co2Lvl / 100) * tFactor * 72, 0, 72));
  }, [lightLvl, co2Lvl, bioTemp]);

  const punnett = useMemo(() => {
    const f = pFather.split('');
    const m = pMother.split('');
    const cells: string[] = [];
    for (const a of f) {
      for (const b of m) {
        cells.push([a, b].sort().join(''));
      }
    }
    const dom = cells.filter((c) => c.includes('A')).length;
    return { cells, domPct: Math.round((dom / 4) * 100), recPct: Math.round(((4 - dom) / 4) * 100) };
  }, [pFather, pMother]);

  const bloodCompatible = useMemo(() => {
    const parse = (bt: string) => ({
      abo: bt.replace('+', '').replace('-', ''),
      rh: bt.includes('+'),
    });
    const d = parse(donorBlood);
    const r = parse(recBlood);
    if (d.rh && !r.rh) return { ok: false, reason: 'تجلط Rh: المتبرع موجب Rh والمستلم سالب Rh.' };
    if (d.abo === 'O' || r.abo === 'AB' || d.abo === r.abo) {
      return { ok: true, reason: 'نقل دم آمن ومتوافق مناعياً.' };
    }
    return { ok: false, reason: 'تجلط ABO: الأجسام المضادة عند المستلم تهاجم مستضدات المتبرع.' };
  }, [donorBlood, recBlood]);

  const renderSvgStage = () => {
    const textCol = dark ? '#e2e8f0' : '#0f172a';
    const subCol = dark ? '#94a3b8' : '#475569';
    const strokeCol = dark ? '#94a3b8' : '#334155';

    // Exp 8: Seed Growth
    if (expId === 'seed_growth') {
      const dishes = [
        { title: '1. مضاء + قطن رطب', root: seedRadicleLight, shoot: seedShootLight, leafCol: '#16a34a', stemCol: '#22c55e', wet: true, darkMode: false },
        { title: '2. معتم + قطن رطب', root: +(seedRadicleLight * 0.85).toFixed(1), shoot: +(seedShootLight * 1.25).toFixed(1), leafCol: '#eab308', stemCol: '#fde047', wet: true, darkMode: true },
        { title: '3. قطن جاف (مقارنة)', root: 0, shoot: 0, leafCol: '#94a3b8', stemCol: '#94a3b8', wet: false, darkMode: false },
      ];
      return (
        <svg viewBox="0 0 920 500" className="w-full aspect-[920/500] max-h-full select-none">
          <rect x="0" y="425" width="920" height="75" fill={dark ? '#1e293b' : '#cbd5e1'} />
          <text x="460" y="34" fontSize="18" fontWeight="bold" fill={textCol} textAnchor="middle">
            نمو البذور وتأثير الماء والضوء — اليوم {seedDay}
          </text>

          {dishes.map((d, idx) => {
            const cx = 175 + idx * 285;
            const rootPx = d.root * 12;
            const shootPx = d.shoot * 16;
            return (
              <g key={d.title}>
                {d.darkMode && (
                  <rect x={cx - 115} y="65" width="230" height="335" rx="16" fill="#020617" opacity="0.65" />
                )}
                <text x={cx} y="88" fontSize="14" fontWeight="bold" fill={d.darkMode ? '#fde047' : textCol} textAnchor="middle">
                  {d.title}
                </text>
                {/* Dish */}
                <path d={`M${cx - 90},320 L${cx - 90},370 Q${cx - 90},384 ${cx - 75},384 L${cx + 75},384 Q${cx + 90},384 ${cx + 90},370 L${cx + 90},320`} fill="#e0f2fe" fillOpacity="0.18" stroke={strokeCol} strokeWidth="2.5" />
                {/* Cotton */}
                <rect x={cx - 86} y="342" width="172" height="38" rx="10" fill={d.wet ? '#bae6fd' : '#f1f5f9'} />
                {/* Two Bean Seeds */}
                {[-32, 32].map((off, si) => (
                  <g key={si}>
                    {/* Radicle (Root) */}
                    {rootPx > 2 && (
                      <path d={`M${cx + off},342 Q${cx + off - 6},${342 + rootPx * 0.5} ${cx + off + 4},${Math.min(378, 342 + rootPx)}`} fill="none" stroke="#fef3c7" strokeWidth="3.5" />
                    )}
                    {/* Shoot */}
                    {shootPx > 2 && (
                      <g>
                        <path d={`M${cx + off},336 Q${cx + off + 5},${336 - shootPx * 0.5} ${cx + off},${336 - shootPx}`} fill="none" stroke={d.stemCol} strokeWidth="4" />
                        <ellipse cx={cx + off - 10} cy={336 - shootPx} rx="12" ry="6" fill={d.leafCol} transform={`rotate(-25 ${cx + off - 10} ${336 - shootPx})`} />
                        <ellipse cx={cx + off + 10} cy={336 - shootPx} rx="12" ry="6" fill={d.leafCol} transform={`rotate(25 ${cx + off + 10} ${336 - shootPx})`} />
                      </g>
                    )}
                    {/* Seed Coat */}
                    <ellipse cx={cx + off} cy="340" rx="12" ry="8" fill="#92400e" />
                  </g>
                ))}
                <text x={cx} y="410" fontSize="12" fontWeight="bold" fill={d.darkMode ? '#f8fafc' : textCol} textAnchor="middle">
                  الجذير: {d.root} سم | السويقة: {d.shoot} سم
                </text>
              </g>
            );
          })}
        </svg>
      );
    }

    // Exp 9: Transpiration
    if (expId === 'transpiration') {
      const dropCount = Math.min(24, Math.round(transLossG * 1.4));
      return (
        <svg viewBox="0 0 920 500" className="w-full aspect-[920/500] max-h-full select-none">
          <rect x="0" y="425" width="920" height="75" fill={dark ? '#1e293b' : '#cbd5e1'} />
          <text x="460" y="34" fontSize="18" fontWeight="bold" fill={textCol} textAnchor="middle">
            ملاحظة النتح في النباتات الورقية — فقد الماء خلال {transHours} ساعات
          </text>

          {/* Digital Scale under Pot */}
          <rect x="285" y="388" width="230" height="36" rx="8" fill="#0f172a" stroke="#10b981" strokeWidth="2" />
          <text x="400" y="412" fontSize="15" fontWeight="bold" fill="#34d399" textAnchor="middle" fontFamily="monospace">
            الكتلة: {(650 - transLossG).toFixed(1)} g (فقد: -{transLossG} g)
          </text>

          {/* Pot + Soil Seal */}
          <polygon points="335,285 465,285 445,388 355,388" fill="#b45309" stroke="#78350f" strokeWidth="2.5" />
          {/* Soil evaporation cover */}
          <rect x="330" y="278" width="140" height="12" rx="4" fill="#475569" />
          <text x="400" y="328" fontSize="11" fill="#fef3c7" textAnchor="middle">التربة مغطاة لمنع</text>
          <text x="400" y="344" fontSize="11" fill="#fef3c7" textAnchor="middle">التبخر المباشر</text>

          {/* Plant Stem & Leaves */}
          <line x1="400" y1="278" x2="400" y2="145" stroke="#15803d" strokeWidth="7" strokeLinecap="round" />
          {[
            [355, 200, -25], [445, 195, 25], [360, 155, -20], [440, 150, 20], [400, 125, 0],
          ].map(([lx, ly, rot], i) => (
            <ellipse key={i} cx={lx} cy={ly} rx="32" ry="15" fill="#22c55e" stroke="#15803d" strokeWidth="2" transform={`rotate(${rot} ${lx} ${ly})`} />
          ))}

          {/* Transparent Plastic Bag tied around leaves */}
          <path
            d="M310,120 Q310,75 400,75 Q490,75 490,120 L480,252 Q440,262 400,252 Q360,262 320,252 Z"
            fill="#bae6fd"
            fillOpacity="0.24"
            stroke="#38bdf8"
            strokeWidth="2.5"
            strokeDasharray="6 3"
          />
          {/* Tie String */}
          <line x1="382" y1="252" x2="418" y2="252" stroke="#ef4444" strokeWidth="4" />

          {/* Condensed Water Droplets inside Bag */}
          {Array.from({ length: dropCount }).map((_, i) => (
            <circle
              key={i}
              cx={326 + ((i * 37) % 148)}
              cy={102 + ((i * 29) % 135)}
              r={2.5 + (i % 3)}
              fill="#38bdf8"
              opacity="0.88"
            />
          ))}

          {/* Info Callout */}
          <rect x="570" y="130" width="290" height="175" rx="16" fill={dark ? '#0f172a' : '#ffffff'} stroke="#10b981" strokeWidth="2" />
          <text x="715" y="162" fontSize="14" fontWeight="bold" fill="#10b981" textAnchor="middle">النتيجة اللحظية</text>
          <text x="715" y="196" fontSize="13" fill={textCol} textAnchor="middle">قطرات الماء المتكثفة: {dropCount} قطرة ظاهرة</text>
          <text x="715" y="226" fontSize="13" fill={textCol} textAnchor="middle">الماء المفقود عبر الثغور: {transLossG} غرام</text>
          <text x="715" y="258" fontSize="12" fill={subCol} textAnchor="middle">الإضاءة {transLight}% | الحرارة {transTemp}°C</text>
        </svg>
      );
    }

    // Exp 10: Leaf Starch Test
    if (expId === 'leaf_starch') {
      const exposedFill =
        starchStep === 'fresh'
          ? '#16a34a'
          : starchStep === 'boiled'
            ? '#65a30d'
            : starchStep === 'alcohol' || starchStep === 'rinsed'
              ? '#fef3c7'
              : '#1e1b4b';
      const maskedFill = starchStep === 'iodine' ? '#b45309' : exposedFill;
      return (
        <svg viewBox="0 0 920 500" className="w-full aspect-[920/500] max-h-full select-none">
          <rect x="0" y="425" width="920" height="75" fill={dark ? '#1e293b' : '#cbd5e1'} />
          <text x="460" y="34" fontSize="18" fontWeight="bold" fill={textCol} textAnchor="middle">
            الكشف عن النشاء في الأوراق النباتية بمحلول اليود
          </text>

          {/* Petri Dish */}
          <ellipse cx="460" cy="255" rx="220" ry="125" fill="#e0f2fe" fillOpacity="0.2" stroke={strokeCol} strokeWidth="3.5" />
          <ellipse cx="460" cy="245" rx="212" ry="115" fill="none" stroke={strokeCol} strokeWidth="1.5" />

          {/* Leaf inside Petri Dish */}
          <path d="M310,250 Q460,155 610,250 Q460,345 310,250 Z" fill={exposedFill} stroke="#475569" strokeWidth="2.5" />
          {/* Masked Strip Region */}
          {hasDarkStrip && (
            <rect x="425" y="198" width="70" height="104" fill={maskedFill} opacity="0.92" />
          )}
          {/* Leaf Midrib */}
          <line x1="310" y1="250" x2="610" y2="250" stroke="#94a3b8" strokeWidth="3" />

          {hasDarkStrip && (
            <text x="460" y="176" fontSize="12" fontWeight="bold" fill="#f59e0b" textAnchor="middle">
              منطقة كانت مغطاة بشريط أسود (مظللة)
            </text>
          )}
          <text x="460" y="406" fontSize="14" fontWeight="bold" fill={textCol} textAnchor="middle">
            {starchStep === 'fresh' && '1. ورقة خضراء طازجة'}
            {starchStep === 'boiled' && '2. بعد الغمر في الماء الساخن (توقيف النشاط الحيوي)'}
            {starchStep === 'alcohol' && '3. داخل حمام الكحول الدافئ (إزالة الكلوروفيل)'}
            {starchStep === 'rinsed' && '4. شطف بالماء الدافئ في طبق بتري'}
            {starchStep === 'iodine' && '5. بعد إضافة اليود: أزرق داكن في المعرّض للضوء، وبني في المظلل!'}
          </text>
        </svg>
      );
    }

    // Exp 11: Bones & Joints 2D
    if (expId === 'bone_joints') {
      const rad = (jointAngle * Math.PI) / 180;
      const dx = Math.sin(rad) * 135;
      const dy = Math.cos(rad) * 135;
      return (
        <svg viewBox="0 0 920 500" className="w-full aspect-[920/500] max-h-full select-none">
          <rect x="0" y="425" width="920" height="75" fill={dark ? '#1e293b' : '#cbd5e1'} />
          <text x="460" y="34" fontSize="18" fontWeight="bold" fill={textCol} textAnchor="middle">
            دراسة بنية العظم والغضروف والمفاصل ({jointType === 'hinge' ? 'مفصل رزي - الركبة' : jointType === 'ball' ? 'مفصل كروي - الكتف' : 'مفصل محوري'})
          </text>

          {/* Left: Joint Kinematics */}
          <line x1="255" y1="100" x2="255" y2="235" stroke="#f1f5f9" strokeWidth="32" strokeLinecap="round" />
          <line x1="255" y1="100" x2="255" y2="235" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
          <line x1="255" y1="245" x2={255 + dx} y2={245 + dy} stroke="#f1f5f9" strokeWidth="28" strokeLinecap="round" />
          <circle cx="255" cy="240" r="24" fill={hasCartilage ? '#38bdf8' : '#ef4444'} stroke="#0f172a" strokeWidth="2" />
          <text x="255" y="405" fontSize="13" fontWeight="bold" fill={hasCartilage ? '#0ea5e9' : '#ef4444'} textAnchor="middle">
            {hasCartilage ? 'الغضروف والسائل الزلالي يقللان الاحتكاك' : 'بدون غضروف: احتكاك وتآكل مؤلم!'}
          </text>

          {/* Right: Microscopic Comparison (Bone vs Cartilage) */}
          <g>
            <rect x="480" y="95" width="380" height="275" rx="16" fill={dark ? '#0f172a' : '#ffffff'} stroke={strokeCol} strokeWidth="2" />
            <text x="670" y="124" fontSize="14" fontWeight="bold" fill={textCol} textAnchor="middle">مقارنة نسيج العظم والغضروف</text>
            {/* Bone Haversian Canal */}
            <circle cx="575" cy="220" r="58" fill="#fef3c7" stroke="#b45309" strokeWidth="2.5" />
            <circle cx="575" cy="220" r="38" fill="none" stroke="#d97706" strokeWidth="1.5" strokeDasharray="5 4" />
            <circle cx="575" cy="220" r="14" fill="#ef4444" />
            <text x="575" y="302" fontSize="12" fontWeight="bold" fill={textCol} textAnchor="middle">النسيج العظمي (قناة هافرس)</text>
            <text x="575" y="322" fontSize="11" fill={subCol} textAnchor="middle">أملاح الكالسيوم تمنح الصلابة</text>

            {/* Cartilage Chondrocytes */}
            <circle cx="765" cy="220" r="58" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2.5" />
            {[[-18, -16], [16, -12], [0, 18]].map(([ox, oy], i) => (
              <circle key={i} cx={765 + ox} cy={220 + oy} r="10" fill="#38bdf8" stroke="#0369a1" />
            ))}
            <text x="765" y="302" fontSize="12" fontWeight="bold" fill={textCol} textAnchor="middle">النسيج الغضروفي المرن</text>
            <text x="765" y="322" fontSize="11" fill={subCol} textAnchor="middle">يمتص الصدمات ويحمي المفاصل</text>
          </g>
        </svg>
      );
    }

    // Exp 12: Pulse & Breathing
    if (expId === 'pulse_breathing') {
      const breathWave = Math.sin(tick * (actResp / 120));
      const lungScale = 1 + breathWave * 0.14;
      const ecgPts = Array.from({ length: 65 }, (_, i) => {
        const phase = ((i * 0.16 + tick * (actBpm / 380)) % 3.2);
        const spike = phase > 1.3 && phase < 1.5 ? -36 : phase >= 1.5 && phase < 1.7 ? 16 : 0;
        return `${455 + i * 6.2},${210 + spike}`;
      }).join(' ');
      return (
        <svg viewBox="0 0 920 500" className="w-full aspect-[920/500] max-h-full select-none">
          <rect x="0" y="425" width="920" height="75" fill={dark ? '#1e293b' : '#cbd5e1'} />
          <text x="460" y="34" fontSize="18" fontWeight="bold" fill={textCol} textAnchor="middle">
            معدل التنفس والنبض — {actPhase === 'rest' ? 'حالة الراحة' : actPhase === 'exercise' ? 'بعد الجهد البدني مباشرة' : 'بعد دقيقتين راحة'}
          </text>

          {/* Animated Lungs */}
          <g transform={`translate(230 225) scale(${lungScale})`}>
            <rect x="-10" y="-110" width="20" height="55" fill="#94a3b8" rx="4" />
            <path d="M-12,-65 Q-85,-55 -75,45 Q-65,85 -12,60 Z" fill="#fb7185" stroke="#e11d48" strokeWidth="2.5" />
            <path d="M12,-65 Q85,-55 75,45 Q65,85 12,60 Z" fill="#fb7185" stroke="#e11d48" strokeWidth="2.5" />
          </g>
          <text x="230" y="355" fontSize="15" fontWeight="bold" fill="#10b981" textAnchor="middle">
            معدل التنفس: {actResp} مرة / دقيقة
          </text>

          {/* Live ECG / Pulse Monitor */}
          <rect x="435" y="105" width="430" height="205" rx="16" fill="#0f172a" stroke="#10b981" strokeWidth="2.5" />
          <text x="650" y="136" fontSize="13" fontWeight="bold" fill="#94a3b8" textAnchor="middle">مؤشر نبض القلب اللحظي (ECG)</text>
          <polyline fill="none" stroke="#22c55e" strokeWidth="3" points={ecgPts} />
          <text x="650" y="285" fontSize="22" fontWeight="bold" fill="#34d399" textAnchor="middle" fontFamily="monospace">
            {actBpm} نبضة / دقيقة (BPM)
          </text>
        </svg>
      );
    }

    // Secondary: Photosynthesis
    if (expId === 'photosynth') {
      const numB = Math.min(18, Math.round(photoRate / 4));
      return (
        <svg viewBox="0 0 920 500" className="w-full aspect-[920/500] max-h-full select-none">
          <rect x="0" y="425" width="920" height="75" fill={dark ? '#1e293b' : '#cbd5e1'} />
          <text x="460" y="34" fontSize="18" fontWeight="bold" fill={textCol} textAnchor="middle">
            سرعة البناء الضوئي في نبات الإيلوديا — {photoRate} فقاعة O₂ / دقيقة
          </text>
          <circle cx="195" cy="195" r="46" fill="#fde047" opacity={clamp(lightLvl / 100, 0.15, 1)} />
          <path d="M405,125 L405,375 Q405,392 425,392 L585,392 Q605,392 605,375 L605,125" fill="#e0f2fe" fillOpacity="0.16" stroke={strokeCol} strokeWidth="3.5" />
          <rect x="409" y="190" width="192" height="198" rx="6" fill="#38bdf8" fillOpacity="0.38" />
          <line x1="505" y1="365" x2="505" y2="245" stroke="#15803d" strokeWidth="6" />
          {Array.from({ length: numB }).map((_, i) => (
            <circle key={i} cx={485 + ((i * 19) % 42)} cy={245 - ((tick * 1.6 + i * 25) % 85)} r="4" fill="#ffffff" />
          ))}
        </svg>
      );
    }

    // Secondary: Genetics Punnett + Blood
    return (
      <svg viewBox="0 0 920 500" className="w-full aspect-[920/500] max-h-full select-none">
        <text x="460" y="34" fontSize="18" fontWeight="bold" fill={textCol} textAnchor="middle">
          مربع بانيت ({pFather} × {pMother}) ومطابقة فصائل الدم
        </text>
        <g transform="translate(95 95)">
          <rect x="75" y="0" width="105" height="50" fill="#10b981" rx="8" />
          <text x="127" y="32" fontSize="18" fontWeight="bold" fill="#fff" textAnchor="middle">{pFather[0]}</text>
          <rect x="190" y="0" width="105" height="50" fill="#10b981" rx="8" />
          <text x="242" y="32" fontSize="18" fontWeight="bold" fill="#fff" textAnchor="middle">{pFather[1]}</text>
          <rect x="0" y="60" width="65" height="90" fill="#0284c7" rx="8" />
          <text x="32" y="112" fontSize="18" fontWeight="bold" fill="#fff" textAnchor="middle">{pMother[0]}</text>
          <rect x="0" y="160" width="65" height="90" fill="#0284c7" rx="8" />
          <text x="32" y="212" fontSize="18" fontWeight="bold" fill="#fff" textAnchor="middle">{pMother[1]}</text>
          {punnett.cells.map((c, idx) => {
            const r = Math.floor(idx / 2);
            const col = idx % 2;
            const dom = c.includes('A');
            return (
              <g key={idx}>
                <rect x={75 + col * 115} y={60 + r * 100} width="105" height="90" rx="10" fill={dom ? '#d1fae5' : '#fef3c7'} stroke={dom ? '#059669' : '#d97706'} strokeWidth="2.5" />
                <text x={127 + col * 115} y={114 + r * 100} fontSize="22" fontWeight="bold" fill="#0f172a" textAnchor="middle">{c}</text>
              </g>
            );
          })}
          <text x="180" y="288" fontSize="13" fontWeight="bold" fill={textCol} textAnchor="middle">
            الصفة السائدة: {punnett.domPct}% | المتنحية: {punnett.recPct}%
          </text>
        </g>

        <g transform="translate(495 110)">
          <rect x="0" y="0" width="350" height="250" rx="18" fill={dark ? '#0f172a' : '#ffffff'} stroke={bloodCompatible.ok ? '#10b981' : '#ef4444'} strokeWidth="3" />
          <text x="175" y="40" fontSize="15" fontWeight="bold" fill={textCol} textAnchor="middle">فحص نقل الدم ({donorBlood} ← {recBlood})</text>
          <text x="175" y="135" fontSize="26" fontWeight="bold" fill={bloodCompatible.ok ? '#10b981' : '#ef4444'} textAnchor="middle">
            {bloodCompatible.ok ? 'متوافق وآمن ✓' : 'تجلط ورفض مناعي ✕'}
          </text>
          <text x="175" y="185" fontSize="12.5" fill={subCol} textAnchor="middle">{bloodCompatible.reason}</text>
        </g>
      </svg>
    );
  };

  return (
    <LabShell
      title="مختبر الأحياء التفاعلي"
      subtitle="تجارب دليل المرحلة المتوسطة (7–12) + الوراثة والخلية 3D"
      accentBgClass="bg-[#059669] dark:bg-[#064e3b]"
      icon={<Dna className="w-4 h-4" />}
      dark={dark}
      onToggleDark={onToggleDark}
      onGoHome={onGoHome}
      stageRef={stageRef}
      isCompleted={completedList.includes(expId)}
      onToggleComplete={() => {
        setCompletedList(toggleExperimentCompleted('biology', expId));
        onProgressChange?.();
      }}
      onOpenReport={() => setReportOpen(true)}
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
                  const first = k === 'all' ? BIO_EXPS[0] : BIO_EXPS.find((x) => x.stage === k);
                  if (first) setExpId(first.id);
                }}
                className={`min-h-[38px] rounded-xl px-2.5 py-1.5 text-xs font-bold cursor-pointer ${
                  stageFilter === k
                    ? 'bg-emerald-600 text-white'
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
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 font-extrabold'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div>
                    <div className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">{ex.stageLabel}</div>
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
              const nf = e.target.value as BioStageFilter;
              setStageFilter(nf);
              const first = nf === 'all' ? BIO_EXPS[0] : BIO_EXPS.find((x) => x.stage === nf);
              if (first) setExpId(first.id);
            }}
            className="h-8 rounded-lg bg-white/15 px-2 text-xs font-bold text-white outline-none cursor-pointer"
          >
            <option value="all" className="text-slate-900">كل الصفوف</option>
            <option value="m1" className="text-slate-900">الأول المتوسط (7–8)</option>
            <option value="m2" className="text-slate-900">الثاني المتوسط (9–10)</option>
            <option value="m3" className="text-slate-900">الثالث المتوسط (11–12)</option>
            <option value="sec" className="text-slate-900">الإعدادية (إضافي)</option>
          </select>

          <select
            value={expId}
            onChange={(e) => setExpId(e.target.value)}
            className="h-8 max-w-[180px] sm:max-w-[260px] rounded-lg bg-white/15 px-2 text-xs font-bold text-white outline-none cursor-pointer"
          >
            {visibleExps.map((ex) => (
              <option key={ex.id} value={ex.id} className="text-slate-900">{ex.name}</option>
            ))}
          </select>
        </div>
      }
      sideControls={
        <div className="space-y-3">
          {expId === 'cell_microscope' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-1.5">
                {([
                  ['onion', 'مجهر: بصل (نباتية)'],
                  ['cheek', 'مجهر: فم (حيوانية)'],
                  ['3d_plant', 'مجسم 3D نباتية'],
                  ['3d_animal', 'مجسم 3D حيوانية'],
                ] as const).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setCellMode(k)}
                    className={`rounded-xl py-2 px-2 text-xs font-bold cursor-pointer ${cellMode === k ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              {(cellMode === 'onion' || cellMode === 'cheek') ? (
                <>
                  <div className="grid grid-cols-4 gap-1">
                    {([40, 100, 400, 1000] as const).map((m) => (
                      <button key={m} type="button" onClick={() => setMag(m)} className={`rounded-lg py-1.5 text-xs font-bold cursor-pointer ${mag === m ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>{m}×</button>
                    ))}
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-bold mb-1"><span>الضبط الدقيق للبؤرة</span><span>{focus}%</span></div>
                    <input type="range" min={10} max={100} value={focus} onChange={(e) => setFocus(Number(e.target.value))} className="w-full accent-emerald-600" />
                  </div>
                  <button type="button" onClick={() => setStained((s) => !s)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 py-2 text-xs font-bold cursor-pointer">
                    {stained ? '✓ الصبغة مضافة (يود / ميثيلين)' : 'إضافة قطرة صبغة'}
                  </button>
                </>
              ) : (
                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3 text-xs">
                  {cell3DInfo}
                </div>
              )}
              <button
                type="button"
                onClick={() => recordLog([
                  cellMode.includes('plant') || cellMode === 'onion' ? 'خلية نباتية (بصل)' : 'خلية حيوانية (فم)',
                  `${mag}×`,
                  cellMode.includes('plant') || cellMode === 'onion' ? 'موجود' : 'غير موجود',
                  'نواة + سيتوبلازم',
                ])}
                className="w-full rounded-xl bg-emerald-600 text-white py-2 text-xs font-bold cursor-pointer"
              >
                📌 سجّل الملاحظة المجهرية
              </button>
            </div>
          )}

          {expId === 'seed_growth' && (
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs font-bold mb-1"><span>اليوم من الزراعة</span><span>اليوم {seedDay}</span></div>
                <input type="range" min={1} max={10} step={1} value={seedDay} onChange={(e) => setSeedDay(Number(e.target.value))} className="w-full accent-emerald-600" />
              </div>
              <button
                type="button"
                onClick={() => recordLog([`اليوم ${seedDay}`, `${seedGermLight}%`, `${seedRadicleLight}`, `${seedShootLight}`])}
                className="w-full rounded-xl bg-emerald-600 text-white py-2 text-xs font-bold cursor-pointer"
              >
                📌 سجّل قياس اليوم
              </button>
            </div>
          )}

          {expId === 'transpiration' && (
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs font-bold mb-1"><span>الزمن</span><span>{transHours} ساعة</span></div>
                <input type="range" min={0} max={12} step={1} value={transHours} onChange={(e) => setTransHours(Number(e.target.value))} className="w-full accent-emerald-600" />
              </div>
              <div>
                <div className="flex justify-between text-xs font-bold mb-1"><span>الحرارة</span><span>{transTemp} °C</span></div>
                <input type="range" min={15} max={42} step={1} value={transTemp} onChange={(e) => setTransTemp(Number(e.target.value))} className="w-full accent-emerald-600" />
              </div>
              <div>
                <div className="flex justify-between text-xs font-bold mb-1"><span>شدة الضوء</span><span>{transLight}%</span></div>
                <input type="range" min={10} max={100} step={5} value={transLight} onChange={(e) => setTransLight(Number(e.target.value))} className="w-full accent-emerald-600" />
              </div>
              <button
                type="button"
                onClick={() => recordLog([`${transHours} س`, `${transTemp}°C`, `${transLight}%`, `${transLossG} g`])}
                className="w-full rounded-xl bg-emerald-600 text-white py-2 text-xs font-bold cursor-pointer"
              >
                📌 سجّل فقد الماء بالنتح
              </button>
            </div>
          )}

          {expId === 'leaf_starch' && (
            <div className="space-y-2">
              {([
                ['fresh', '1. ورقة خضراء طازجة'],
                ['boiled', '2. غمر في ماء ساخن'],
                ['alcohol', '3. كحول دافئ لإزالة الكلوروفيل'],
                ['rinsed', '4. شطف بالماء الدافئ'],
                ['iodine', '5. إضافة قطرات اليود'],
              ] as const).map(([k, lbl]) => (
                <button key={k} type="button" onClick={() => setStarchStep(k)} className={`w-full rounded-xl px-3 py-2 text-xs font-bold text-right cursor-pointer ${starchStep === k ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>
                  {lbl}
                </button>
              ))}
              <button type="button" onClick={() => setHasDarkStrip((v) => !v)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 py-2 text-xs font-bold cursor-pointer">
                {hasDarkStrip ? '✓ شريط تظليل على جزء من الورقة' : 'بدون شريط تظليل'}
              </button>
              <button
                type="button"
                onClick={() => recordLog([starchStep === 'iodine' ? 'إضافة اليود' : 'تحضير الورقة', starchStep, starchStep === 'iodine' ? 'أزرق داكن (معرّض للضوء)' : 'تحت المعالجة', 'وجود النشاء'])}
                className="w-full rounded-xl bg-emerald-600 text-white py-2 text-xs font-bold cursor-pointer"
              >
                📌 سجّل نتيجة الكشف
              </button>
            </div>
          )}

          {expId === 'bone_joints' && (
            <div className="space-y-3">
              <div className="flex gap-1.5">
                <button type="button" onClick={() => setJointView3D(false)} className={`flex-1 rounded-lg py-1.5 text-xs font-bold cursor-pointer ${!jointView3D ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>تشريح ومجهر 2D</button>
                <button type="button" onClick={() => setJointView3D(true)} className={`flex-1 rounded-lg py-1.5 text-xs font-bold cursor-pointer ${jointView3D ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>مفصل 3D</button>
              </div>
              <select value={jointType} onChange={(e) => setJointType(e.target.value as 'ball' | 'hinge' | 'pivot')} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-xs font-bold">
                <option value="hinge">مفصل رزي (الركبة / المرفق)</option>
                <option value="ball">مفصل كروي (الكتف / الورك)</option>
                <option value="pivot">مفصل محوري (الفقرات)</option>
              </select>
              <div>
                <div className="flex justify-between text-xs font-bold mb-1"><span>زاوية الحركة</span><span>{jointAngle}°</span></div>
                <input type="range" min={0} max={130} value={jointAngle} onChange={(e) => setJointAngle(Number(e.target.value))} className="w-full accent-emerald-600" />
              </div>
              <button type="button" onClick={() => setHasCartilage((c) => !c)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 py-2 text-xs font-bold cursor-pointer">
                {hasCartilage ? '✓ الغضروف والسائل الزلالي موجود' : '✕ محاكاة تآكل الغضروف'}
              </button>
              <button
                type="button"
                onClick={() => recordLog([jointType === 'hinge' ? 'رزي' : jointType === 'ball' ? 'كروي' : 'محوري', `${jointAngle}°`, hasCartilage ? 'سليم' : 'متآكل', hasCartilage ? 'حركة سلسة' : 'احتكاك عالٍ'])}
                className="w-full rounded-xl bg-emerald-600 text-white py-2 text-xs font-bold cursor-pointer"
              >
                📌 سجّل فحص المفصل
              </button>
            </div>
          )}

          {expId === 'pulse_breathing' && (
            <div className="space-y-2.5">
              {([
                ['rest', '1. حالة الراحة (قبل التمرين)'],
                ['exercise', '2. بعد الجهد البدني مباشرة'],
                ['recovery', '3. بعد دقيقتين من الراحة'],
              ] as const).map(([k, lbl]) => (
                <button key={k} type="button" onClick={() => setActPhase(k)} className={`w-full rounded-xl px-3 py-2 text-xs font-bold text-right cursor-pointer ${actPhase === k ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>
                  {lbl}
                </button>
              ))}
              <button
                type="button"
                onClick={() => recordLog([actPhase === 'rest' ? 'راحة' : actPhase === 'exercise' ? 'بعد التمرين' : 'استشفاء', actBpm, actResp, actPhase === 'exercise' ? 'زيادة طلب O₂' : 'طبيعي'])}
                className="w-full rounded-xl bg-emerald-600 text-white py-2 text-xs font-bold cursor-pointer"
              >
                📌 سجّل القراءة الحيوية
              </button>
            </div>
          )}

          {expId === 'photosynth' && (
            <div className="space-y-3">
              <div><div className="flex justify-between text-xs font-bold"><span>شدة الضوء</span><span>{lightLvl}%</span></div><input type="range" min={0} max={100} value={lightLvl} onChange={(e) => setLightLvl(Number(e.target.value))} className="w-full accent-emerald-600" /></div>
              <div><div className="flex justify-between text-xs font-bold"><span>تركيز CO₂</span><span>{co2Lvl}%</span></div><input type="range" min={10} max={100} value={co2Lvl} onChange={(e) => setCo2Lvl(Number(e.target.value))} className="w-full accent-emerald-600" /></div>
              <div><div className="flex justify-between text-xs font-bold"><span>الحرارة</span><span>{bioTemp}°C</span></div><input type="range" min={5} max={45} value={bioTemp} onChange={(e) => setBioTemp(Number(e.target.value))} className="w-full accent-emerald-600" /></div>
              <button type="button" onClick={() => recordLog([lightLvl, bioTemp, photoRate])} className="w-full rounded-xl bg-emerald-600 text-white py-2 text-xs font-bold cursor-pointer">📌 سجّل القراءة</button>
            </div>
          )}

          {expId === 'genetics_blood' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <select value={pFather} onChange={(e) => setPFather(e.target.value as 'AA' | 'Aa' | 'aa')} className="rounded-lg border p-2 text-xs font-bold bg-white dark:bg-slate-900">
                  <option value="AA">الأب AA</option><option value="Aa">الأب Aa</option><option value="aa">الأب aa</option>
                </select>
                <select value={pMother} onChange={(e) => setPMother(e.target.value as 'AA' | 'Aa' | 'aa')} className="rounded-lg border p-2 text-xs font-bold bg-white dark:bg-slate-900">
                  <option value="AA">الأم AA</option><option value="Aa">الأم Aa</option><option value="aa">الأم aa</option>
                </select>
                <select value={donorBlood} onChange={(e) => setDonorBlood(e.target.value)} className="rounded-lg border p-2 text-xs font-bold bg-white dark:bg-slate-900">
                  {['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'].map((b) => <option key={b} value={b}>متبرع {b}</option>)}
                </select>
                <select value={recBlood} onChange={(e) => setRecBlood(e.target.value)} className="rounded-lg border p-2 text-xs font-bold bg-white dark:bg-slate-900">
                  {['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'].map((b) => <option key={b} value={b}>مستلم {b}</option>)}
                </select>
              </div>
              <button type="button" onClick={() => recordLog(['نقل دم', `${donorBlood}→${recBlood}`, bloodCompatible.ok ? 'آمن' : 'تجلط'])} className="w-full rounded-xl bg-emerald-600 text-white py-2 text-xs font-bold cursor-pointer">📌 سجّل الفحص</button>
            </div>
          )}
        </div>
      }
      sideReadings={
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">القياسات المسجلة ({savedLogs.length})</span>
            {savedLogs.length > 0 && (
              <button type="button" onClick={() => { clearLabLogs('biology', expId); setSavedLogs([]); }} className="text-rose-600 text-xs font-bold cursor-pointer">
                <Trash2 className="w-3.5 h-3.5 inline" /> مسح
              </button>
            )}
          </div>
          {savedLogs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-center text-xs text-slate-500">لا توجد قياسات مسجلة بعد.</div>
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
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3">
            <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">{activeExp.stageLabel}</div>
            <h3 className="font-extrabold text-sm">{activeExp.name}</h3>
            <p className="mt-1">{activeExp.goal}</p>
          </div>
          <div><strong>الأدوات:</strong> {activeExp.tools.join('، ')}.</div>
          <div>
            <strong>خطوات العمل:</strong>
            <ol className="list-decimal pr-4 space-y-1 mt-1">{activeExp.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
          </div>
          <div className="rounded-xl bg-slate-900 text-emerald-200 p-2.5 text-[11px] font-bold">{activeExp.law}</div>
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 p-3"><strong>الاستنتاج:</strong> {activeExp.concl}</div>
        </div>
      }
      sideNotes={
        <textarea
          rows={6}
          value={note}
          onChange={(e) => { setNote(e.target.value); setLabNote('biology', expId, e.target.value); }}
          placeholder="اكتب ملاحظاتك واستنتاجك الأحيائي..."
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-xs leading-relaxed"
        />
      }
    >
      {expId === 'cell_microscope' ? (
        cellMode === '3d_plant' || cellMode === '3d_animal' ? (
          <div className="w-full min-h-[340px] h-full flex flex-col">
            <div className="flex-1 min-h-[300px]">
              <Cell3DView cellType={cellMode === '3d_plant' ? 'plant' : 'animal'} onPickOrganelle={setCell3DInfo} />
            </div>
            <div className="lg:hidden p-2.5 bg-slate-900 text-emerald-200 text-xs border-t border-slate-800">
              {cell3DInfo}
            </div>
          </div>
        ) : (
          <div className="w-full lg:h-full flex flex-col items-center justify-center p-3 gap-3 bg-[#090d16]">
            <canvas ref={scopeCanvasRef} width={520} height={520} className="w-full max-w-[440px] lg:max-h-full aspect-square rounded-2xl shadow-2xl" />
            <div className="lg:hidden w-full rounded-xl bg-slate-900 border border-slate-800 p-3 text-xs text-slate-200 space-y-2">
              <div className="flex items-center justify-between font-bold">
                <span>{cellMode === 'onion' ? 'شريحة البصل (نباتية)' : 'مسحة الفم (حيوانية)'}</span>
                <span className="text-emerald-400 font-mono-num">{mag}× | البؤرة {focus}%</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {([40, 100, 400, 1000] as const).map((m) => (
                  <button key={m} type="button" onClick={() => setMag(m)} className={`min-h-[38px] rounded-lg text-xs font-bold cursor-pointer ${mag === m ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-200'}`}>{m}×</button>
                ))}
              </div>
            </div>
          </div>
        )
      ) : expId === 'bone_joints' && jointView3D ? (
        <div className="w-full min-h-[340px] h-full">
          <Joint3DView jointType={jointType} angle={jointAngle} hasCartilage={hasCartilage} />
        </div>
      ) : (
        <div className="w-full lg:h-full flex flex-col items-center justify-center p-2 sm:p-4 gap-3">
          {renderSvgStage()}
          <div className="lg:hidden w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-xs space-y-2 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-extrabold text-emerald-700 dark:text-emerald-300">{activeExp.name}</span>
              <span className="text-[11px] text-slate-500">{activeExp.stageLabel}</span>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-2.5 leading-relaxed text-slate-700 dark:text-slate-200">
              {expId === 'seed_growth' && `اليوم ${seedDay}: نسبة الإنبات (مضاء رطب) ${seedGermLight}% — الجذير ${seedRadicleLight} سم، السويقة ${seedShootLight} سم.`}
              {expId === 'transpiration' && `الزمن ${transHours} س | الحرارة ${transTemp}°C | الإضاءة ${transLight}% — فقد الماء بالنتح: ${transLossG} غرام.`}
              {expId === 'leaf_starch' && `المرحلة: ${starchStep === 'fresh' ? 'ورقة طازجة' : starchStep === 'boiled' ? 'ماء ساخن' : starchStep === 'alcohol' ? 'كحول دافئ' : starchStep === 'rinsed' ? 'شطف بالماء' : 'بعد اليود: المعرّض للضوء أزرق داكن والمظلل بني'}.`}
              {expId === 'bone_joints' && `المفصل: ${jointType === 'hinge' ? 'رزي' : jointType === 'ball' ? 'كروي' : 'محوري'} | الزاوية: ${jointAngle}° | الغضروف: ${hasCartilage ? 'سليم (حركة سلسة)' : 'متآكل (احتكاك عالٍ)'}.`}
              {expId === 'pulse_breathing' && `الحالة: ${actPhase === 'rest' ? 'راحة' : actPhase === 'exercise' ? 'بعد الجهد' : 'استشفاء'} — النبض ${actBpm} نبضة/د | التنفس ${actResp} مرة/د.`}
              {expId === 'photosynth' && `سرعة البناء الضوئي: ${photoRate} فقاعة O₂/دقيقة (الضوء ${lightLvl}% | CO₂ ${co2Lvl}% | ${bioTemp}°C).`}
              {expId === 'genetics_blood' && `الوراثة (${pFather}×${pMother}): سائد ${punnett.domPct}% | متنحي ${punnett.recPct}% — نقل الدم (${donorBlood}←${recBlood}): ${bloodCompatible.reason}`}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">استخدم قائمة «التحكم» أسفل الشاشة لتغيير القيم وتسجيل القراءات.</p>
          </div>
        </div>
      )}

      <LabReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        labId="biology"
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
        accentColorHex="#059669"
      />
    </LabShell>
  );
};
