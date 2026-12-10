import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Award,
  BarChart3,
  CloudRain,
  Compass,
  Droplets,
  Globe2,
  Layers,
  MapPin,
  Ruler,
  RotateCcw,
  ThermometerSun,
  Trash2,
  Building2,
} from 'lucide-react';
import { LabShell } from '../components/LabShell';
import { LabReportModal } from '../components/LabReportModal';
import { ThreeCanvas, ThreeSceneContext, ThreeSceneController } from '../components/ThreeCanvas';
import {
  appendLabLogs,
  clearLabLogs,
  getCompletedExperiments,
  getLabLogs,
  getLabNote,
  saveLabQuizScore,
  setLabNote,
  toggleExperimentCompleted,
} from '../data/officeMeta';

export interface IraqGeographyLabProps {
  studentName: string;
  dark: boolean;
  onToggleDark: () => void;
  onGoHome: () => void;
  onProgressChange?: () => void;
}

export type GeoLayerKey = 'govs' | 'relief' | 'rivers' | 'dams' | 'resources' | 'climate';

type GeoExpId =
  | 'atlas'
  | 'map_scale'
  | 'weather_obs'
  | 'water_erosion'
  | 'urban_landuse'
  | 'climate_maps'
  | 'resource_stats'
  | 'terrain_3d'
  | 'quiz';

interface GeoExpMeta {
  id: GeoExpId;
  stage: string;
  title: string;
  shortTitle: string;
  goal: string;
  tools: string[];
  law: string;
  concl: string;
  logHeaders: string[];
}

const GEO_EXPS: GeoExpMeta[] = [
  {
    id: 'atlas',
    stage: 'خريطة العراق التفاعلية (الجميع)',
    title: 'خريطة العراق الجغرافية الواقعية والطبقات الـ 6',
    shortTitle: '🗺 خريطة العراق 2D',
    goal: 'استكشاف الحدود الواقعية لجمهورية العراق والمحافظات الـ 18 والأقاليم التضاريسية والأنهار والسدود والموارد والمناخ.',
    tools: ['خريطة العراق الرقمية الحقيقية', 'طبقات التضاريس والمياه والنفط والمناخ'],
    law: 'المساحة: 438,317 كم²  |  4 أقاليم تضاريسية  |  18 محافظة',
    concl: 'يتنوع سطح العراق بين الجبال العالية شمال شرقاً، والمتموجة، والسهل الرسوبي الخصب وسط وجنوباً، والهضبة الغربية.',
    logHeaders: ['المحافظة', 'الإقليم', 'الأنهار', 'المناخ'],
  },
  {
    id: 'map_scale',
    stage: 'الأول المتوسط (دليل التجربة 19)',
    title: 'قراءة الخريطة ومقياس الرسم والرموز والاتجاهات',
    shortTitle: '📏 مقياس الرسم (19)',
    goal: 'التعرف على مكونات الخريطة الأساسية وحساب المسافات الحقيقية بين المدن العراقية باستخدام مسطرة الخريطة ومقياس الرسم.',
    tools: ['خريطة العراق الحقيقية', 'أداة المسطرة متعددة النقاط', 'وردة الاتجاهات', 'مفتاح الرموز'],
    law: 'المسافة الحقيقية (km) = المسافة على الخريطة (cm) × مقام المقياس ÷ 100,000',
    concl: 'يمكّننا مقياس الرسم من تحويل أي بُعد خطي على الخريطة بدقة إلى مسافة حقيقية على سطح الأرض.',
    logHeaders: ['المسار', 'المقياس', 'على الخريطة (cm)', 'الحقيقية (km)'],
  },
  {
    id: 'weather_obs',
    stage: 'الأول المتوسط (دليل التجربة 20)',
    title: 'رصد عناصر الطقس اليومية ومقارنتها بالمناخ',
    shortTitle: '🌤 رصد الطقس (20)',
    goal: 'تسجيل درجة الحرارة اليومية وسرعة الرياح واتجاهها وحالة السماء لمدة أسبوع ورسم تغيّرها للتفريق بين الطقس والمناخ.',
    tools: ['محطة رصد جوي افتراضية', 'محرار مئوي', 'دوّارة ومقياس سرعة الرياح', 'جدول 7 أيام'],
    law: 'الطقس: حالة الجو في وقت ومكان قصيرين  |  المناخ: معدل الطقس لسنوات طويلة',
    concl: 'تتغير عناصر الطقس يومياً بينما تبقى خصائص المناخ العام للمحافظة ثابتة نسبياً عبر الفصول.',
    logHeaders: ['المدينة', 'اليوم', 'الحرارة °C', 'الرياح (km/h)', 'الحالة'],
  },
  {
    id: 'water_erosion',
    stage: 'الثاني المتوسط (دليل التجربة 21)',
    title: 'محاكاة التعرية المائية وتأثير الغطاء النباتي',
    shortTitle: '🌧 التعرية المائية (21)',
    goal: 'مقارنة كمية التربة المنجرفة وصفاء المياه المتدفقة بين تربة مكشوفة وتربة مغطاة بالنبات عند هطول الأمطار.',
    tools: ['حوض تربة مكشوفة', 'حوض تربة مزروعة', 'مرش ماء متغيّر الشدة', 'كأسا جمع الرواسب'],
    law: 'انجراف التربة ∝ (شدة المطر × درجة الانحدار) ÷ كثافة الغطاء النباتي',
    concl: 'تثبت جذور النباتات التربة وتبطئ جريان المياه السطحي فتقلل التعرية المائية وتحافظ على خصوبة التربة.',
    logHeaders: ['الانحدار', 'شدة المطر', 'فقد التربة العارية (g)', 'فقد المزروعة (g)'],
  },
  {
    id: 'urban_landuse',
    stage: 'الثاني المتوسط (دليل التجربة 22)',
    title: 'توزيع السكان واستخدامات الأرض المحلية',
    shortTitle: '🏘 استخدامات الأرض (22)',
    goal: 'تصميم خريطة استخدامات الأرض لحي محلي (سكني، تجاري، زراعي، مدارس وخدمات، طرق، حدائق) وحساب النسب والكثافة.',
    tools: ['شبكة تخطيط عمراني تفاعلية', 'حاسبة الكثافة السكانية ونسب المساحات'],
    law: 'نسبة الاستخدام % = (عدد مربعات الاستخدام ÷ مجموع مربعات الحي) × 100',
    concl: 'يتأثر توزيع السكان بتوفر الخدمات والمساحات الخضراء والطرق وملاءمة استخدامات الأرض المحيطة.',
    logHeaders: ['السكني %', 'الخدمات %', 'الحدائق/الزراعة %', 'الكثافة المقدرة'],
  },
  {
    id: 'climate_maps',
    stage: 'الثالث المتوسط (دليل التجربة 23)',
    title: 'تحليل الخرائط المناخية والحرارة والأمطار في العراق',
    shortTitle: '🌡 الخرائط المناخية (23)',
    goal: 'مقارنة معدلات الأمطار ودرجات الحرارة بين شمال العراق ووسطه وجنوبه وربطها بدوائر العرض والتضاريس والقرب من البحر.',
    tools: ['خريطة توزيع الأمطار والحرارة', 'مقارن المحطات المناخية بين محافظتين'],
    law: 'كلما اتجهنا شمالاً وزاد الارتفاع: تنخفض الحرارة صيفاً وشتاءً وتزداد كمية الأمطار',
    concl: 'يتميز شمال العراق بأمطار وفيرة وشتاء بارد، بينما تسود ظروف شبه صحراوية في الهضبة الغربية ورطوبة نسبية بالبصرة.',
    logHeaders: ['المحطة 1', 'المحطة 2', 'مؤشر المقارنة', 'الفرق'],
  },
  {
    id: 'resource_stats',
    stage: 'الثالث المتوسط (دليل التجربة 24)',
    title: 'قراءة البيانات الإحصائية والرسوم البيانية للموارد',
    shortTitle: '📊 إحصاءات الموارد (24)',
    goal: 'قراءة الجداول والأعمدة البيانية للموارد المائية والزراعية والنفطية والسكانية في العراق واستنتاج النسب والفروق.',
    tools: ['مجموعة بيانات إحصائية عراقية', 'مخطط أعمدة مقارنة تفاعلي', 'حاسبة النسب المئوية'],
    law: 'النسبة المئوية = (قيمة المورد ÷ المجموع الكلي) × 100%',
    concl: 'تحويل الجداول الرقمية إلى رسوم بيانية يكشف بوضوح التفاوت الإقليمي وأولويات التخطيط المائي والاقتصادي.',
    logHeaders: ['المجال', 'الأعلى', 'الأدنى', 'المجموع'],
  },
  {
    id: 'terrain_3d',
    stage: 'نماذج ثلاثية الأبعاد',
    title: 'مجسم تضاريس العراق ثلاثي الأبعاد (3D Relief)',
    shortTitle: '⛰ تضاريس 3D',
    goal: 'استكشاف الارتفاعات الجبلية الشمالية والسهل الرسوبي والهضبة الغربية وشبكة دجلة والفرات ثلاثياً مع التحكم بمنسوب المياه.',
    tools: ['محرك تضاريس Iraq Three.js 3D', 'مؤشر المبالغة الرأسية', 'دبابيس معالم تفاعلية'],
    law: 'أعلى قمة: هلكرد 3,607 م  |  أدنى منسوب: شط العرب والخليج العربي 0 م',
    concl: 'انحدار سطح العراق من الشمال الشرقي نحو الجنوب الشرقي هو الذي يوجّه مجرى دجلة وروافده نحو الخليج العربي.',
    logHeaders: ['المعلم المختار', 'المبالغة الرأسية', 'منسوب المياه'],
  },
  {
    id: 'quiz',
    stage: 'التقويم والخرائط',
    title: 'تحدّي تحديد المحافظات العراقية الـ 18 على الخريطة',
    shortTitle: '🎯 تحدّي الخريطة',
    goal: 'اختبار القدرة على تحديد مواقع المحافظات العراقية ومعالمها الرئيسة مباشرة على خريطة العراق الحقيقية.',
    tools: ['خريطة المحافظات الـ 18 التفاعلية', 'بنك أسئلة جغرافية العراق'],
    law: 'الدرجة % = (الإجابات الصحيحة ÷ مجموع الأسئلة) × 100',
    concl: 'إتقان مواقع المحافظات الـ 18 يرسخ الفهم الجغرافي لتضاريس العراق وموارده.',
    logHeaders: ['النتيجة %', 'الصحيحة'],
  },
];

// Geographic projection: Real Lon/Lat -> SVG 800x720
// Iraq span: Lon 38.7..48.7, Lat 28.9..37.5
const LON_MIN = 38.5;
const LON_MAX = 48.9;
const LAT_MIN = 28.8;
const LAT_MAX = 37.6;

function lonLatToXY(lon: number, lat: number): [number, number] {
  const x = 105 + ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * 590;
  const y = 665 - ((lat - LAT_MIN) / (LAT_MAX - LAT_MIN)) * 590;
  return [Number(x.toFixed(1)), Number(y.toFixed(1))];
}

function pointsToSvgPath(pts: Array<[number, number]>, close = true): string {
  if (!pts.length) return '';
  const mapped = pts.map(([lon, lat]) => lonLatToXY(lon, lat));
  return (
    `M${mapped[0][0]},${mapped[0][1]} ` +
    mapped
      .slice(1)
      .map(([x, y]) => `L${x},${y}`)
      .join(' ') +
    (close ? ' Z' : '')
  );
}

function pointsToPolyline(pts: Array<[number, number]>): string {
  if (!pts.length) return '';
  const mapped = pts.map(([lon, lat]) => lonLatToXY(lon, lat));
  return `M${mapped[0][0]},${mapped[0][1]} ` + mapped.slice(1).map(([x, y]) => `L${x},${y}`).join(' ');
}

function geoDistanceKm(lon1: number, lat1: number, lon2: number, lat2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Accurate outer silhouette of Iraq (lon, lat)
const IRAQ_BORDER_LONLAT: Array<[number, number]> = [
  [42.36, 37.1], // Peshkhabur (SY-TR-IQ)
  [42.78, 37.38], // Zakho north
  [43.48, 37.3], // Amadiya north
  [44.22, 37.12], // Barzan
  [44.82, 36.96], // Haji Omran
  [45.14, 36.4], // Qandil / Ranya east
  [45.64, 35.95], // Penjwin
  [46.18, 35.56], // Halabja east
  [46.02, 35.06], // Darbandikhan east
  [45.65, 34.48], // Khanaqin
  [45.55, 33.98], // Mandali
  [46.12, 33.32], // Badra / Zurbatia
  [46.88, 32.68], // Ali al-Gharbi east
  [47.56, 32.15], // Amarah east
  [47.82, 31.38], // Hawizeh marsh east
  [48.03, 30.7], // Shalamcheh
  [48.35, 30.25], // Shatt al-Arab
  [48.62, 29.96], // Al-Faw peninsula
  [48.18, 29.92], // Umm Qasr / Khor Abdullah
  [47.7, 30.08], // Safwan
  [46.55, 29.1], // Basra-Muthanna-Kuwait
  [44.72, 29.14], // South Muthanna
  [43.1, 29.88], // Najaf-Saudi border
  [41.4, 31.22], // Anbar-Saudi border
  [40.15, 32.02], // Arar / Nukhaib west
  [38.8, 32.22], // Trebil / Jordan tripoint
  [38.82, 33.38], // Walid / Syria border
  [39.85, 34.05], // Qaim west
  [41.15, 34.55], // Al-Qaim north
  [41.22, 35.65], // Baaj west
  [41.35, 36.45], // Sinjar west
  [41.88, 36.92], // Rabia
];

interface GovMeta {
  id: string;
  name: string;
  lon: number;
  lat: number;
  poly: Array<[number, number]>;
  region: 'جبلية' | 'متموجة' | 'سهل رسوبي' | 'هضبة غربية';
  climate: string;
  rainMm: number;
  julyC: number;
  janC: number;
  rivers: string;
  resources: string;
  areaKm2: string;
  summary: string;
  isCapital?: boolean;
}

const GOVERNORATES: GovMeta[] = [
  {
    id: 'duhok',
    name: 'دهوك',
    lon: 43.05,
    lat: 37.02,
    poly: [[42.36, 37.1], [42.78, 37.38], [43.48, 37.3], [43.92, 37.05], [43.8, 36.7], [43.1, 36.7], [42.55, 36.85]],
    region: 'جبلية',
    climate: 'البحر المتوسط (بارد ممطر شتاءً معتدل صيفاً)',
    rainMm: 620,
    julyC: 37,
    janC: 6,
    rivers: 'دجلة، الخابور',
    resources: 'سياحة جبلية، زراعة، نفط',
    areaKm2: '6,553',
    summary: 'تقع في أقصى شمال غرب العراق وتشتهر بجبالها الشاهقة وممر إبراهيم الخليل ومصايف سرسنك وزاخو.',
  },
  {
    id: 'erbil',
    name: 'أربيل',
    lon: 44.15,
    lat: 36.25,
    poly: [[43.92, 37.05], [44.22, 37.12], [44.82, 36.96], [45.05, 36.5], [44.55, 35.85], [43.75, 35.65], [43.4, 36.05], [43.8, 36.7]],
    region: 'جبلية',
    climate: 'البحر المتوسط وأمطار وثلوج وفيرة',
    rainMm: 540,
    julyC: 39,
    janC: 7,
    rivers: 'الزاب الكبير، الزاب الصغير',
    resources: 'قلعة أربيل، زراعة، نفط، سياحة',
    areaKm2: '15,074',
    summary: 'تضم أعلى قمة جبلية في العراق (هلكرد 3,607 م في سلسلة حصاروست) وقلعة أربيل التاريخية.',
  },
  {
    id: 'sulaymaniyah',
    name: 'السليمانية',
    lon: 45.45,
    lat: 35.55,
    poly: [[45.05, 36.5], [45.14, 36.4], [45.64, 35.95], [46.18, 35.56], [46.02, 35.06], [45.55, 34.72], [44.85, 34.85], [44.68, 35.4], [44.55, 35.85]],
    region: 'جبلية',
    climate: 'جبلي بارد ممطر شتاءً ولطيف صيفاً',
    rainMm: 690,
    julyC: 36,
    janC: 5,
    rivers: 'الزاب الصغير، سيروان (ديالى)',
    resources: 'سدا دوكان ودربندخان، سمنت، زراعة',
    areaKm2: '17,023',
    summary: 'تقع في الشمال الشرقي وتضم حوض دوكان وبحيرة دربندخان وسلسلة جبال قرةداغ وبيرا مكرون.',
  },
  {
    id: 'nineveh',
    name: 'نينوى',
    lon: 42.6,
    lat: 36.1,
    poly: [[41.88, 36.92], [42.36, 37.1], [42.55, 36.85], [43.1, 36.7], [43.8, 36.7], [43.4, 36.05], [43.75, 35.65], [43.35, 35.35], [42.2, 35.4], [41.22, 35.65], [41.35, 36.45]],
    region: 'متموجة',
    climate: 'مناخ السهوب الانتقالي (شبه جاف)',
    rainMm: 380,
    julyC: 42,
    janC: 8,
    rivers: 'نهر دجلة، الزاب الكبير',
    resources: 'سد الموصل، كبريت المشراق، القمح والشعير',
    areaKm2: '37,323',
    summary: 'مركزها الموصل على نهر دجلة، وتُعد سلة خبز العراق وتضم سد الموصل وآثار نينوى والحضر.',
  },
  {
    id: 'kirkuk',
    name: 'كركوك',
    lon: 44.32,
    lat: 35.35,
    poly: [[43.75, 35.65], [44.55, 35.85], [44.68, 35.4], [44.85, 34.85], [44.1, 34.85], [43.65, 35.22]],
    region: 'متموجة',
    climate: 'مناخ السهوب',
    rainMm: 360,
    julyC: 42,
    janC: 9,
    rivers: 'الزاب الصغير، نهر الخاصة',
    resources: 'حقول نفط كركوك وبابا كركر، الغاز، الزراعة',
    areaKm2: '9,679',
    summary: 'تصل المنطقة المتموجة بالسهل الرسوبي وتشتهر تاريخياً بحقول النفط والغاز الطبيعي.',
  },
  {
    id: 'salahuddin',
    name: 'صلاح الدين',
    lon: 43.65,
    lat: 34.4,
    poly: [[42.2, 35.4], [43.35, 35.35], [43.65, 35.22], [44.1, 34.85], [44.85, 34.85], [44.75, 34.15], [44.3, 33.75], [43.55, 33.8], [42.9, 34.45], [42.15, 34.9]],
    region: 'متموجة',
    climate: 'شبه صحراوي / سهوب',
    rainMm: 195,
    julyC: 44,
    janC: 10,
    rivers: 'نهر دجلة، نهر العظيم، بحيرة الثرثار',
    resources: 'مصفى بيجي، سدة سامراء، الفواكه والحبوب',
    areaKm2: '24,075',
    summary: 'مركزها تكريت وتضم مدينة سامراء التاريخية وسدة سامراء ومنخفض الثرثار الاستراتيجي.',
  },
  {
    id: 'diyala',
    name: 'ديالى',
    lon: 45.05,
    lat: 34.0,
    poly: [[44.85, 34.85], [45.55, 34.72], [45.65, 34.48], [45.55, 33.98], [45.8, 33.45], [44.85, 33.3], [44.65, 33.55], [44.75, 34.15]],
    region: 'سهل رسوبي',
    climate: 'صحراوي حار صيفاً / سهوب في الشمال الشرقي',
    rainMm: 220,
    julyC: 44,
    janC: 10,
    rivers: 'نهر ديالى، سد حمرين',
    resources: 'بساتين الحمضيات والنخيل، حقل نفط خانة',
    areaKm2: '17,685',
    summary: 'مركزها بعقوبة، وتشتهر ببساتين البرتقال والحمضيات وسد حمرين وبحيرته.',
  },
  {
    id: 'anbar',
    name: 'الأنبار',
    lon: 41.35,
    lat: 33.25,
    poly: [[41.22, 35.65], [42.2, 35.4], [42.15, 34.9], [42.9, 34.45], [43.55, 33.8], [43.9, 33.35], [43.75, 32.85], [43.1, 32.4], [42.15, 31.85], [41.4, 31.22], [40.15, 32.02], [38.8, 32.22], [38.82, 33.38], [39.85, 34.05], [41.15, 34.55]],
    region: 'هضبة غربية',
    climate: 'صحراوي جاف قليل الأمطار',
    rainMm: 115,
    julyC: 43,
    janC: 8,
    rivers: 'نهر الفرات، بحيرة الحبانية، سد حديثة',
    resources: 'فوسفات عكاشات، غاز عكاز، سد حديثة، السمنت',
    areaKm2: '138,501',
    summary: 'أكبر محافظات العراق مساحةً (نحو ثلث مساحة العراق)، وتمتد عبر الهضبة الغربية ويمر فيها نهر الفرات.',
  },
  {
    id: 'baghdad',
    name: 'بغداد',
    lon: 44.37,
    lat: 33.33,
    poly: [[44.05, 33.65], [44.65, 33.55], [44.85, 33.3], [44.75, 32.98], [44.2, 32.95], [43.9, 33.35]],
    region: 'سهل رسوبي',
    climate: 'صحراوي حار جاف صيفاً معتدل شتاءً',
    rainMm: 150,
    julyC: 45,
    janC: 10,
    rivers: 'نهر دجلة، قناة الجيش',
    resources: 'العاصمة، الصناعات، التجارة، الزراعة المحيطة',
    areaKm2: '4,555',
    isCapital: true,
    summary: 'عاصمة جمهورية العراق وأكبر مدنها سكاناً؛ يقسمها نهر دجلة إلى جانبي الكرخ والرصافة.',
  },
  {
    id: 'babil',
    name: 'بابل',
    lon: 44.45,
    lat: 32.5,
    poly: [[44.2, 32.95], [44.75, 32.98], [44.95, 32.45], [44.65, 32.15], [44.15, 32.28]],
    region: 'سهل رسوبي',
    climate: 'صحراوي في وسط السهل الرسوبي',
    rainMm: 120,
    julyC: 45,
    janC: 11,
    rivers: 'شط الحلة (فرع الفرات)، سدة الهندية',
    resources: 'آثار بابل العالمية، البساتين، الصناعات النسيجية',
    areaKm2: '5,119',
    summary: 'تقع في قلب السهل الرسوبي ومركزها الحلة، وتحتضن بوابة عشتار وآثار الحضارة البابلية.',
  },
  {
    id: 'karbala',
    name: 'كربلاء',
    lon: 43.9,
    lat: 32.55,
    poly: [[43.75, 32.85], [44.2, 32.95], [44.15, 32.28], [43.55, 32.12], [43.1, 32.4]],
    region: 'سهل رسوبي',
    climate: 'صحراوي حار صيفاً',
    rainMm: 105,
    julyC: 45,
    janC: 11,
    rivers: 'جدول الحسينية، بحيرة الرزازة',
    resources: 'زراعة النخيل والتمور، الرمال، السياحة الدينية',
    areaKm2: '5,034',
    summary: 'تقع عند الحافة الغربية للسهل الرسوبي وتحدها بحيرة الرزازة وبساتين النخيل.',
  },
  {
    id: 'wasit',
    name: 'واسط',
    lon: 45.65,
    lat: 32.65,
    poly: [[44.85, 33.3], [45.8, 33.45], [46.12, 33.32], [46.88, 32.68], [46.15, 32.0], [45.25, 32.08], [44.95, 32.45], [44.75, 32.98]],
    region: 'سهل رسوبي',
    climate: 'صحراوي سهلي',
    rainMm: 145,
    julyC: 46,
    janC: 11,
    rivers: 'نهر دجلة، شط الغراف، سدة الكوت',
    resources: 'زراعة القمح والشعير، حقل الأحدب وبدرة النفطي',
    areaKm2: '17,153',
    summary: 'مركزها الكوت، وتشتهر بسدة الكوت التي توزع مياه نهر دجلة نحو شط الغراف والدجيلة.',
  },
  {
    id: 'najaf',
    name: 'النجف',
    lon: 43.8,
    lat: 31.3,
    poly: [[43.1, 32.4], [43.55, 32.12], [44.15, 32.28], [44.45, 31.85], [44.35, 30.85], [43.1, 29.88], [42.15, 31.85]],
    region: 'هضبة غربية',
    climate: 'صحراوي جاف',
    rainMm: 95,
    julyC: 45,
    janC: 11,
    rivers: 'شط الكوفة (الفرات)، بحر النجف',
    resources: 'الرمال الزجاجية، الحجر الجيري، الرز العنبر',
    areaKm2: '28,824',
    summary: 'تطل على منخفض بحر النجف وتمتد من ضفاف الفرات الشرقية عميقاً في البادية الغربية.',
  },
  {
    id: 'qadisiyyah',
    name: 'القادسية',
    lon: 44.95,
    lat: 31.85,
    poly: [[44.65, 32.15], [44.95, 32.45], [45.25, 32.08], [45.5, 31.6], [44.95, 31.35], [44.45, 31.85]],
    region: 'سهل رسوبي',
    climate: 'صحراوي دافئ شتاءً',
    rainMm: 110,
    julyC: 46,
    janC: 12,
    rivers: 'شط الديوانية، شط الشامية (الفرات)',
    resources: 'زراعة الرز (العنبر) والحبوب والتمور',
    areaKm2: '8,153',
    summary: 'مركزها الديوانية، وتعد من أبرز المحافظات الزراعية في السهل الرسوبي.',
  },
  {
    id: 'maysan',
    name: 'ميسان',
    lon: 47.05,
    lat: 31.85,
    poly: [[46.15, 32.0], [46.88, 32.68], [47.56, 32.15], [47.82, 31.38], [47.4, 31.12], [46.65, 31.32]],
    region: 'سهل رسوبي',
    climate: 'صحراوي دافئ رطب قرب الأهوار',
    rainMm: 165,
    julyC: 46,
    janC: 12,
    rivers: 'نهر دجلة، الكحلاء، المشرح، هور الحويزة',
    resources: 'حقوق نفط ميسان، القصب، قصب السكر، الأسماك',
    areaKm2: '16,072',
    summary: 'مركزها العمارة، يتفرع فيها دجلة وتحتضن هور الحويزة الغني بالتنوع الأحيائي.',
  },
  {
    id: 'dhiqar',
    name: 'ذي قار',
    lon: 46.25,
    lat: 31.1,
    poly: [[45.5, 31.6], [45.25, 32.08], [46.15, 32.0], [46.65, 31.32], [47.05, 30.8], [46.55, 30.52], [45.75, 30.72]],
    region: 'سهل رسوبي',
    climate: 'صحراوي حار صيفاً',
    rainMm: 115,
    julyC: 46,
    janC: 12,
    rivers: 'نهر الفرات، شط الغراف، أهوار الجبايش',
    resources: 'زقورة أور الأثرية، أهوار الجبايش، حقل الناصرية النفطي',
    areaKm2: '12,900',
    summary: 'مركزها الناصرية، وتضم مدينة أور السومرية وأهوار الجبايش المدرجة على لائحة التراث العالمي.',
  },
  {
    id: 'muthanna',
    name: 'المثنى',
    lon: 45.1,
    lat: 30.2,
    poly: [[44.45, 31.85], [44.95, 31.35], [45.5, 31.6], [45.75, 30.72], [46.55, 30.52], [46.55, 29.1], [44.72, 29.14], [43.1, 29.88], [44.35, 30.85]],
    region: 'هضبة غربية',
    climate: 'صحراوي جاف',
    rainMm: 98,
    julyC: 46,
    janC: 12,
    rivers: 'نهر الفرات، بحيرة ساوة',
    resources: 'معمل سمنت السماوة، الملح، البادية الجنوبية',
    areaKm2: '51,740',
    summary: 'مركزها السماوة وهي ثاني أكبر محافظات العراق مساحةً وتمتد عبر البادية الجنوبية.',
  },
  {
    id: 'basra',
    name: 'البصرة',
    lon: 47.65,
    lat: 30.35,
    poly: [[46.65, 31.32], [47.4, 31.12], [47.82, 31.38], [48.03, 30.7], [48.35, 30.25], [48.62, 29.96], [48.18, 29.92], [47.7, 30.08], [46.55, 29.1], [46.55, 30.52], [47.05, 30.8]],
    region: 'سهل رسوبي',
    climate: 'صحراوي بحري حار ورطب صيفاً',
    rainMm: 140,
    julyC: 47,
    janC: 13,
    rivers: 'شط العرب، هور الحمار، الخليج العربي',
    resources: 'حقول الرميلة والزبير والقرنة، موانئ الفاو وأم قصر، التمور',
    areaKm2: '19,070',
    summary: 'بوابة العراق البحرية الوحيدة على الخليج العربي، ومقر ملتقى دجلة والفرات لتكوين شط العرب.',
  },
];

// Accurate Tigris, Euphrates, Shatt al-Arab & Tributaries (Lon, Lat)
const TIGRIS_PATH: Array<[number, number]> = [
  [42.36, 37.1], [42.65, 36.85], [43.13, 36.34], [43.3, 35.75], [43.5, 34.93],
  [43.68, 34.6], [43.88, 34.2], [44.36, 33.31], [44.75, 32.92], [45.82, 32.51],
  [46.55, 32.22], [47.15, 31.84], [47.36, 31.3], [47.44, 31.01],
];
const EUPHRATES_PATH: Array<[number, number]> = [
  [41.0, 34.38], [41.98, 34.45], [42.38, 34.14], [42.82, 33.63], [43.3, 33.42],
  [43.78, 33.35], [44.22, 32.72], [44.42, 32.47], [44.52, 31.95], [45.28, 31.32],
  [46.25, 31.05], [46.9, 30.92], [47.44, 31.01],
];
const SHATT_PATH: Array<[number, number]> = [
  [47.44, 31.01], [47.82, 30.52], [48.18, 30.26], [48.47, 29.97], [48.68, 29.82],
];
const TRIBUTARIES: Array<{ name: string; pts: Array<[number, number]> }> = [
  { name: 'الخابور', pts: [[43.4, 37.28], [42.68, 37.12], [42.36, 37.08]] },
  { name: 'الزاب الكبير', pts: [[44.2, 37.05], [43.7, 36.4], [43.33, 36.02]] },
  { name: 'الزاب الصغير', pts: [[45.1, 36.2], [44.45, 35.85], [43.44, 35.22]] },
  { name: 'العظيم', pts: [[44.7, 34.85], [44.3, 34.3], [44.18, 33.98]] },
  { name: 'ديالى', pts: [[45.85, 35.05], [45.1, 34.25], [44.5, 33.22]] },
];

const IRAQ_QUIZ: Array<{ q: string; targetGovId: string; hint: string }> = [
  { q: 'اضغط على المحافظة التي تضم العاصمة بغداد ويقسمها نهر دجلة إلى كرخ ورصافة.', targetGovId: 'baghdad', hint: 'في وسط السهل الرسوبي.' },
  { q: 'اضغط على أكبر محافظات العراق مساحةً والتي تقع في الهضبة الغربية.', targetGovId: 'anbar', hint: 'تمتد غرباً نحو الحدود الأردنية والسورية.' },
  { q: 'اضغط على المحافظة التي تضم ميناء العراق البحري الوحيد على الخليج العربي.', targetGovId: 'basra', hint: 'في أقصى الجنوب الشرقي عند شط العرب.' },
  { q: 'اضغط على المحافظة التي تقع فيها أعلى قمة جبلية في العراق (جبل هلكرد 3,607 م).', targetGovId: 'erbil', hint: 'في المنطقة الجبلية الشمالية الشرقية.' },
  { q: 'اضغط على المحافظة التي يقع فيها سد دوكان وبحيرته وسد دربندخان.', targetGovId: 'sulaymaniyah', hint: 'تقع شرق أربيل وكركوك.' },
  { q: 'اضغط على المحافظة التي تضم زقورة أور الأثرية وأهوار الجبايش.', targetGovId: 'dhiqar', hint: 'مركزها الناصرية جنوب السهل الرسوبي.' },
  { q: 'اضغط على المحافظة التي تضم سد الموصل وكبريت المشراق.', targetGovId: 'nineveh', hint: 'في شمال غرب العراق.' },
  { q: 'اضغط على المحافظة التي تشتهر بسدة الكوت التي توزع مياه دجلة نحو الغراف.', targetGovId: 'wasit', hint: 'تقع جنوب شرق بغداد.' },
];

// Point-in-polygon helper using real Iraqi border silhouette (lon/lat)
function isInsideIraq(lon: number, lat: number): boolean {
  let inside = false;
  for (let i = 0, j = IRAQ_BORDER_LONLAT.length - 1; i < IRAQ_BORDER_LONLAT.length; j = i++) {
    const [xi, yi] = IRAQ_BORDER_LONLAT[i];
    const [xj, yj] = IRAQ_BORDER_LONLAT[j];
    const intersect = yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function iraqHeightLonLat(lon: number, lat: number): number {
  let h = 0.28;
  // NE High Zagros Mountains (Erbil / Sulaymaniyah / Duhok)
  const dZagros = Math.hypot((lon - 45.1) * 0.55, (lat - 36.6) * 0.72);
  h += Math.max(0, 1 - dZagros * 0.8) * 4.5;
  // Mountain folds along NE border
  if (lat > 35.0 && lon > 43.0) {
    h += Math.max(0, Math.sin(lon * 4.2 + lat * 3.1) * 0.45) * Math.min(1, (lat - 35.0) * 0.6);
  }
  // Sinjar & Northern Foothills
  const dSinjar = Math.hypot((lon - 41.8) * 1.1, (lat - 36.35) * 1.5);
  h += Math.max(0, 1 - dSinjar * 0.9) * 1.3;
  // Western Desert Plateau (Al-Anbar / Rutba)
  if (lon < 43.2) {
    h += Math.min(1.5, (43.2 - lon) * 0.36);
  }
  // Tigris & Euphrates Alluvial Plain Carving
  const centerLon = 44.35 + (33.3 - lat) * 0.42;
  const distValley = Math.abs(lon - centerLon);
  if (distValley < 1.35 && lat < 35.3) {
    const carve = (1 - distValley / 1.35) * 0.65;
    h = Math.max(0.1, h - carve);
  }
  // Southern Marshes & Gulf drop-off
  if (lat < 31.3 && lon > 46.2) {
    h *= 0.25;
  }
  return Math.max(0.05, h);
}

const Iraq3DTerrainView: React.FC<{
  exaggeration: number;
  waterLevel: number;
  onSelectPin: (label: string) => void;
}> = ({ exaggeration, waterLevel, onSelectPin }) => {
  const exRef = useRef(exaggeration);
  exRef.current = exaggeration;
  const wlRef = useRef(waterLevel);
  wlRef.current = waterLevel;
  const pinRef = useRef(onSelectPin);
  pinRef.current = onSelectPin;

  const onSetup = useCallback((ctx: ThreeSceneContext): ThreeSceneController => {
    const { scene, camera } = ctx;
    const segs = 90;
    const sizeX = 16;
    const sizeZ = 16;
    const geo = new THREE.PlaneGeometry(sizeX, sizeZ, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const baseHeights = new Float32Array(pos.count);
    const colors = new Float32Array(pos.count * 3);
    const insideMask = new Uint8Array(pos.count);

    const toLon = (vx: number) => LON_MIN + ((vx + sizeX / 2) / sizeX) * (LON_MAX - LON_MIN);
    const toLat = (vz: number) => LAT_MAX - ((vz + sizeZ / 2) / sizeZ) * (LAT_MAX - LAT_MIN);

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const lon = toLon(vx);
      const lat = toLat(vz);
      const inside = isInsideIraq(lon, lat);
      insideMask[i] = inside ? 1 : 0;

      const bh = inside ? iraqHeightLonLat(lon, lat) + 0.35 : -0.35;
      baseHeights[i] = bh;

      const c = new THREE.Color();
      if (!inside) {
        c.setHex(0x0b172a);
      } else if (bh > 3.5) {
        c.setHex(0xf1f5f9);
      } else if (bh > 2.2) {
        c.setHex(0x78716c);
      } else if (bh > 1.35) {
        c.setHex(0xb45309);
      } else if (lon < 43.2) {
        c.setHex(0xd6b07c);
      } else if (bh < 0.72) {
        c.setHex(0x16a34a);
      } else {
        c.setHex(0x84cc16);
      }
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.82,
      metalness: 0.06,
    });
    const terrain = new THREE.Mesh(geo, terrainMat);
    terrain.receiveShadow = true;
    terrain.castShadow = true;
    scene.add(terrain);

    // Iraq 3D Border Glow Line
    const borderPts = [...IRAQ_BORDER_LONLAT, IRAQ_BORDER_LONLAT[0]].map(([lon, lat]) => {
      const vx = ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * sizeX - sizeX / 2;
      const vz = ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * sizeZ - sizeZ / 2;
      return new THREE.Vector3(vx, (iraqHeightLonLat(lon, lat) + 0.42), vz);
    });
    const borderLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(borderPts),
      new THREE.LineBasicMaterial({ color: 0xfbbf24 }),
    );
    scene.add(borderLine);

    // 3D Tigris & Euphrates River Ribbons
    const buildRiverRibbon = (path: Array<[number, number]>, colorHex: number) => {
      const pts = path.map(([lon, lat]) => {
        const vx = ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * sizeX - sizeX / 2;
        const vz = ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * sizeZ - sizeZ / 2;
        return new THREE.Vector3(vx, (iraqHeightLonLat(lon, lat) + 0.44), vz);
      });
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 48, 0.075, 6, false),
        new THREE.MeshBasicMaterial({ color: colorHex }),
      );
      scene.add(tube);
    };
    buildRiverRibbon(TIGRIS_PATH, 0x38bdf8);
    buildRiverRibbon(EUPHRATES_PATH, 0x0ea5e9);
    buildRiverRibbon(SHATT_PATH, 0x0284c7);

    // Water / Gulf Plane
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(sizeX, sizeZ),
      new THREE.MeshPhysicalMaterial({
        color: 0x0284c7,
        transparent: true,
        opacity: 0.55,
        roughness: 0.18,
      }),
    );
    water.rotation.x = -Math.PI / 2;
    scene.add(water);

    // 3D Landmark Pins at real Lon/Lat
    const pins: Array<{ mesh: THREE.Mesh; lon: number; lat: number; label: string }> = [];
    const landmarks: Array<{ lon: number; lat: number; col: number; label: string }> = [
      { lon: 44.98, lat: 36.75, col: 0xf8fafc, label: 'قمة جبل هلكرد (3,607 م) — أربيل: أعلى قمة في العراق' },
      { lon: 42.82, lat: 36.63, col: 0x38bdf8, label: 'سد الموصل — نينوى: أكبر سد خزني على نهر دجلة' },
      { lon: 44.37, lat: 33.33, col: 0xef4444, label: 'بغداد — عاصمة العراق في قلب السهل الرسوبي' },
      { lon: 40.3, lat: 33.0, col: 0xf59e0b, label: 'الهضبة الغربية — الأنبار (الرطبة): هضبة صحراوية شاسعة غنية بالفوسفات والغاز' },
      { lon: 46.9, lat: 31.1, col: 0x22c55e, label: 'أهوار الجنوب — الجبايش والحويزة والحمار' },
      { lon: 48.2, lat: 30.15, col: 0x0ea5e9, label: 'البصرة وشط العرب والفاو — المنفذ البحري على الخليج العربي' },
    ];

    landmarks.forEach((lm) => {
      const pin = new THREE.Mesh(
        new THREE.ConeGeometry(0.26, 0.85, 12),
        new THREE.MeshStandardMaterial({ color: lm.col, roughness: 0.3 }),
      );
      pin.rotation.x = Math.PI;
      scene.add(pin);
      pins.push({ mesh: pin, lon: lm.lon, lat: lm.lat, label: lm.label });
    });

    const raycaster = new THREE.Raycaster();
    return {
      onFrame: () => {
        const ex = exRef.current;
        for (let i = 0; i < pos.count; i++) {
          pos.setY(i, insideMask[i] ? baseHeights[i] * ex : -0.35);
        }
        pos.needsUpdate = true;
        geo.computeVertexNormals();
        water.position.y = wlRef.current;
        pins.forEach((p) => {
          const vx = ((p.lon - LON_MIN) / (LON_MAX - LON_MIN)) * sizeX - sizeX / 2;
          const vz = ((LAT_MAX - p.lat) / (LAT_MAX - LAT_MIN)) * sizeZ - sizeZ / 2;
          const bh = (iraqHeightLonLat(p.lon, p.lat) + 0.35) * ex;
          p.mesh.position.set(vx, bh + 0.6, vz);
        });
      },
      onPointerTap: (ndcX, ndcY) => {
        raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
        const hits = raycaster.intersectObjects(pins.map((p) => p.mesh), false);
        if (hits.length > 0) {
          const hit = pins.find((p) => p.mesh === hits[0].object);
          if (hit) pinRef.current(hit.label);
        }
      },
    };
  }, []);

  return (
    <ThreeCanvas
      className="w-full h-full"
      cameraPos={[0, 12.5, 16.5]}
      cameraTarget={[0, 0.8, 0]}
      backgroundHex={0x07101f}
      fogDensity={0.01}
      onSetup={onSetup}
      setupDeps={[]}
    />
  );
};

type LandUseKey = 'res' | 'com' | 'agr' | 'srv' | 'road' | 'park';
const LAND_USE_TYPES: Record<LandUseKey, { name: string; color: string; emoji: string }> = {
  res: { name: 'سكني', color: '#f59e0b', emoji: '🏠' },
  com: { name: 'تجاري', color: '#8b5cf6', emoji: '🏬' },
  agr: { name: 'زراعي', color: '#84cc16', emoji: '🌾' },
  srv: { name: 'مدارس وصحة', color: '#0284c7', emoji: '🏫' },
  road: { name: 'طرق', color: '#475569', emoji: '🛣' },
  park: { name: 'حدائق', color: '#16a34a', emoji: '🌳' },
};

const RESOURCE_DATASETS = {
  water: {
    name: 'الواردات المائية السنوية (مليار م³)',
    unit: 'مليار م³',
    items: [
      { label: 'نهر دجلة (عند الموصل)', val: 21.2, col: '#0284c7' },
      { label: 'الزاب الكبير', val: 13.1, col: '#38bdf8' },
      { label: 'الزاب الصغير', val: 7.2, col: '#0ea5e9' },
      { label: 'نهر ديالى', val: 5.4, col: '#06b6d4' },
      { label: 'نهر الفرات (عند حديثة)', val: 26.8, col: '#2563eb' },
    ],
  },
  crops: {
    name: 'الإنتاج الزراعي الرئيس (ألف طن)',
    unit: 'ألف طن',
    items: [
      { label: 'القمح (نينوى وواسط)', val: 4200, col: '#eab308' },
      { label: 'الشعير', val: 1350, col: '#ca8a04' },
      { label: 'التمور (البصرة وكربلاء)', val: 740, col: '#b45309' },
      { label: 'الرز العنبر (النجف والقادسية)', val: 380, col: '#16a34a' },
      { label: 'الحمضيات (ديالى)', val: 260, col: '#f97316' },
    ],
  },
  energy: {
    name: 'الإنتاج النفطي التقديري (ألف برميل/يوم)',
    unit: 'ألف برميل',
    items: [
      { label: 'حقول البصرة (الرميلة/القرنة)', val: 3150, col: '#0f172a' },
      { label: 'حقول ميسان', val: 480, col: '#334155' },
      { label: 'حقول كركوك', val: 420, col: '#475569' },
      { label: 'ذي قار (الناصرية والغراف)', val: 310, col: '#64748b' },
      { label: 'واسط (الأحدب وبدرة)', val: 190, col: '#94a3b8' },
    ],
  },
  pop: {
    name: 'التوزيع السكاني التقريبي (مليون نسمة)',
    unit: 'مليون',
    items: [
      { label: 'بغداد', val: 9.2, col: '#dc2626' },
      { label: 'نينوى', val: 4.1, col: '#0284c7' },
      { label: 'البصرة', val: 3.3, col: '#059669' },
      { label: 'ذي قار', val: 2.3, col: '#7c3aed' },
      { label: 'أربيل', val: 2.1, col: '#d97706' },
      { label: 'الأنبار', val: 2.0, col: '#b45309' },
    ],
  },
};

export const IraqGeographyLab: React.FC<IraqGeographyLabProps> = ({
  studentName,
  dark,
  onToggleDark,
  onGoHome,
  onProgressChange,
}) => {
  const [activeExpId, setActiveExpId] = useState<GeoExpId>('atlas');
  const [selectedGovId, setSelectedGovId] = useState<string>('baghdad');
  const [layers, setLayers] = useState<Record<GeoLayerKey, boolean>>({
    govs: true,
    relief: true,
    rivers: true,
    dams: true,
    resources: false,
    climate: false,
  });

  // #19 Map Scale Ruler state
  const [mapScaleDenom, setMapScaleDenom] = useState<number>(5000000); // 1:5,000,000
  const [rulerPts, setRulerPts] = useState<Array<{ x: number; y: number; lon: number; lat: number; label?: string }>>(() => {
    const bgd = lonLatToXY(44.37, 33.33);
    const bsr = lonLatToXY(47.65, 30.35);
    return [
      { x: bgd[0], y: bgd[1], lon: 44.37, lat: 33.33, label: 'بغداد' },
      { x: bsr[0], y: bsr[1], lon: 47.65, lat: 30.35, label: 'البصرة' },
    ];
  });

  // #20 Weather Observation state
  const [weatherCity, setWeatherCity] = useState<string>('بغداد');
  const [tempC, setTempC] = useState<number>(34);
  const [windSpeed, setWindSpeed] = useState<number>(18);
  const [windDir, setWindDir] = useState<string>('شمالية غربية');
  const [skyCond, setSkyCond] = useState<'مشمس' | 'غائم جزئياً' | 'ماطر' | 'مغبر'>('مشمس');
  const [weatherDays, setWeatherDays] = useState<Array<{ day: number; temp: number; wind: number; dir: string; sky: string }>>([
    { day: 1, temp: 31, wind: 14, dir: 'شمالية غربية', sky: 'مشمس' },
    { day: 2, temp: 33, wind: 19, dir: 'شمالية غربية', sky: 'مشمس' },
    { day: 3, temp: 29, wind: 26, dir: 'غربية', sky: 'غائم جزئياً' },
  ]);

  // #21 Water Erosion state
  const [slopeDeg, setSlopeDeg] = useState<number>(20);
  const [rainLevel, setRainLevel] = useState<'خفيف' | 'متوسط' | 'غزير'>('متوسط');
  const [raining, setRaining] = useState<boolean>(false);
  const [erosionProgress, setErosionProgress] = useState<number>(0);

  // #22 Urban Land Use Grid (7 cols x 5 rows = 35 blocks)
  const [activeBrush, setActiveBrush] = useState<LandUseKey>('res');
  const [landGrid, setLandGrid] = useState<LandUseKey[]>([
    'agr', 'agr', 'road', 'res', 'res', 'park', 'agr',
    'agr', 'res', 'road', 'res', 'srv', 'res', 'res',
    'road', 'road', 'road', 'com', 'road', 'road', 'road',
    'res', 'srv', 'road', 'com', 'res', 'park', 'res',
    'res', 'res', 'road', 'agr', 'agr', 'agr', 'park',
  ]);

  // #23 Climate Maps comparison state
  const [climateMetric, setClimateMetric] = useState<'rain' | 'july' | 'jan'>('rain');
  const [stationAId, setStationAId] = useState<string>('duhok');
  const [stationBId, setStationBId] = useState<string>('basra');

  // #24 Resource Stats state
  const [resourceKey, setResourceKey] = useState<keyof typeof RESOURCE_DATASETS>('water');

  // 3D Terrain Sliders
  const [exaggeration, setExaggeration] = useState<number>(1.0);
  const [waterLevel, setWaterLevel] = useState<number>(0.18);
  const [pin3DInfo, setPin3DInfo] = useState<string>('اضغط على أي معلم على مجسم العراق ثلاثي الأبعاد لمعرفة تفاصيله.');

  // Quiz state
  const [quizIdx, setQuizIdx] = useState<number>(0);
  const [quizScore, setQuizScore] = useState<number>(0);
  const [quizFeedback, setQuizFeedback] = useState<string>('');
  const [quizFinished, setQuizFinished] = useState<boolean>(false);

  const [completedList, setCompletedList] = useState<string[]>(() => getCompletedExperiments('geography'));
  const [savedLogs, setSavedLogs] = useState<Array<Array<string | number>>>(() => getLabLogs('geography', 'atlas'));
  const [note, setNote] = useState<string>(() => getLabNote('geography', 'atlas'));
  const [reportOpen, setReportOpen] = useState<boolean>(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const svgMapRef = useRef<SVGSVGElement | null>(null);

  const activeExp = useMemo(
    () => GEO_EXPS.find((e) => e.id === activeExpId) || GEO_EXPS[0],
    [activeExpId],
  );

  useEffect(() => {
    setSavedLogs(getLabLogs('geography', activeExpId));
    setNote(getLabNote('geography', activeExpId));
  }, [activeExpId]);

  useEffect(() => {
    if (!raining) return;
    const iv = window.setInterval(() => {
      setErosionProgress((p) => {
        if (p >= 100) {
          setRaining(false);
          return 100;
        }
        return p + 3;
      });
    }, 90);
    return () => window.clearInterval(iv);
  }, [raining]);

  const selectedGov = useMemo(
    () => GOVERNORATES.find((g) => g.id === selectedGovId) || GOVERNORATES[8],
    [selectedGovId],
  );

  const toggleLayer = (k: GeoLayerKey) => {
    setLayers((prev) => ({ ...prev, [k]: !prev[k] }));
  };

  // Map Scale #19 distance computation
  const rulerStats = useMemo(() => {
    let totalKm = 0;
    for (let i = 1; i < rulerPts.length; i++) {
      totalKm += geoDistanceKm(rulerPts[i - 1].lon, rulerPts[i - 1].lat, rulerPts[i].lon, rulerPts[i].lat);
    }
    const mapCm = (totalKm * 100000) / mapScaleDenom;
    return { totalKm, mapCm };
  }, [rulerPts, mapScaleDenom]);

  // Water Erosion #21 calculations
  const erosionStats = useMemo(() => {
    const rainMul = rainLevel === 'خفيف' ? 0.6 : rainLevel === 'متوسط' ? 1.0 : 1.65;
    const slopeMul = slopeDeg / 18;
    const prog = erosionProgress / 100;
    const bareLossG = Number((185 * rainMul * slopeMul * prog).toFixed(1));
    const vegLossG = Number((16 * rainMul * slopeMul * prog).toFixed(1));
    const bareRunoff = Number((68 * rainMul * (0.6 + slopeMul * 0.4)).toFixed(0));
    const vegRunoff = Number((22 * rainMul * (0.6 + slopeMul * 0.4)).toFixed(0));
    return { bareLossG, vegLossG, bareRunoff, vegRunoff };
  }, [rainLevel, slopeDeg, erosionProgress]);

  // Urban Land Use #22 summary
  const landStats = useMemo(() => {
    const counts: Record<LandUseKey, number> = { res: 0, com: 0, agr: 0, srv: 0, road: 0, park: 0 };
    landGrid.forEach((cell) => { counts[cell] += 1; });
    const tot = landGrid.length;
    const pct = (k: LandUseKey) => Math.round((counts[k] / tot) * 100);
    const estPop = counts.res * 320 + counts.com * 85;
    return { counts, pct, estPop };
  }, [landGrid]);

  const handleGovClick = (gov: GovMeta, e?: React.MouseEvent) => {
    if (activeExpId === 'map_scale' && e) {
      const [x, y] = lonLatToXY(gov.lon, gov.lat);
      setRulerPts((prev) => [...prev, { x, y, lon: gov.lon, lat: gov.lat, label: gov.name }]);
      return;
    }

    if (activeExpId === 'quiz' && !quizFinished) {
      const q = IRAQ_QUIZ[quizIdx];
      const correct = gov.id === q.targetGovId;
      const nextScore = correct ? quizScore + 1 : quizScore;
      if (correct) {
        setQuizScore(nextScore);
        setQuizFeedback(`✅ أحسنت! (${gov.name}) إجابة صحيحة.`);
      } else {
        const rightGov = GOVERNORATES.find((g) => g.id === q.targetGovId);
        setQuizFeedback(`❌ اخترت ${gov.name}، والإجابة الصحيحة هي: ${rightGov?.name}.`);
      }

      if (quizIdx + 1 >= IRAQ_QUIZ.length) {
        const pct = Math.round((nextScore / IRAQ_QUIZ.length) * 100);
        saveLabQuizScore('geography', pct);
        setCompletedList(toggleExperimentCompleted('geography', 'quiz', true));
        onProgressChange?.();
        setQuizFinished(true);
      } else {
        setQuizIdx((i) => i + 1);
      }
      return;
    }

    setSelectedGovId(gov.id);
    if (!completedList.includes(activeExpId)) {
      setCompletedList(toggleExperimentCompleted('geography', activeExpId, true));
      onProgressChange?.();
    }
  };

  const handleMapBackgroundClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (activeExpId !== 'map_scale' || !svgMapRef.current) return;
    const rect = svgMapRef.current.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * 800;
    const svgY = ((e.clientY - rect.top) / rect.height) * 720;
    const lon = LON_MIN + ((svgX - 105) / 590) * (LON_MAX - LON_MIN);
    const lat = LAT_MIN + ((665 - svgY) / 590) * (LAT_MAX - LAT_MIN);
    if (!isInsideIraq(lon, lat)) return;
    setRulerPts((prev) => [...prev, { x: svgX, y: svgY, lon, lat }]);
  };

  const restartQuiz = () => {
    setQuizIdx(0);
    setQuizScore(0);
    setQuizFeedback('');
    setQuizFinished(false);
  };

  const govFillColor = (gov: GovMeta) => {
    if (activeExpId === 'climate_maps') {
      if (climateMetric === 'rain') {
        if (gov.rainMm >= 500) return '#0284c7';
        if (gov.rainMm >= 300) return '#38bdf8';
        if (gov.rainMm >= 150) return '#7dd3fc';
        return '#fde68a';
      }
      if (climateMetric === 'july') {
        if (gov.julyC >= 45) return '#b91c1c';
        if (gov.julyC >= 42) return '#ea580c';
        return '#f59e0b';
      }
      if (gov.janC <= 7) return '#3b82f6';
      if (gov.janC <= 10) return '#60a5fa';
      return '#fbbf24';
    }
    if (layers.relief || activeExpId === 'map_scale') {
      if (gov.region === 'جبلية') return '#57534e';
      if (gov.region === 'متموجة') return '#a16207';
      if (gov.region === 'سهل رسوبي') return '#15803d';
      return '#b45309';
    }
    return '#1e293b';
  };

  const handleRecordExp = () => {
    let row: Array<string | number> = [];
    if (activeExpId === 'atlas') {
      row = [selectedGov.name, selectedGov.region, selectedGov.rivers, selectedGov.climate];
    } else if (activeExpId === 'map_scale') {
      const lbl = rulerPts.map((p) => p.label || 'نقطة').join(' ← ');
      row = [lbl || 'مسار مخصص', `1:${mapScaleDenom.toLocaleString()}`, rulerStats.mapCm.toFixed(1), Math.round(rulerStats.totalKm)];
    } else if (activeExpId === 'weather_obs') {
      row = [weatherCity, `يوم ${weatherDays.length + 1}`, tempC, windSpeed, skyCond];
    } else if (activeExpId === 'water_erosion') {
      row = [`${slopeDeg}°`, rainLevel, erosionStats.bareLossG, erosionStats.vegLossG];
    } else if (activeExpId === 'urban_landuse') {
      row = [`${landStats.pct('res')}%`, `${landStats.pct('srv')}%`, `${landStats.pct('agr') + landStats.pct('park')}%`, `${landStats.estPop} نسمة`];
    } else if (activeExpId === 'climate_maps') {
      const a = GOVERNORATES.find((g) => g.id === stationAId) || GOVERNORATES[0];
      const b = GOVERNORATES.find((g) => g.id === stationBId) || GOVERNORATES[17];
      const valA = climateMetric === 'rain' ? a.rainMm : climateMetric === 'july' ? a.julyC : a.janC;
      const valB = climateMetric === 'rain' ? b.rainMm : climateMetric === 'july' ? b.julyC : b.janC;
      row = [a.name, b.name, climateMetric === 'rain' ? 'الأمطار mm' : climateMetric === 'july' ? 'حرارة تموز' : 'حرارة كانون الثاني', Math.abs(valA - valB)];
    } else if (activeExpId === 'resource_stats') {
      const ds = RESOURCE_DATASETS[resourceKey];
      const maxItem = ds.items.reduce((p, c) => (c.val > p.val ? c : p), ds.items[0]);
      const minItem = ds.items.reduce((p, c) => (c.val < p.val ? c : p), ds.items[0]);
      const tot = ds.items.reduce((a, b) => a + b.val, 0);
      row = [ds.name.split('(')[0], `${maxItem.label} (${maxItem.val})`, `${minItem.label} (${minItem.val})`, Number(tot.toFixed(1))];
    } else if (activeExpId === 'terrain_3d') {
      row = [pin3DInfo.slice(0, 26), `${exaggeration.toFixed(1)}×`, `${waterLevel.toFixed(2)} m`];
    } else if (activeExpId === 'quiz') {
      row = [`${Math.round((quizScore / IRAQ_QUIZ.length) * 100)}%`, `${quizScore}/${IRAQ_QUIZ.length}`];
    }
    if (row.length) {
      setSavedLogs(appendLabLogs('geography', activeExpId, [row]));
    }
  };

  // Render authentic high-detail SVG Map of Iraq (shared across Atlas, Map Scale #19, Climate Maps #23, Quiz)
  const renderRealisticIraqMap = () => {
    const showRealMap = activeExpId === 'atlas' || activeExpId === 'map_scale' || activeExpId === 'climate_maps' || activeExpId === 'quiz';
    if (!showRealMap) return null;

    const gulfPoly = pointsToSvgPath([[48.18, 29.92], [48.62, 29.96], [49.1, 29.9], [49.1, 28.7], [47.8, 28.7], [47.8, 29.6]]);
    const selectedGovPolygonPts = GOVERNORATES.find((g) => g.id === selectedGovId);

    return (
      <svg
        ref={svgMapRef}
        viewBox="0 0 800 720"
        onClick={handleMapBackgroundClick}
        className="w-full max-w-[680px] aspect-[800/720] lg:max-w-4xl lg:flex-1 lg:min-h-0 lg:aspect-auto select-none rounded-2xl bg-[#071526] border border-slate-800 shadow-inner shrink-0"
      >
        <defs>
          <pattern id="geoGrid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#10253f" strokeWidth={1} />
          </pattern>
        </defs>
        <rect width={800} height={720} fill="url(#geoGrid)" />

        {/* Neighboring Region Labels */}
        <text x={335} y={42} fontSize={14} fontWeight="bold" fill="#64748b" textAnchor="middle">تـركـيـا</text>
        <text x={630} y={240} fontSize={14} fontWeight="bold" fill="#64748b" textAnchor="middle">إيـــران</text>
        <text x={110} y={205} fontSize={13} fontWeight="bold" fill="#64748b" textAnchor="middle">سوريا</text>
        <text x={72} y={375} fontSize={13} fontWeight="bold" fill="#64748b" textAnchor="middle">الأردن</text>
        <text x={245} y={625} fontSize={14} fontWeight="bold" fill="#64748b" textAnchor="middle">المملكة العربية السعودية</text>
        <text x={580} y={665} fontSize={12} fontWeight="bold" fill="#64748b" textAnchor="middle">الكويت</text>

        {/* Arabian Gulf */}
        <path d={gulfPoly} fill="#0284c7" opacity={0.65} />
        <text x={675} y={645} fontSize={13} fontWeight="bold" fill="#bae6fd" textAnchor="middle">الخليج العربي</text>

        {/* Iraq Outer Base Fill */}
        <path d={pointsToSvgPath(IRAQ_BORDER_LONLAT)} fill="#0f172a" stroke="#94a3b8" strokeWidth={3} />

        {/* 18 Realistic Interlocking Governorate Polygons */}
        {GOVERNORATES.map((gov) => {
          const isSel = selectedGovId === gov.id && activeExpId !== 'quiz';
          const fillCol = govFillColor(gov);
          return (
            <path
              key={gov.id}
              d={pointsToSvgPath(gov.poly)}
              fill={fillCol}
              fillOpacity={isSel ? 0.88 : 0.62}
              stroke={isSel ? '#38bdf8' : '#cbd5e1'}
              strokeWidth={isSel ? 2.6 : 1.1}
              className="cursor-pointer transition-opacity hover:opacity-95"
              onClick={(e) => {
                e.stopPropagation();
                handleGovClick(gov, e);
              }}
            />
          );
        })}

        {/* Selected Governorate Highlight Outline */}
        {selectedGovPolygonPts && activeExpId !== 'quiz' && (
          <path
            d={pointsToSvgPath(selectedGovPolygonPts.poly)}
            fill="none"
            stroke="#fde047"
            strokeWidth={2.5}
            className="pointer-events-none"
          />
        )}

        {/* Iraq Outer International Frontier Bold Stroke */}
        <path
          d={pointsToSvgPath(IRAQ_BORDER_LONLAT)}
          fill="none"
          stroke="#f8fafc"
          strokeWidth={2.5}
          strokeLinejoin="round"
          className="pointer-events-none"
        />

        {/* Rivers, 5 Tributaries & Marshes */}
        {(layers.rivers || activeExpId === 'map_scale' || activeExpId === 'climate_maps') && (
          <g className="pointer-events-none">
            {TRIBUTARIES.map((tr) => (
              <path
                key={tr.name}
                d={pointsToPolyline(tr.pts)}
                fill="none"
                stroke="#7dd3fc"
                strokeWidth={2.2}
                strokeLinecap="round"
              />
            ))}
            <path d={pointsToPolyline(TIGRIS_PATH)} fill="none" stroke="#38bdf8" strokeWidth={3.8} strokeLinecap="round" />
            <path d={pointsToPolyline(EUPHRATES_PATH)} fill="none" stroke="#0ea5e9" strokeWidth={3.8} strokeLinecap="round" />
            <path d={pointsToPolyline(SHATT_PATH)} fill="none" stroke="#0284c7" strokeWidth={5.2} strokeLinecap="round" />

            {/* Southern Marshes */}
            {(() => {
              const [hmx, hmy] = lonLatToXY(46.8, 30.85);
              const [hwx, hwy] = lonLatToXY(47.62, 31.42);
              const [dgx, dgy] = lonLatToXY(44.9, 32.7);
              const [efx, efy] = lonLatToXY(42.4, 34.0);
              return (
                <>
                  <ellipse cx={hmx} cy={hmy} rx={26} ry={11} fill="#14b8a6" opacity={0.62} />
                  <ellipse cx={hwx} cy={hwy} rx={15} ry={14} fill="#14b8a6" opacity={0.62} />
                  <text x={hmx} y={hmy + 20} fontSize={10} fontWeight="bold" fill="#5eead4" textAnchor="middle">أهوار الجنوب</text>
                  <text x={dgx + 16} y={dgy} fontSize={11} fontWeight="bold" fill="#bae6fd">دجلة</text>
                  <text x={efx - 16} y={efy + 15} fontSize={11} fontWeight="bold" fill="#bae6fd">الفرات</text>
                </>
              );
            })()}
          </g>
        )}

        {/* Lakes & Dams Layer */}
        {layers.dams && activeExpId !== 'climate_maps' && (
          <g className="pointer-events-none">
            {[
              { lon: 43.25, lat: 33.95, rx: 14, ry: 22, lbl: 'بحيرة الثرثار' },
              { lon: 43.45, lat: 33.28, rx: 11, ry: 8, lbl: 'الحبانية' },
              { lon: 43.65, lat: 32.68, rx: 14, ry: 12, lbl: 'الرزازة' },
              { lon: 44.95, lat: 35.95, rx: 10, ry: 9, lbl: 'بحيرة دوكان' },
            ].map((lk) => {
              const [lx, ly] = lonLatToXY(lk.lon, lk.lat);
              return (
                <g key={lk.lbl}>
                  <ellipse cx={lx} cy={ly} rx={lk.rx} ry={lk.ry} fill="#0369a1" stroke="#bae6fd" strokeWidth={1.2} />
                  <text x={lx - 14} y={ly + 3} fontSize={9.5} fontWeight="bold" fill="#e0f2fe" textAnchor="end">{lk.lbl}</text>
                </g>
              );
            })}
            {[
              { lon: 42.82, lat: 36.63, lbl: 'سد الموصل' },
              { lon: 45.7, lat: 35.1, lbl: 'دربندخان' },
              { lon: 42.35, lat: 34.2, lbl: 'سد حديثة' },
              { lon: 45.82, lat: 32.51, lbl: 'سدة الكوت' },
            ].map((dm) => {
              const [dx, dy] = lonLatToXY(dm.lon, dm.lat);
              return (
                <g key={dm.lbl}>
                  <rect x={dx - 5} y={dy - 3} width={10} height={6} fill="#f43f5e" stroke="#ffffff" strokeWidth={1} />
                  <text x={dx} y={dy - 7} fontSize={9.5} fontWeight="bold" fill="#fda4af" textAnchor="middle">{dm.lbl}</text>
                </g>
              );
            })}
          </g>
        )}

        {/* Oil & Mineral Resources Layer */}
        {layers.resources && (
          <g className="pointer-events-none">
            {[
              { lon: 44.38, lat: 35.48, lbl: '🛢 نفط كركوك' },
              { lon: 47.38, lat: 30.28, lbl: '🛢 الرميلة' },
              { lon: 39.95, lat: 33.9, lbl: '⛏ فوسفات عكاشات' },
              { lon: 43.28, lat: 36.02, lbl: '⛰ كبريت المشراق' },
            ].map((r) => {
              const [rx, ry] = lonLatToXY(r.lon, r.lat);
              return (
                <g key={r.lbl}>
                  <rect x={rx - 44} y={ry - 10} width={88} height={18} rx={5} fill="#0f172a" fillOpacity={0.85} stroke="#facc15" strokeWidth={1} />
                  <text x={rx} y={ry + 3} fontSize={10} fontWeight="bold" fill="#fde047" textAnchor="middle">{r.lbl}</text>
                </g>
              );
            })}
          </g>
        )}

        {/* Governorate Center Cities & Labels */}
        {GOVERNORATES.map((gov) => {
          const [cx, cy] = lonLatToXY(gov.lon, gov.lat);
          const isSel = selectedGovId === gov.id && activeExpId !== 'quiz';
          const climateTxt =
            activeExpId === 'climate_maps'
              ? climateMetric === 'rain'
                ? `${gov.rainMm}mm`
                : climateMetric === 'july'
                  ? `${gov.julyC}°`
                  : `${gov.janC}°`
              : '';
          return (
            <g
              key={gov.id}
              onClick={(e) => {
                e.stopPropagation();
                handleGovClick(gov, e);
              }}
              className="cursor-pointer"
            >
              <circle
                cx={cx}
                cy={cy}
                r={gov.isCapital ? 6.5 : isSel ? 6 : 4.5}
                fill={gov.isCapital ? '#ef4444' : isSel ? '#fde047' : '#ffffff'}
                stroke="#0f172a"
                strokeWidth={1.6}
              />
              {(layers.govs || activeExpId === 'climate_maps' || activeExpId === 'map_scale') && activeExpId !== 'quiz' && (
                <text
                  x={cx}
                  y={cy - 8}
                  fontSize={gov.isCapital ? 12 : 10}
                  fontWeight="bold"
                  fill="#ffffff"
                  stroke="#0f172a"
                  strokeWidth={2.5}
                  paintOrder="stroke"
                  textAnchor="middle"
                >
                  {gov.name} {climateTxt}
                </text>
              )}
            </g>
          );
        })}

        {/* #19 Map Scale Interactive Ruler Overlay */}
        {activeExpId === 'map_scale' && rulerPts.length > 0 && (
          <g className="pointer-events-none">
            {rulerPts.length > 1 && (
              <polyline
                fill="none"
                stroke="#fde047"
                strokeWidth={3.5}
                strokeDasharray="6 4"
                points={rulerPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
              />
            )}
            {rulerPts.map((p, idx) => (
              <g key={idx}>
                <circle cx={p.x} cy={p.y} r={7} fill="#ef4444" stroke="#ffffff" strokeWidth={2} />
                <text x={p.x} y={p.y + 3.5} fontSize={9.5} fontWeight="bold" fill="#ffffff" textAnchor="middle">
                  {idx + 1}
                </text>
              </g>
            ))}
          </g>
        )}

        {/* Authentic North Arrow & Map Scale Bar Legend (bottom-left corner) */}
        <g transform="translate(36 46)" className="pointer-events-none">
          <circle cx={26} cy={26} r={24} fill="#0f172a" fillOpacity={0.85} stroke="#475569" strokeWidth={1.5} />
          <polygon points="26,7 31,26 26,22 21,26" fill="#ef4444" />
          <polygon points="26,45 31,26 26,30 21,26" fill="#94a3b8" />
          <text x={26} y={62} fontSize={12} fontWeight="bold" fill="#f8fafc" textAnchor="middle">شـمـال N</text>
        </g>

        <g transform="translate(26 655)" className="pointer-events-none">
          <rect x={0} y={0} width={165} height={46} rx={8} fill="#0f172a" fillOpacity={0.88} stroke="#475569" />
          <text x={82} y={17} fontSize={10.5} fontWeight="bold" fill="#fde047" textAnchor="middle">
            مقياس الرسم 1:{mapScaleDenom.toLocaleString()}
          </text>
          <rect x={22} y={26} width={60} height={6} fill="#ffffff" />
          <rect x={82} y={26} width={60} height={6} fill="#38bdf8" />
          <text x={22} y={42} fontSize={9} fill="#cbd5e1" textAnchor="middle">0</text>
          <text x={82} y={42} fontSize={9} fill="#cbd5e1" textAnchor="middle">{Math.round(mapScaleDenom / 100000)} km</text>
          <text x={142} y={42} fontSize={9} fill="#cbd5e1" textAnchor="middle">{Math.round((2 * mapScaleDenom) / 100000)} km</text>
        </g>
      </svg>
    );
  };

  // Render SVG Interactive Simulators for #20 Weather, #21 Erosion, #22 Land Use, #24 Statistics
  const renderExperimentSvgStage = () => {
    // #20 Weather Observation Station
    if (activeExpId === 'weather_obs') {
      const avgTemp = weatherDays.length
        ? (weatherDays.reduce((a, b) => a + b.temp, 0) / weatherDays.length).toFixed(1)
        : tempC;
      return (
        <svg viewBox="0 0 800 500" className="w-full max-w-4xl aspect-[800/500] lg:flex-1 lg:min-h-0 lg:aspect-auto select-none rounded-2xl bg-[#0b172a] border border-slate-800 shrink-0">
          <rect x={16} y={16} width={768} height={468} rx={16} fill="#0f1e36" />
          <text x={400} y={48} fontSize={19} fontWeight="bold" fill="#fbbf24" textAnchor="middle">
            محطة الرصد الجوي اليومي — مدينة {weatherCity}
          </text>

          {/* Thermometer (left) */}
          <rect x={75} y={85} width={145} height={240} rx={14} fill="#1e293b" stroke="#334155" strokeWidth={2} />
          <text x={147} y={110} fontSize={13} fontWeight="bold" fill="#cbd5e1" textAnchor="middle">المحرار المئوي</text>
          <rect x={135} y={128} width={24} height={138} rx={12} fill="#0f172a" stroke="#64748b" strokeWidth={2} />
          <rect
            x={139}
            y={135 + (1 - Math.max(0, Math.min(1, tempC / 50))) * 125}
            width={16}
            height={131 - (1 - Math.max(0, Math.min(1, tempC / 50))) * 125}
            rx={6}
            fill={tempC >= 35 ? '#ef4444' : tempC >= 20 ? '#f59e0b' : '#38bdf8'}
          />
          <circle cx={147} cy={272} r={18} fill={tempC >= 35 ? '#ef4444' : tempC >= 20 ? '#f59e0b' : '#38bdf8'} />
          <text x={147} y={310} fontSize={18} fontWeight="bold" fill="#ffffff" textAnchor="middle">{tempC} °C</text>

          {/* Wind Vane & Sky Indicator */}
          <rect x={245} y={85} width={190} height={240} rx={14} fill="#1e293b" stroke="#334155" strokeWidth={2} />
          <text x={340} y={110} fontSize={13} fontWeight="bold" fill="#cbd5e1" textAnchor="middle">حالة السماء والرياح</text>
          <text x={340} y={182} fontSize={58} textAnchor="middle">
            {skyCond === 'مشمس' ? '☀️' : skyCond === 'غائم جزئياً' ? '⛅' : skyCond === 'ماطر' ? '🌧️' : '🌪️'}
          </text>
          <text x={340} y={222} fontSize={16} fontWeight="bold" fill="#38bdf8" textAnchor="middle">{skyCond}</text>
          <text x={340} y={260} fontSize={13} fill="#e2e8f0" textAnchor="middle">الرياح: {windDir}</text>
          <text x={340} y={288} fontSize={16} fontWeight="bold" fill="#4ade80" textAnchor="middle">{windSpeed} km/h</text>

          {/* 7-Day Trend Line Chart */}
          <rect x={460} y={85} width={300} height={240} rx={14} fill="#0b1322" stroke="#334155" strokeWidth={2} />
          <text x={610} y={110} fontSize={13} fontWeight="bold" fill="#fbbf24" textAnchor="middle">
            منحنى درجات الحرارة المسجلة ({weatherDays.length} أيام)
          </text>
          <line x1={490} y1={280} x2={735} y2={280} stroke="#475569" strokeWidth={1.5} />
          <line x1={490} y1={135} x2={490} y2={280} stroke="#475569" strokeWidth={1.5} />
          {weatherDays.length > 0 && (
            <>
              <polyline
                fill="none"
                stroke="#f59e0b"
                strokeWidth={3}
                points={weatherDays
                  .map((d, i) => {
                    const px = 505 + i * (215 / Math.max(1, weatherDays.length - 1));
                    const py = 280 - (d.temp / 50) * 135;
                    return `${px.toFixed(1)},${py.toFixed(1)}`;
                  })
                  .join(' ')}
              />
              {weatherDays.map((d, i) => {
                const px = 505 + i * (215 / Math.max(1, weatherDays.length - 1));
                const py = 280 - (d.temp / 50) * 135;
                return (
                  <g key={d.day}>
                    <circle cx={px} cy={py} r={5} fill="#ef4444" stroke="#ffffff" strokeWidth={1.5} />
                    <text x={px} y={py - 10} fontSize={10} fill="#fde047" textAnchor="middle">{d.temp}°</text>
                    <text x={px} y={298} fontSize={10} fill="#94a3b8" textAnchor="middle">ي{d.day}</text>
                  </g>
                );
              })}
            </>
          )}

          {/* Weather vs Climate Distinction Box */}
          <rect x={75} y={348} width={685} height={112} rx={12} fill="#0f2942" stroke="#0284c7" strokeWidth={1.5} />
          <text x={418} y={378} fontSize={15} fontWeight="bold" fill="#7dd3fc" textAnchor="middle">
            الفرق بين الطقس والمناخ — متوسط الحرارة المسجل: {avgTemp} °C
          </text>
          <text x={418} y={406} fontSize={13} fill="#e2e8f0" textAnchor="middle">
            الطقس: القراءات المتغيرة يومياً خلال هذا الأسبوع ({skyCond}، {tempC}°C، رياح {windDir}).
          </text>
          <text x={418} y={432} fontSize={13} fill="#a7f3d0" textAnchor="middle">
            المناخ: المعدل العام طويل الأمد لفصول السنة في {weatherCity} (صحراوي/جبلي/سهوبي).
          </text>
        </svg>
      );
    }

    // #21 Water Erosion Simulator (Bare Soil vs Vegetated Soil)
    if (activeExpId === 'water_erosion') {
      const prog = erosionProgress / 100;
      const tilt = Math.min(26, Math.max(6, slopeDeg * 0.75));
      const rainDropsCount = rainLevel === 'خفيف' ? 10 : rainLevel === 'متوسط' ? 18 : 28;
      return (
        <svg viewBox="0 0 800 500" className="w-full max-w-4xl aspect-[800/500] lg:flex-1 lg:min-h-0 lg:aspect-auto select-none rounded-2xl bg-[#0c1a2e] border border-slate-800 shrink-0">
          <rect x={16} y={16} width={768} height={468} rx={16} fill="#0e223d" />
          <text x={400} y={46} fontSize={18} fontWeight="bold" fill="#fde047" textAnchor="middle">
            محاكاة التعرية المائية — زاوية الانحدار {slopeDeg}° (المطر: {rainLevel})
          </text>

          {/* Rain Clouds */}
          <text x={215} y={96} fontSize={44} textAnchor="middle">🌧️</text>
          <text x={585} y={96} fontSize={44} textAnchor="middle">🌧️</text>
          {raining &&
            Array.from({ length: rainDropsCount }, (_, idx) => {
              const offset = ((erosionProgress * 6 + idx * 29) % 100) * 1.1;
              const xBase = idx % 2 === 0 ? 130 + (idx % 9) * 18 : 500 + (idx % 9) * 18;
              return (
                <line
                  key={idx}
                  x1={xBase}
                  y1={105 + offset}
                  x2={xBase - 3}
                  y2={119 + offset}
                  stroke="#38bdf8"
                  strokeWidth={2}
                />
              );
            })}

          {/* Tray A: Bare Exposed Soil (Left) */}
          <text x={215} y={136} fontSize={15} fontWeight="bold" fill="#fca5a5" textAnchor="middle">الحوض (أ): تربة مكشوفة</text>
          <g transform={`rotate(${tilt} 215 245)`}>
            <rect x={95} y={220} width={220} height={46} rx={6} fill="#92400e" stroke="#f59e0b" strokeWidth={2.5} />
            {prog > 0.05 && (
              <path d="M110,222 Q185,228 310,225" fill="none" stroke="#38bdf8" strokeWidth={3 + prog * 3} opacity={0.85} />
            )}
          </g>
          {/* Beaker A collecting muddy water + sediment */}
          <rect x={285} y={325} width={85} height={105} rx={6} fill="#0f172a" stroke="#94a3b8" strokeWidth={2.5} />
          {prog > 0.02 && (
            <>
              <rect x={288} y={428 - prog * 78} width={79} height={prog * 78} fill="#9a6b3b" opacity={0.85} />
              <rect x={288} y={428 - prog * 26} width={79} height={prog * 26} fill="#78350f" />
            </>
          )}
          <text x={205} y={400} fontSize={13} fontWeight="bold" fill="#fca5a5" textAnchor="middle">
            تربة منجرفة: {erosionStats.bareLossG} g
          </text>
          <text x={205} y={422} fontSize={12} fill="#cbd5e1" textAnchor="middle">
            الجريان: {erosionStats.bareRunoff} mL/s (عكِر)
          </text>

          {/* Tray B: Vegetated Soil (Right) */}
          <text x={585} y={136} fontSize={15} fontWeight="bold" fill="#6ee7b7" textAnchor="middle">الحوض (ب): تربة مغطاة بالنبات</text>
          <g transform={`rotate(${tilt} 585 245)`}>
            <rect x={465} y={220} width={220} height={46} rx={6} fill="#78350f" stroke="#22c55e" strokeWidth={2.5} />
            {/* Dense green plants & roots */}
            {[485, 515, 545, 575, 605, 635, 665].map((px, i) => (
              <g key={i}>
                <line x1={px} y1={222} x2={px - 6} y2={252} stroke="#fde047" strokeWidth={1.5} opacity={0.65} />
                <line x1={px} y1={222} x2={px + 6} y2={250} stroke="#fde047" strokeWidth={1.5} opacity={0.65} />
                <ellipse cx={px} cy={208} rx={14} ry={13} fill="#16a34a" />
              </g>
            ))}
          </g>
          {/* Beaker B collecting clear water */}
          <rect x={655} y={325} width={85} height={105} rx={6} fill="#0f172a" stroke="#94a3b8" strokeWidth={2.5} />
          {prog > 0.02 && (
            <>
              <rect x={658} y={428 - prog * 45} width={79} height={prog * 45} fill="#38bdf8" opacity={0.78} />
              <rect x={658} y={428 - prog * 4} width={79} height={prog * 4} fill="#78350f" />
            </>
          )}
          <text x={575} y={400} fontSize={13} fontWeight="bold" fill="#6ee7b7" textAnchor="middle">
            تربة منجرفة: {erosionStats.vegLossG} g
          </text>
          <text x={575} y={422} fontSize={12} fill="#cbd5e1" textAnchor="middle">
            الجريان: {erosionStats.vegRunoff} mL/s (صافٍ)
          </text>
        </svg>
      );
    }

    // #22 Urban Land Use Grid Map Builder
    if (activeExpId === 'urban_landuse') {
      const cols = 7;
      const cellW = 86;
      const cellH = 66;
      const startX = 100;
      const startY = 85;
      return (
        <svg viewBox="0 0 800 500" className="w-full max-w-4xl aspect-[800/500] lg:flex-1 lg:min-h-0 lg:aspect-auto select-none rounded-2xl bg-[#0c1a2e] border border-slate-800 shrink-0">
          <rect x={16} y={16} width={768} height={468} rx={16} fill="#0f1f38" />
          <text x={400} y={48} fontSize={18} fontWeight="bold" fill="#fde047" textAnchor="middle">
            خريطة استخدامات الأرض للحي المحلي — اختر أداة وانقر على المربعات للتخطيط
          </text>
          {landGrid.map((cell, idx) => {
            const r = Math.floor(idx / cols);
            const c = idx % cols;
            const x = startX + c * cellW;
            const y = startY + r * cellH;
            const info = LAND_USE_TYPES[cell];
            return (
              <g
                key={idx}
                onClick={() => {
                  setLandGrid((prev) => prev.map((v, i) => (i === idx ? activeBrush : v)));
                }}
                className="cursor-pointer"
              >
                <rect x={x + 2} y={y + 2} width={cellW - 4} height={cellH - 4} rx={8} fill={info.color} stroke="#0f172a" strokeWidth={2} />
                <text x={x + cellW / 2} y={y + 34} fontSize={22} textAnchor="middle">{info.emoji}</text>
                <text x={x + cellW / 2} y={y + 53} fontSize={10.5} fontWeight="bold" fill="#ffffff" textAnchor="middle">{info.name}</text>
              </g>
            );
          })}
          <text x={400} y={452} fontSize={14} fontWeight="bold" fill="#bae6fd" textAnchor="middle">
            السكان المقدرون: {landStats.estPop} نسمة  |  السكني: {landStats.pct('res')}%  |  الحدائق والزراعة: {landStats.pct('agr') + landStats.pct('park')}%  |  الخدمات: {landStats.pct('srv')}%
          </text>
        </svg>
      );
    }

    // #24 Resource Statistics Analyzer Bar Chart
    if (activeExpId === 'resource_stats') {
      const ds = RESOURCE_DATASETS[resourceKey];
      const maxVal = Math.max(...ds.items.map((i) => i.val));
      const total = ds.items.reduce((a, b) => a + b.val, 0);
      return (
        <svg viewBox="0 0 800 500" className="w-full max-w-4xl aspect-[800/500] lg:flex-1 lg:min-h-0 lg:aspect-auto select-none rounded-2xl bg-[#0c1a2e] border border-slate-800 shrink-0">
          <rect x={16} y={16} width={768} height={468} rx={16} fill="#0e1e34" />
          <text x={400} y={48} fontSize={19} fontWeight="bold" fill="#fbbf24" textAnchor="middle">{ds.name}</text>
          <line x1={90} y1={375} x2={720} y2={375} stroke="#64748b" strokeWidth={2.5} />
          <line x1={90} y1={95} x2={90} y2={375} stroke="#64748b" strokeWidth={2.5} />

          {ds.items.map((item, idx) => {
            const barW = 78;
            const gap = (600 - ds.items.length * barW) / (ds.items.length + 1);
            const x = 100 + gap + idx * (barW + gap);
            const h = (item.val / maxVal) * 240;
            const share = Math.round((item.val / total) * 100);
            return (
              <g key={item.label}>
                <rect x={x} y={375 - h} width={barW} height={h} rx={8} fill={item.col} stroke="#e2e8f0" strokeWidth={1.5} />
                <text x={x + barW / 2} y={365 - h} fontSize={13} fontWeight="bold" fill="#fde047" textAnchor="middle">
                  {item.val} ({share}%)
                </text>
                <text x={x + barW / 2} y={398} fontSize={11.5} fontWeight="bold" fill="#e2e8f0" textAnchor="middle">
                  {item.label}
                </text>
              </g>
            );
          })}
          <text x={400} y={448} fontSize={14} fontWeight="bold" fill="#6ee7b7" textAnchor="middle">
            المجموع الكلي: {Number(total.toFixed(1))} {ds.unit}
          </text>
        </svg>
      );
    }

    return null;
  };

  const stationA = GOVERNORATES.find((g) => g.id === stationAId) || GOVERNORATES[0];
  const stationB = GOVERNORATES.find((g) => g.id === stationBId) || GOVERNORATES[17];

  return (
    <LabShell
      title="مختبر جغرافية العراق والبيئة التفاعلي"
      subtitle={activeExp.title}
      accentBgClass="bg-[#0369a1] dark:bg-[#0c4a6e]"
      icon={<Globe2 className="w-4 h-4" />}
      dark={dark}
      onToggleDark={onToggleDark}
      onGoHome={onGoHome}
      isCompleted={completedList.includes(activeExpId)}
      onToggleComplete={() => {
        setCompletedList(toggleExperimentCompleted('geography', activeExpId));
        onProgressChange?.();
      }}
      onOpenReport={() => setReportOpen(true)}
      stageRef={stageRef}
      mobileHeaderActions={
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveExpId('atlas')}
            className={`min-h-[36px] rounded-lg px-2 text-[11px] font-bold cursor-pointer ${activeExpId === 'atlas' ? 'bg-amber-500 text-slate-950' : 'bg-white/15 text-white'}`}
          >
            2D
          </button>
          <button
            type="button"
            onClick={() => setActiveExpId('terrain_3d')}
            className={`min-h-[36px] rounded-lg px-2 text-[11px] font-bold cursor-pointer ${activeExpId === 'terrain_3d' ? 'bg-amber-500 text-slate-950' : 'bg-white/15 text-white'}`}
          >
            3D
          </button>
        </div>
      }
      sideMenu={(closeMenu) => (
        <div className="space-y-2">
          {GEO_EXPS.map((ex) => {
            const active = ex.id === activeExpId;
            const done = completedList.includes(ex.id);
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => {
                  setActiveExpId(ex.id);
                  closeMenu();
                }}
                className={`w-full min-h-[46px] flex items-center justify-between gap-2 rounded-xl border p-2.5 text-right text-xs transition-colors cursor-pointer ${
                  active
                    ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/50 text-sky-900 dark:text-sky-200 font-extrabold'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <div>
                  <div className="text-[10px] font-bold text-sky-600 dark:text-sky-400">{ex.stage}</div>
                  <div>{ex.shortTitle}</div>
                </div>
                {done && <span className="shrink-0 text-emerald-600 dark:text-emerald-400 font-bold">✓</span>}
              </button>
            );
          })}
        </div>
      )}
      headerControls={
        <div className="flex items-center gap-1.5 overflow-x-auto max-w-full">
          <select
            value={activeExpId}
            onChange={(e) => setActiveExpId(e.target.value as GeoExpId)}
            className="h-8 max-w-[230px] sm:max-w-[300px] rounded-lg bg-white/15 px-2.5 text-xs font-bold text-white focus:outline-none cursor-pointer"
            aria-label="اختر التجربة أو الخريطة"
          >
            {GEO_EXPS.map((ex) => (
              <option key={ex.id} value={ex.id} className="text-slate-900">
                {completedList.includes(ex.id) ? '✓ ' : ''}{ex.shortTitle} — {ex.stage}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setActiveExpId('atlas')}
            className={`h-8 rounded-lg px-2 text-xs font-bold cursor-pointer shrink-0 ${activeExpId === 'atlas' ? 'bg-amber-500 text-slate-950' : 'bg-white/15 text-white'}`}
          >
            🗺 خريطة 2D
          </button>
          <button
            type="button"
            onClick={() => setActiveExpId('terrain_3d')}
            className={`h-8 rounded-lg px-2 text-xs font-bold cursor-pointer shrink-0 ${activeExpId === 'terrain_3d' ? 'bg-amber-500 text-slate-950' : 'bg-white/15 text-white'}`}
          >
            ⛰ تضاريس 3D
          </button>
          <button
            type="button"
            onClick={() => setActiveExpId('quiz')}
            className={`h-8 rounded-lg px-2 text-xs font-bold cursor-pointer shrink-0 ${activeExpId === 'quiz' ? 'bg-emerald-500 text-white' : 'bg-white/15 text-white'}`}
          >
            🎯 تحدّي
          </button>
        </div>
      }
      sideControls={
        activeExpId === 'terrain_3d' ? (
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs font-bold mb-1"><span>المبالغة الرأسية للتضاريس</span><span>{exaggeration.toFixed(1)}×</span></div>
              <input type="range" min={0.3} max={2.4} step={0.1} value={exaggeration} onChange={(e) => setExaggeration(Number(e.target.value))} className="w-full accent-sky-600" />
            </div>
            <div>
              <div className="flex justify-between text-xs font-bold mb-1"><span>منسوب المياه والأهوار</span><span>{waterLevel.toFixed(2)} m</span></div>
              <input type="range" min={0.0} max={1.4} step={0.05} value={waterLevel} onChange={(e) => setWaterLevel(Number(e.target.value))} className="w-full accent-sky-600" />
            </div>
            <div className="rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 p-3 text-xs leading-relaxed">
              <div className="font-bold text-sky-900 dark:text-sky-300 mb-1">معلومات المعلم المختار 3D:</div>
              <p>{pin3DInfo}</p>
            </div>
          </div>
        ) : activeExpId === 'map_scale' ? (
          <div className="space-y-3 text-xs">
            <div className="font-bold flex items-center gap-1.5 text-sky-700 dark:text-sky-300">
              <Ruler className="w-4 h-4" />
              <span>أدوات مقياس الرسم والمسطرة</span>
            </div>
            <div>
              <label className="block font-bold mb-1">مقياس الرسم:</label>
              <select
                value={mapScaleDenom}
                onChange={(e) => setMapScaleDenom(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 font-bold"
              >
                <option value={4000000}>1 : 4,000,000 (كل 1سم = 40 كم)</option>
                <option value={5000000}>1 : 5,000,000 (كل 1سم = 50 كم)</option>
                <option value={8000000}>1 : 8,000,000 (كل 1سم = 80 كم)</option>
              </select>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const p1 = lonLatToXY(44.37, 33.33);
                  const p2 = lonLatToXY(43.13, 36.34);
                  setRulerPts([
                    { x: p1[0], y: p1[1], lon: 44.37, lat: 33.33, label: 'بغداد' },
                    { x: p2[0], y: p2[1], lon: 43.13, lat: 36.34, label: 'الموصل' },
                  ]);
                }}
                className="rounded-lg bg-sky-600 text-white py-1.5 font-bold cursor-pointer"
              >
                📏 مسار: بغداد ↔ الموصل
              </button>
              <button
                type="button"
                onClick={() => {
                  const p1 = lonLatToXY(44.37, 33.33);
                  const p2 = lonLatToXY(47.65, 30.35);
                  setRulerPts([
                    { x: p1[0], y: p1[1], lon: 44.37, lat: 33.33, label: 'بغداد' },
                    { x: p2[0], y: p2[1], lon: 47.65, lat: 30.35, label: 'البصرة' },
                  ]);
                }}
                className="rounded-lg bg-sky-600 text-white py-1.5 font-bold cursor-pointer"
              >
                📏 مسار: بغداد ↔ البصرة
              </button>
              <button
                type="button"
                onClick={() => setRulerPts([])}
                className="rounded-lg border border-slate-300 dark:border-slate-700 py-1.5 font-bold cursor-pointer"
              >
                🧹 مسح نقاط المسطرة (انقر على الخريطة للرسم)
              </button>
            </div>
          </div>
        ) : activeExpId === 'weather_obs' ? (
          <div className="space-y-3 text-xs">
            <div className="font-bold flex items-center gap-1.5 text-sky-700 dark:text-sky-300">
              <ThermometerSun className="w-4 h-4" />
              <span>محطة الرصد الجوي</span>
            </div>
            <select value={weatherCity} onChange={(e) => setWeatherCity(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 font-bold">
              {['بغداد', 'أربيل', 'الموصل', 'البصرة', 'الرطبة'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <div>
              <div className="flex justify-between font-bold mb-1"><span>درجة الحرارة اليومية</span><span>{tempC} °C</span></div>
              <input type="range" min={0} max={50} value={tempC} onChange={(e) => setTempC(Number(e.target.value))} className="w-full accent-amber-500" />
            </div>
            <div>
              <div className="flex justify-between font-bold mb-1"><span>سرعة الرياح</span><span>{windSpeed} km/h</span></div>
              <input type="range" min={0} max={60} value={windSpeed} onChange={(e) => setWindSpeed(Number(e.target.value))} className="w-full accent-sky-600" />
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <select value={windDir} onChange={(e) => setWindDir(e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 font-bold">
                {['شمالية غربية', 'جنوبية شرقية', 'غربية', 'شرقية'].map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              <select value={skyCond} onChange={(e) => setSkyCond(e.target.value as typeof skyCond)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 font-bold">
                {(['مشمس', 'غائم جزئياً', 'ماطر', 'مغبر'] as const).map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <button
              type="button"
              onClick={() => setWeatherDays((prev) => [...prev.slice(-6), { day: prev.length + 1, temp: tempC, wind: windSpeed, dir: windDir, sky: skyCond }])}
              className="w-full rounded-xl bg-emerald-600 text-white py-2 font-bold cursor-pointer"
            >
              ➕ أضف رصد اليوم إلى منحنى الأسبوع
            </button>
          </div>
        ) : activeExpId === 'water_erosion' ? (
          <div className="space-y-3 text-xs">
            <div className="font-bold flex items-center gap-1.5 text-sky-700 dark:text-sky-300">
              <CloudRain className="w-4 h-4" />
              <span>ضبط المطر والانحدار</span>
            </div>
            <div>
              <div className="flex justify-between font-bold mb-1"><span>زاوية انحدار التربة</span><span>{slopeDeg}°</span></div>
              <input type="range" min={5} max={35} step={1} value={slopeDeg} onChange={(e) => setSlopeDeg(Number(e.target.value))} className="w-full accent-sky-600" />
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['خفيف', 'متوسط', 'غزير'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setRainLevel(lvl)}
                  className={`rounded-lg py-1.5 font-bold border cursor-pointer ${rainLevel === lvl ? 'bg-sky-600 text-white border-sky-600' : 'border-slate-300 dark:border-slate-700'}`}
                >
                  {lvl}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setErosionProgress(0);
                setRaining(true);
              }}
              className="w-full rounded-xl bg-sky-600 hover:bg-sky-700 text-white py-2.5 font-bold cursor-pointer"
            >
              🌧 ابدأ هطول الأمطار ومراقبة التعرية
            </button>
          </div>
        ) : activeExpId === 'urban_landuse' ? (
          <div className="space-y-2.5 text-xs">
            <div className="font-bold flex items-center gap-1.5 text-sky-700 dark:text-sky-300">
              <Building2 className="w-4 h-4" />
              <span>فرشاة استخدامات الأرض</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.entries(LAND_USE_TYPES) as Array<[LandUseKey, { name: string; color: string; emoji: string }]>).map(([k, v]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setActiveBrush(k)}
                  className={`flex items-center gap-1.5 rounded-xl px-2.5 py-2 font-bold border cursor-pointer ${activeBrush === k ? 'ring-2 ring-sky-500 bg-slate-900 text-white' : 'border-slate-300 dark:border-slate-700'}`}
                >
                  <span>{v.emoji}</span>
                  <span>{v.name}</span>
                </button>
              ))}
            </div>
          </div>
        ) : activeExpId === 'climate_maps' ? (
          <div className="space-y-3 text-xs">
            <div className="font-bold text-sky-700 dark:text-sky-300">طبقات الخريطة المناخية</div>
            <div className="grid grid-cols-1 gap-1.5">
              {(
                [
                  ['rain', '🌧 معدل الأمطار السنوية (mm)'],
                  ['july', '☀ حرارة الصيف — تموز (°C)'],
                  ['jan', '❄ حرارة الشتاء — كانون الثاني (°C)'],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setClimateMetric(k)}
                  className={`rounded-xl px-3 py-2 font-bold text-right border cursor-pointer ${climateMetric === k ? 'bg-sky-600 text-white border-sky-600' : 'border-slate-300 dark:border-slate-700'}`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div>
                <label className="block font-bold mb-1">المحطة (أ)</label>
                <select value={stationAId} onChange={(e) => setStationAId(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 font-bold">
                  {GOVERNORATES.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">المحطة (ب)</label>
                <select value={stationBId} onChange={(e) => setStationBId(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 font-bold">
                  {GOVERNORATES.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </div>
            </div>
          </div>
        ) : activeExpId === 'resource_stats' ? (
          <div className="space-y-2 text-xs">
            <div className="font-bold flex items-center gap-1.5 text-sky-700 dark:text-sky-300">
              <BarChart3 className="w-4 h-4" />
              <span>اختر مجموعة البيانات الإحصائية</span>
            </div>
            {(Object.entries(RESOURCE_DATASETS) as Array<[keyof typeof RESOURCE_DATASETS, typeof RESOURCE_DATASETS['water']]>).map(([k, ds]) => (
              <button
                key={k}
                type="button"
                onClick={() => setResourceKey(k)}
                className={`w-full rounded-xl px-3 py-2 font-bold text-right border cursor-pointer ${resourceKey === k ? 'bg-sky-600 text-white border-sky-600' : 'border-slate-300 dark:border-slate-700'}`}
              >
                {ds.name}
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="text-xs font-bold flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
              <Layers className="w-4 h-4 text-sky-600" />
              <span>طبقات خريطة العراق الحقيقية</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  ['govs', 'المحافظات (18)'],
                  ['relief', 'الأقاليم التضاريسية'],
                  ['rivers', 'دجلة والفرات والأهوار'],
                  ['dams', 'السدود والبحيرات'],
                  ['resources', 'النفط والمعادن'],
                  ['climate', 'المناخ'],
                ] as Array<[GeoLayerKey, string]>
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => toggleLayer(k)}
                  className={`rounded-xl px-2.5 py-2 text-xs font-bold border text-right cursor-pointer ${
                    layers[k]
                      ? 'bg-sky-600 text-white border-sky-600'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {layers[k] ? '✓ ' : ''}{lbl}
                </button>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <label className="block text-xs font-bold">الانتقال السريع لمحافظة:</label>
              <select
                value={selectedGovId}
                onChange={(e) => setSelectedGovId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-xs font-bold"
              >
                {GOVERNORATES.map((g) => (
                  <option key={g.id} value={g.id}>{g.name} ({g.region})</option>
                ))}
              </select>
            </div>
          </div>
        )
      }
      sideReadings={
        <div className="space-y-3">
          {activeExpId === 'map_scale' && (
            <div className="rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 p-3 space-y-1 text-xs">
              <div className="font-extrabold text-sky-900 dark:text-sky-200 flex items-center gap-1.5">
                <Compass className="w-4 h-4" />
                <span>نتيجة مسطرة الخريطة ({rulerPts.length} نقاط)</span>
              </div>
              <div>المسافة على الخريطة: <strong className="font-mono-num">{rulerStats.mapCm.toFixed(2)} cm</strong></div>
              <div>المسافة الحقيقية: <strong className="font-mono-num text-emerald-700 dark:text-emerald-300">{Math.round(rulerStats.totalKm)} km</strong></div>
            </div>
          )}

          {activeExpId === 'climate_maps' && (
            <div className="rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 p-3 text-xs space-y-2">
              <div className="font-extrabold text-sky-900 dark:text-sky-200">مقارنة {stationA.name} 🆚 {stationB.name}</div>
              <div className="grid grid-cols-3 text-center gap-1 font-bold">
                <div className="text-slate-500">العنصر</div>
                <div className="text-sky-700 dark:text-sky-300">{stationA.name}</div>
                <div className="text-amber-700 dark:text-amber-300">{stationB.name}</div>
                <div className="text-slate-600">الأمطار</div>
                <div className="font-mono-num">{stationA.rainMm} mm</div>
                <div className="font-mono-num">{stationB.rainMm} mm</div>
                <div className="text-slate-600">تموز</div>
                <div className="font-mono-num">{stationA.julyC} °C</div>
                <div className="font-mono-num">{stationB.julyC} °C</div>
                <div className="text-slate-600">ك2</div>
                <div className="font-mono-num">{stationA.janC} °C</div>
                <div className="font-mono-num">{stationB.janC} °C</div>
              </div>
            </div>
          )}

          {activeExpId === 'water_erosion' && (
            <div className="rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 p-3 text-xs space-y-1">
              <div className="font-extrabold flex items-center gap-1.5 text-sky-900 dark:text-sky-200">
                <Droplets className="w-4 h-4" />
                <span>نتائج مقارنة التعرية</span>
              </div>
              <div>فقد التربة العارية: <strong className="font-mono-num text-rose-600">{erosionStats.bareLossG} g</strong></div>
              <div>فقد التربة المزروعة: <strong className="font-mono-num text-emerald-600">{erosionStats.vegLossG} g</strong></div>
            </div>
          )}

          {(activeExpId === 'atlas' || activeExpId === 'quiz' || activeExpId === 'terrain_3d') && (
            <div className="rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 p-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-sky-900 dark:text-sky-200 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4" />
                  <span>محافظة {selectedGov.name}</span>
                </h3>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-sky-600 text-white">{selectedGov.region}</span>
              </div>
              <p className="mt-1.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{selectedGov.summary}</p>
              <div className="mt-2 text-[11px] space-y-1 text-slate-600 dark:text-slate-300">
                <div><strong>المساحة:</strong> {selectedGov.areaKm2} كم²</div>
                <div><strong>الأنهار:</strong> {selectedGov.rivers}</div>
                <div><strong>المناخ:</strong> {selectedGov.climate}</div>
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleRecordExp}
              className="flex-1 rounded-xl bg-emerald-600 text-white py-2 text-xs font-bold cursor-pointer"
            >
              📌 سجّل القراءة في الدفتر
            </button>
            <button
              type="button"
              onClick={() => { clearLabLogs('geography', activeExpId); setSavedLogs([]); }}
              className="rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-rose-600 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          {savedLogs.length > 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
              <table className="w-full text-[11px] text-center">
                <thead className="bg-slate-100 dark:bg-slate-800">
                  <tr>
                    {activeExp.logHeaders.map((h) => <th key={h} className="p-1.5">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {savedLogs.map((r, i) => (
                    <tr key={i} className="border-t border-slate-100 dark:border-slate-800">
                      {r.map((cell, ci) => <td key={ci} className="p-1.5 font-mono-num">{cell}</td>)}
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
          <div className="rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 p-3">
            <div className="font-bold text-sky-900 dark:text-sky-300">{activeExp.stage}</div>
            <h3 className="mt-0.5 text-sm font-extrabold text-slate-900 dark:text-white">{activeExp.title}</h3>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
            <div className="font-bold text-amber-600 dark:text-amber-400 mb-1">🎯 الهدف</div>
            <p>{activeExp.goal}</p>
          </div>
          <div className="rounded-xl bg-slate-900 text-amber-300 p-3 font-mono-num">
            {activeExp.law}
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
            <div className="font-bold text-emerald-700 dark:text-emerald-400 mb-1">✅ الاستنتاج العلمي</div>
            <p>{activeExp.concl}</p>
          </div>
        </div>
      }
      sideNotes={
        <textarea
          rows={6}
          value={note}
          onChange={(e) => { setNote(e.target.value); setLabNote('geography', activeExpId, e.target.value); }}
          placeholder="دوّن ملاحظاتك الجغرافية واستنتاجاتك (تُحفظ تلقائياً وتُرفق بالتقرير)..."
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-xs leading-relaxed"
        />
      }
    >
      {activeExpId === 'terrain_3d' ? (
        <div className="w-full h-full min-h-[340px] flex flex-col">
          <div className="flex-1 min-h-[300px]">
            <Iraq3DTerrainView
              exaggeration={exaggeration}
              waterLevel={waterLevel}
              onSelectPin={setPin3DInfo}
            />
          </div>
          <div className="lg:hidden p-3 bg-slate-900 text-sky-200 text-xs border-t border-slate-800">
            <strong>المعلم المختار 3D:</strong> {pin3DInfo}
          </div>
        </div>
      ) : (
        <div className="relative w-full lg:h-full flex flex-col items-center lg:justify-center p-2 sm:p-4 gap-3">
          {activeExpId === 'quiz' && (
            <div className="w-full max-w-2xl rounded-2xl bg-slate-900 text-white p-3.5 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2 z-10 shrink-0">
              {quizFinished ? (
                <div className="flex flex-1 items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Award className="w-6 h-6 text-amber-400 shrink-0" />
                    <div>
                      <div className="text-sm font-extrabold">انتهى التحدي! نتيجتك: {Math.round((quizScore / IRAQ_QUIZ.length) * 100)}%</div>
                      <div className="text-xs text-slate-300">أجبت بشكل صحيح عن {quizScore} من {IRAQ_QUIZ.length} أسئلة.</div>
                    </div>
                  </div>
                  <button type="button" onClick={restartQuiz} className="inline-flex items-center gap-1 rounded-xl bg-amber-500 text-slate-950 px-3 py-2 text-xs font-extrabold cursor-pointer">
                    <RotateCcw className="w-3.5 h-3.5" /> إعادة التحدي
                  </button>
                </div>
              ) : (
                <div className="flex-1">
                  <div className="text-[11px] text-amber-300 font-bold">سؤال {quizIdx + 1} من {IRAQ_QUIZ.length} (النتيجة: {quizScore})</div>
                  <div className="text-xs sm:text-sm font-extrabold mt-0.5">{IRAQ_QUIZ[quizIdx].q}</div>
                  {quizFeedback && <div className="mt-1 text-xs text-emerald-300">{quizFeedback}</div>}
                </div>
              )}
            </div>
          )}

          {renderRealisticIraqMap() || renderExperimentSvgStage()}

          {/* Mobile Complete Details & Quick Controls Card */}
          <div className="lg:hidden w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-xs space-y-2.5 shadow-xs shrink-0">
            {(activeExpId === 'atlas' || activeExpId === 'quiz') && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-sky-800 dark:text-sky-300 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4" />
                    <span>محافظة {selectedGov.name}</span>
                  </span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-sky-600 text-white">{selectedGov.region}</span>
                </div>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{selectedGov.summary}</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[11px] bg-slate-50 dark:bg-slate-800/70 rounded-xl p-2">
                  <div><strong>المساحة:</strong> {selectedGov.areaKm2} كم²</div>
                  <div><strong>الأنهار:</strong> {selectedGov.rivers}</div>
                  <div><strong>المناخ:</strong> {selectedGov.climate}</div>
                </div>
              </>
            )}

            {activeExpId === 'map_scale' && (
              <div className="space-y-2">
                <div className="font-extrabold text-sky-800 dark:text-sky-300">مسطرة الخريطة (1 : {mapScaleDenom.toLocaleString()})</div>
                <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 dark:bg-slate-800/70 rounded-xl p-2">
                  <div><div className="text-[10px] text-slate-500">النقاط</div><div className="font-bold font-mono-num">{rulerPts.length}</div></div>
                  <div><div className="text-[10px] text-slate-500">على الخريطة</div><div className="font-bold font-mono-num">{rulerStats.mapCm.toFixed(2)} cm</div></div>
                  <div><div className="text-[10px] text-slate-500">الحقيقية</div><div className="font-bold text-emerald-600 font-mono-num">{Math.round(rulerStats.totalKm)} km</div></div>
                </div>
                <button type="button" onClick={() => setRulerPts([])} className="w-full min-h-[38px] rounded-xl border border-slate-300 dark:border-slate-700 font-bold cursor-pointer">
                  🧹 مسح نقاط المسطرة (انقر على الخريطة)
                </button>
              </div>
            )}

            {activeExpId === 'climate_maps' && (
              <div className="space-y-2">
                <div className="font-extrabold text-sky-800 dark:text-sky-300">مقارنة {stationA.name} 🆚 {stationB.name}</div>
                <div className="grid grid-cols-3 text-center gap-1 bg-slate-50 dark:bg-slate-800/70 rounded-xl p-2 font-bold">
                  <div className="text-slate-500">العنصر</div><div>{stationA.name}</div><div>{stationB.name}</div>
                  <div className="text-slate-600">الأمطار</div><div className="font-mono-num">{stationA.rainMm} mm</div><div className="font-mono-num">{stationB.rainMm} mm</div>
                  <div className="text-slate-600">تموز</div><div className="font-mono-num">{stationA.julyC}°C</div><div className="font-mono-num">{stationB.julyC}°C</div>
                  <div className="text-slate-600">ك2</div><div className="font-mono-num">{stationA.janC}°C</div><div className="font-mono-num">{stationB.janC}°C</div>
                </div>
              </div>
            )}

            {activeExpId === 'weather_obs' && (
              <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-slate-800/70 rounded-xl p-2.5">
                <div><strong>المدينة:</strong> {weatherCity} ({skyCond})</div>
                <div><strong>الحرارة:</strong> {tempC}°C</div>
                <div><strong>الرياح:</strong> {windDir}</div>
                <div><strong>السرعة:</strong> {windSpeed} km/h</div>
              </div>
            )}

            {activeExpId === 'water_erosion' && (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-slate-800/70 rounded-xl p-2.5">
                  <div className="text-rose-600 font-bold">التربة العارية: {erosionStats.bareLossG} g</div>
                  <div className="text-emerald-600 font-bold">المزروعة: {erosionStats.vegLossG} g</div>
                </div>
                <button
                  type="button"
                  onClick={() => { setErosionProgress(0); setRaining(true); }}
                  className="w-full min-h-[40px] rounded-xl bg-sky-600 text-white font-bold cursor-pointer"
                >
                  🌧 ابدأ هطول الأمطار ({rainLevel} - {slopeDeg}°)
                </button>
              </div>
            )}

            {activeExpId === 'urban_landuse' && (
              <div className="space-y-2">
                <div className="font-bold text-sky-800 dark:text-sky-300">
                  السكان: {landStats.estPop} نسمة | سكني {landStats.pct('res')}% | خضراء {landStats.pct('agr') + landStats.pct('park')}%
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(Object.entries(LAND_USE_TYPES) as Array<[LandUseKey, { name: string; color: string; emoji: string }]>).map(([k, v]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setActiveBrush(k)}
                      className={`min-h-[38px] rounded-xl px-2 py-1 text-[11px] font-bold border cursor-pointer ${activeBrush === k ? 'ring-2 ring-sky-500 bg-slate-900 text-white' : 'border-slate-300 dark:border-slate-700'}`}
                    >
                      {v.emoji} {v.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeExpId === 'resource_stats' && (
              <div className="space-y-2">
                <div className="font-extrabold text-sky-800 dark:text-sky-300">{RESOURCE_DATASETS[resourceKey].name}</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {RESOURCE_DATASETS[resourceKey].items.map((it) => (
                    <div key={it.label} className="flex items-center justify-between rounded-lg bg-slate-50 dark:bg-slate-800/70 px-2.5 py-1.5">
                      <span>{it.label}</span>
                      <strong className="font-mono-num">{it.val}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleRecordExp}
              className="w-full min-h-[40px] rounded-xl bg-emerald-600 text-white font-bold cursor-pointer"
            >
              📌 سجّل القراءة في الدفتر ({savedLogs.length})
            </button>
          </div>
        </div>
      )}

      <LabReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        labId="geography"
        expId={activeExpId}
        defaultTitle={activeExp.title}
        stageLabel={activeExp.stage}
        studentName={studentName}
        goal={activeExp.goal}
        law={activeExp.law}
        tools={activeExp.tools}
        defaultObservations={note}
        defaultConclusion={activeExp.concl}
        logHeaders={activeExp.logHeaders}
        savedLogs={savedLogs}
        stageRef={stageRef}
        accentColorHex="#0369a1"
      />
    </LabShell>
  );
};
