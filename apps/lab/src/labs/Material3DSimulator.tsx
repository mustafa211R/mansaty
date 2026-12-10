import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { SlidersHorizontal, X } from 'lucide-react';
import { ThreeCanvas, ThreeSceneContext, ThreeSceneController } from '../components/ThreeCanvas';

const SYMBOLS =
  'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(
    ' ',
  );
const NAMES =
  'Hydrogen Helium Lithium Beryllium Boron Carbon Nitrogen Oxygen Fluorine Neon Sodium Magnesium Aluminium Silicon Phosphorus Sulfur Chlorine Argon Potassium Calcium Scandium Titanium Vanadium Chromium Manganese Iron Cobalt Nickel Copper Zinc Gallium Germanium Arsenic Selenium Bromine Krypton Rubidium Strontium Yttrium Zirconium Niobium Molybdenum Technetium Ruthenium Rhodium Palladium Silver Cadmium Indium Tin Antimony Tellurium Iodine Xenon Caesium Barium Lanthanum Cerium Praseodymium Neodymium Promethium Samarium Europium Gadolinium Terbium Dysprosium Holmium Erbium Thulium Ytterbium Lutetium Hafnium Tantalum Tungsten Rhenium Osmium Iridium Platinum Gold Mercury Thallium Lead Bismuth Polonium Astatine Radon Francium Radium Actinium Thorium Protactinium Uranium Neptunium Plutonium Americium Curium Berkelium Californium Einsteinium Fermium Mendelevium Nobelium Lawrencium Rutherfordium Dubnium Seaborgium Bohrium Hassium Meitnerium Darmstadtium Roentgenium Copernicium Nihonium Flerovium Moscovium Livermorium Tennessine Oganesson'.split(
    ' ',
  );
const MP = [
  14, 1, 454, 1560, 2349, 3820, 63, 54, 53, 25, 371, 923, 933, 1687, 317, 388, 172, 84, 337, 1115,
  1814, 1941, 2183, 2180, 1519, 1811, 1768, 1728, 1358, 693, 303, 1211, 1090, 494, 266, 116, 312, 1050,
  1799, 2128, 2750, 2896, 2430, 2607, 2237, 1828, 1235, 594, 430, 505, 904, 723, 387, 161, 302, 1000,
  1193, 1068, 1208, 1297, 1315, 1345, 1099, 1585, 1629, 1680, 1734, 1802, 1818, 1097, 1925, 2506, 3290,
  3695, 3459, 3306, 2719, 2041, 1337, 234, 577, 601, 544, 527, 575, 202, 300, 973, 1323, 2115, 1841,
  1405, 917, 912, 1449, 1613, 1259, 1173, 1133, 1800, 1100, 1100, 1900, 1900, 1900, 1900, 1900, 1900,
  1900, 1900, 1900, 1900, 1900, 1900, 1900, 1900, 1900, 1900,
];
const BP = [
  20, 4, 1615, 2742, 4200, 4300, 77, 90, 85, 27, 1156, 1363, 2792, 3538, 550, 718, 239, 87, 1032, 1757,
  3109, 3560, 3680, 2944, 2334, 3134, 3200, 3186, 2835, 1180, 2477, 3106, 1300, 958, 332, 120, 961, 1655,
  3609, 4682, 5017, 4912, 4538, 4423, 3968, 3236, 2435, 1040, 2345, 2875, 1860, 1261, 457, 165, 944,
  2170, 3737, 3716, 3403, 3347, 3273, 2067, 1802, 3546, 3503, 2840, 2993, 3141, 2223, 1469, 3675, 4876,
  5731, 5828, 5869, 5285, 4701, 4098, 3129, 630, 1746, 2022, 1837, 1235, 610, 211, 950, 2010, 3471,
  5061, 4300, 4404, 4175, 3505, 2880, 3383, 2900, 1743, 1269, 2000, 1400, 1400, 2000, 2000, 2000, 2000,
  2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000,
];

const SET_GROUPS: Record<string, number[]> = {
  a: [3, 11, 19, 37, 55, 87],
  b: [4, 12, 20, 38, 56, 88],
  n: [2, 10, 18, 36, 54, 86, 118],
  h: [9, 17, 35, 53, 85, 117],
  m: [5, 14, 32, 33, 51, 52],
  o: [1, 6, 7, 8, 15, 16, 34],
  p: [13, 31, 49, 50, 81, 82, 83, 84, 113, 114, 115, 116],
};
const CAT_COLORS: Record<string, string> = {
  a: '#ff6b6b',
  b: '#ffa94d',
  n: '#b197fc',
  h: '#63e6be',
  m: '#a9e34b',
  o: '#4dabf7',
  p: '#94a3b8',
  L: '#f783ac',
  A: '#e599f7',
  T: '#ffd43b',
};
const REAL_COLORS: Record<number, string> = {
  0: '#4aa8ff',
  6: '#2b2b2b',
  11: '#d9d9d9',
  13: '#c9ced4',
  15: '#e8d5a0',
  16: '#f2e24a',
  17: '#c8e65a',
  26: '#8d9199',
  28: '#9aa3ad',
  29: '#b87333',
  30: '#aab4c0',
  35: '#8b2500',
  47: '#dcdcdc',
  50: '#c7ccd1',
  53: '#6a3d9a',
  78: '#d7dbe0',
  79: '#ffd700',
  80: '#cfd3d8',
  82: '#6b7280',
};

function catColor(z: number): string {
  for (const k of Object.keys(SET_GROUPS)) {
    if (SET_GROUPS[k].includes(z)) return CAT_COLORS[k];
  }
  if (z >= 57 && z <= 71) return CAT_COLORS.L;
  if (z >= 89 && z <= 103) return CAT_COLORS.A;
  return CAT_COLORS.T;
}

export interface ElementItem {
  z: number;
  s: string;
  n: string;
  mp: number;
  bp: number;
  c: string;
  r: string;
}

export const ELEMENTS_118: ElementItem[] = [
  { z: 0, s: 'H₂O', n: 'Water (الماء)', mp: 273, bp: 373, c: '#4fd1ff', r: '#4aa8ff' },
  ...Array.from({ length: 118 }, (_, idx) => {
    const z = idx + 1;
    const c = catColor(z);
    return {
      z,
      s: SYMBOLS[idx],
      n: NAMES[idx],
      mp: MP[idx] || 2000,
      bp: BP[idx] || 4000,
      c,
      r: REAL_COLORS[z] || c,
    };
  }),
];

function periodicPos(z: number): [number, number] {
  if (z === 0) return [1, 5];
  if (z === 1) return [1, 1];
  if (z === 2) return [1, 18];
  if (z <= 4) return [2, z - 2];
  if (z <= 10) return [2, z + 8];
  if (z <= 12) return [3, z - 10];
  if (z <= 18) return [3, z];
  if (z <= 36) return [4, z - 18];
  if (z <= 54) return [5, z - 36];
  if (z <= 56) return [6, z - 54];
  if (z <= 71) return [8, z - 54];
  if (z <= 86) return [6, z - 68];
  if (z <= 88) return [7, z - 86];
  if (z <= 103) return [9, z - 86];
  return [7, z - 100];
}

const LNMAX = Math.log(50000);
const T2slider = (T: number) => Math.min(1000, Math.max(0, Math.round((1000 * Math.log(Math.max(1, T))) / LNMAX)));
const slider2lnT = (s: number) => (s / 1000) * LNMAX;
const STATE_NAMES = ['صلب', 'سائل', 'غاز', 'بلازما'] as const;
const STATE_COLORS = ['#9ad0ff', '#38d9a9', '#ffd43b', '#ff6bd6'] as const;
const defaultNeutrons = (p: number) => (p < 2 ? 0 : Math.round(p + 0.021 * Math.pow(p, 5 / 3)));

function computeThresholds(el: number, el2: number, mixX: number, lnP: number, Efield: number) {
  const e = ELEMENTS_118[el];
  const e2 = ELEMENTS_118[el2 >= 0 ? el2 : 0];
  const x = el2 >= 0 ? mixX : 0;
  const P = Math.exp(lnP);
  const mp = (e.mp * (1 - x) + e2.mp * x) * (1 + 0.01 * Math.log(P));
  let bp = (e.bp * (1 - x) + e2.bp * x) * (1 + 0.1 * Math.log(P));
  bp = Math.max(bp, mp * 1.05);
  const tp = Math.max(Math.max(bp * 2.2, 4000) / (1 + Efield * 1.5), bp * 1.1);
  return { mp, bp, tp };
}

export interface Material3DSimulatorProps {
  initialView?: 'macro' | 'particles' | 'atom';
  initialElement?: number;
  onLogObservation?: (msg: string) => void;
}

export const Material3DSimulator: React.FC<Material3DSimulatorProps> = ({
  initialView = 'macro',
  initialElement = 0,
  onLogObservation,
}) => {
  const [el, setEl] = useState<number>(initialElement);
  const [el2, setEl2] = useState<number>(-1);
  const [mixPct, setMixPct] = useState<number>(0);
  const [sliderT, setSliderT] = useState<number>(() => T2slider(263));
  const [sliderP, setSliderP] = useState<number>(400);
  const [eSlider, setESlider] = useState<number>(0);
  const [bSlider, setBSlider] = useState<number>(0);
  const [wSlider, setWSlider] = useState<number>(0);
  const [macro, setMacro] = useState<boolean>(initialView === 'macro');
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [zoomAtom, setZoomAtom] = useState<boolean>(initialView === 'atom');
  const [expMode, setExpMode] = useState<0 | 1 | 2>(0);
  const [tableOpen, setTableOpen] = useState<boolean>(false);
  const [pickSecondMode, setPickSecondMode] = useState<boolean>(false);
  const [mobileControlsOpen, setMobileControlsOpen] = useState<boolean>(false);

  // Atom editor state
  const [atomCfg, setAtomCfg] = useState(() => ({
    z: initialElement,
    ap: initialElement || 8,
    an: initialElement ? defaultNeutrons(initialElement) : 8,
    ae: initialElement || 8,
    wat: initialElement === 0,
  }));

  const [hud, setHud] = useState({
    stateIdx: 0,
    T: 263,
    P: 1,
    vt: 2.1,
    mp: 273,
    bp: 373,
    tp: 4000,
    banner: 'اسحب للتدوير • قرّب بإصبعين للتكبير • انقر على المادة للدخول إلى الذرة',
  });
  const [notes, setNotes] = useState<Array<{ id: number; title: string; body: string; color: string }>>([]);

  const graphRef = useRef<HTMLCanvasElement | null>(null);

  const pushNote = useCallback(
    (title: string, body: string, color = '#4fd1ff') => {
      setNotes((prev) => [{ id: Date.now() + Math.random(), title, body, color }, ...prev].slice(0, 3));
      onLogObservation?.(`${title}: ${body}`);
    },
    [onLogObservation],
  );

  // Shared mutable simulation ref for zero-GC 60fps Three.js loop
  const simRef = useRef({
    el: initialElement,
    el2: -1,
    mixX: 0,
    lnT: Math.log(263),
    tgtT: null as number | null,
    lnP: -4.6 + (11.5 * 400) / 1000,
    E_: 0,
    B_: 0,
    W_: 0,
    macro: initialView === 'macro',
    zoom: initialView === 'atom',
    expM: 0 as 0 | 1 | 2,
    shakeTrigger: 0,
    ap: initialElement || 8,
    an: initialElement ? defaultNeutrons(initialElement) : 8,
    ae: initialElement || 8,
    wat: initialElement === 0,
    atomVersion: 1,
    expVersion: 0,
    photonTrigger: 0,
    flash: 0,
    prevState: -1,
    hist: [] as Array<{ T: number; s: number }>,
  });

  useEffect(() => {
    simRef.current.el = el;
    simRef.current.el2 = el2;
    simRef.current.mixX = mixPct / 100;
    simRef.current.lnP = -4.6 + (11.5 * sliderP) / 1000;
    simRef.current.E_ = eSlider / 100;
    simRef.current.B_ = bSlider / 100;
    simRef.current.W_ = wSlider / 100;
    simRef.current.macro = macro;
    simRef.current.zoom = zoomAtom;
    simRef.current.expM = expMode;
  }, [el, el2, mixPct, sliderP, eSlider, bSlider, wSlider, macro, zoomAtom, expMode]);

  useEffect(() => {
    simRef.current.ap = atomCfg.ap;
    simRef.current.an = atomCfg.an;
    simRef.current.ae = atomCfg.ae;
    simRef.current.wat = atomCfg.wat;
    simRef.current.atomVersion++;
  }, [atomCfg]);

  const openAtomZoom = useCallback(
    (z: number) => {
      const s = simRef.current;
      s.expM = 0;
      setExpMode(0);
      setZoomAtom(true);
      const ap = z || 8;
      const an = z ? defaultNeutrons(z) : 8;
      setAtomCfg({
        z,
        ap,
        an,
        ae: ap,
        wat: z === 0,
      });
      pushNote(
        'تكبير إلى المستوى الذري',
        `${z ? `${ELEMENTS_118[z].n} (${ELEMENTS_118[z].s})` : 'جزيء الماء H₂O'}: نواة في المركز وإلكترونات تدور في أغلفتها.`,
      );
    },
    [pushNote],
  );

  const startPlasmaExp = useCallback(
    (k: 1 | 2) => {
      setZoomAtom(false);
      setExpMode(k);
      simRef.current.tgtT = 300;
      setSliderT(T2slider(300));
      setESlider(55);
      simRef.current.expVersion++;
      pushNote(
        k === 1 ? 'تجربة البلازما الباردة للأسنان' : 'تجربة تعقيم الماء بالبلازما',
        'ارفع المجال الكهربائي لتوليد تيار البلازما وراقب الحفاظ على حرارة منخفضة.',
        '#ff6bd6',
      );
    },
    [pushNote],
  );

  const onSetupThree = useCallback((ctx: ThreeSceneContext): ThreeSceneController => {
    const { scene, camera, controls } = ctx;
    const NP = 512;
    const P = new Float32Array(NP * 3);
    const V = new Float32Array(NP * 3);
    const L = new Float32Array(NP * 3);
    const H = new Float32Array(NP * 3);
    const SF = new Float32Array(NP);
    for (let i = 0; i < NP; i++) {
      const j = i * 3;
      L[j] = ((i % 8) - 3.5) * 0.95;
      L[j + 1] = -4.4 + Math.floor(i / 64) * 0.95;
      L[j + 2] = (Math.floor(i / 8) % 8 - 3.5) * 0.95;
      P[j] = L[j];
      P[j + 1] = L[j + 1];
      P[j + 2] = L[j + 2];
      H[j] = (Math.random() - 0.5) * 8.6;
      H[j + 1] = -4.4 + Math.random() * 4.9;
      H[j + 2] = (Math.random() - 0.5) * 8.6;
      SF[i] = 0.5 + Math.random();
    }

    const box = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(10, 10, 10)),
      new THREE.LineBasicMaterial({ color: 0x4fd1ff, transparent: true, opacity: 0.45 }),
    );
    scene.add(box);

    const grid = new THREE.GridHelper(10, 10, 0x2a4a7a, 0x16264a);
    grid.position.y = -5;
    scene.add(grid);

    const pMat = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.25 });
    const inst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.36, 12, 10), pMat, NP);
    inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    inst.frustumCulled = false;
    scene.add(inst);

    const texCanvas = document.createElement('canvas');
    texCanvas.width = texCanvas.height = 64;
    const tctx = texCanvas.getContext('2d');
    if (tctx) {
      const grad = tctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      tctx.fillStyle = grad;
      tctx.fillRect(0, 0, 64, 64);
    }
    const glowTex = new THREE.CanvasTexture(texCanvas);
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(P, 3));
    const pm = new THREE.PointsMaterial({
      size: 1.8,
      map: glowTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0,
      color: 0x8fb4ff,
    });
    const glow = new THREE.Points(pg, pm);
    glow.frustumCulled = false;
    scene.add(glow);

    // Macro meshes
    const mac = new THREE.Group();
    scene.add(mac);
    const sMat = new THREE.MeshStandardMaterial({
      metalness: 0.72,
      roughness: 0.3,
      transparent: true,
      flatShading: true,
    });
    const lMat = new THREE.MeshStandardMaterial({ metalness: 0.1, roughness: 0.12, transparent: true });
    const rockGeo = new THREE.IcosahedronGeometry(3.4, 3);
    const rp = rockGeo.attributes.position;
    for (let i = 0; i < rp.count; i++) {
      const x = rp.getX(i);
      let y = rp.getY(i);
      const z = rp.getZ(i);
      const n =
        1 +
        0.16 * Math.sin(x * 1.7) * Math.sin(y * 1.9 + 1) * Math.sin(z * 1.5 + 2) +
        0.08 * Math.sin(x * 4 + z * 3);
      y = Math.max(y * n, -2.5);
      rp.setXYZ(i, x * n * 1.12, y, z * n * 1.12);
    }
    rockGeo.computeVertexNormals();
    const solidB = new THREE.Mesh(rockGeo, sMat);
    const liqB = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1, 9.6), lMat);
    mac.add(solidB, liqB);

    const surfG = new THREE.PlaneGeometry(9.6, 9.6, 28, 28);
    surfG.rotateX(-Math.PI / 2);
    const surf = new THREE.Mesh(
      surfG,
      new THREE.MeshStandardMaterial({
        transparent: true,
        roughness: 0.08,
        metalness: 0.25,
        side: THREE.DoubleSide,
      }),
    );
    mac.add(surf);

    const arcs = new THREE.LineSegments(
      new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(384), 3)),
      new THREE.LineBasicMaterial({
        color: 0xff9bf0,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
      }),
    );
    arcs.frustumCulled = false;
    mac.add(arcs);

    // Atom group
    const atomG = new THREE.Group();
    scene.add(atomG);
    let nucG = new THREE.Group();
    let els: Array<{ m: THREE.Mesh; r: number; r0: number; a: number; ex: number; out: boolean }> = [];
    let rings: THREE.Group[] = [];
    let hs: THREE.Mesh[] = [];
    let builtAtomVer = -1;

    // Exp group
    const expG = new THREE.Group();
    scene.add(expG);
    let tg: THREE.Mesh[] = [];
    let alive: number[] = [];
    let toothGroup: THREE.Group | THREE.Mesh | null = null;
    let jetPoints: THREE.Points | null = null;
    let builtExpVer = -1;

    const mkSphere = (r: number, col: number, x: number, y: number, z: number) => {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(r, 12, 10),
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.3 }),
      );
      m.position.set(x, y, z);
      return m;
    };

    const rebuildAtom = () => {
      const s = simRef.current;
      atomG.clear();
      els = [];
      rings = [];
      hs = [];
      nucG = new THREE.Group();
      const cnt = Math.min(s.ap + s.an, 44);
      const np = Math.max(1, Math.round((cnt * s.ap) / Math.max(1, s.ap + s.an)));
      const R = 0.36 * Math.cbrt(cnt) + 0.1;
      for (let i = 0; i < cnt; i++) {
        const theta = i * 2.39996;
        const phi = Math.acos(1 - (2 * (i + 0.5)) / cnt);
        const rad = R * Math.cbrt((i + 1) / cnt);
        nucG.add(
          mkSphere(
            0.28,
            i < np ? 0xff4d4d : 0xb0b8c8,
            rad * Math.sin(phi) * Math.cos(theta),
            rad * Math.sin(phi) * Math.sin(theta),
            rad * Math.cos(phi),
          ),
        );
      }
      atomG.add(nucG);

      const shells = [2, 8, 18, 32, 32, 18, 8];
      let rem = s.ae;
      let shN = 0;
      for (let idx = 0; idx < shells.length && rem > 0; idx++) {
        const c = Math.min(rem, shells[idx]);
        rem -= c;
        shN++;
        const grp = new THREE.Group();
        const r = 1.8 + idx * 0.95;
        grp.rotation.set(idx * 0.75, 0, idx * 0.55);
        const pts: THREE.Vector3[] = [];
        for (let k = 0; k <= 64; k++) {
          pts.push(new THREE.Vector3(Math.cos((k / 64) * Math.PI * 2) * r, 0, Math.sin((k / 64) * Math.PI * 2) * r));
        }
        grp.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(pts),
            new THREE.LineBasicMaterial({ color: 0x4fd1ff, transparent: true, opacity: 0.35 }),
          ),
        );
        for (let k = 0; k < c; k++) {
          const m = mkSphere(0.14, 0x7ffcff, 0, 0, 0);
          grp.add(m);
          els.push({ m, r, r0: r, a: (k / c) * Math.PI * 2, ex: 0, out: rem === 0 });
        }
        atomG.add(grp);
        rings.push(grp);
      }
      if (s.wat && s.ap === 8) {
        [-1, 1].forEach((side) => {
          const h = mkSphere(0.55, 0xffffff, side * 1.5, -1.1, 0);
          atomG.add(h);
          hs.push(h);
        });
      }
      builtAtomVer = s.atomVersion;
    };

    const rebuildExp = () => {
      const k = simRef.current.expM;
      expG.clear();
      tg = [];
      alive = [];
      toothGroup = null;
      jetPoints = null;
      if (!k) {
        builtExpVer = simRef.current.expVersion;
        return;
      }
      if (k === 1) {
        const grp = new THREE.Group();
        const wMat = new THREE.MeshStandardMaterial({ color: 0xf5f2e8, roughness: 0.4 });
        const cr = new THREE.Mesh(new THREE.SphereGeometry(2, 22, 16), wMat);
        cr.scale.set(1.2, 1, 1);
        grp.add(cr);
        [-1, 1].forEach((side) => {
          const root = new THREE.Mesh(new THREE.ConeGeometry(0.7, 3, 12), wMat);
          root.position.set(side * 0.9, -2.6, 0);
          root.rotation.z = Math.PI;
          grp.add(root);
        });
        expG.add(grp);
        toothGroup = grp;
        for (let i = 0; i < 48; i++) {
          const d = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.9, Math.random() - 0.5)
            .normalize()
            .multiplyScalar(2.08);
          d.x *= 1.2;
          const m = mkSphere(0.14, 0x5bff5b, d.x, d.y, d.z);
          expG.add(m);
          tg.push(m);
          alive.push(1);
        }
      } else {
        const tank = new THREE.Mesh(
          new THREE.BoxGeometry(9, 6, 6),
          new THREE.MeshStandardMaterial({ color: 0x4fd1ff, transparent: true, opacity: 0.22 }),
        );
        expG.add(tank);
        toothGroup = tank;
        for (let i = 0; i < 64; i++) {
          const m = mkSphere(
            0.14,
            0xff5555,
            (Math.random() - 0.5) * 8.2,
            (Math.random() - 0.5) * 5.2,
            (Math.random() - 0.5) * 5.2,
          );
          expG.add(m);
          tg.push(m);
          alive.push(1);
        }
      }
      const jp = new Float32Array(240);
      const jGeo = new THREE.BufferGeometry();
      jGeo.setAttribute('position', new THREE.BufferAttribute(jp, 3));
      const jMat = new THREE.PointsMaterial({
        size: 0.9,
        map: glowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0,
        color: 0xff6bd6,
      });
      jetPoints = new THREE.Points(jGeo, jMat);
      expG.add(jetPoints);
      builtExpVer = simRef.current.expVersion;
    };

    const mixVals = { k: 70, c: 5, A: 30, g: 0, p: 0 };
    const dm = new THREE.Object3D();
    const tc = new THREE.Color();
    const c1 = new THREE.Color();
    const c2 = new THREE.Color();
    const rcCol = new THREE.Color();
    const white = new THREE.Color(1, 1, 1);
    const pc0 = new THREE.Color('#ff4fd8');
    const pc1 = new THREE.Color('#7ffcff');
    const rc = new THREE.Raycaster();
    const ndcVec = new THREE.Vector2();

    let hacc = 0;
    let iacc = 0;
    let fr = 0;

    return {
      onPointerTap(ndcX, ndcY) {
        const s = simRef.current;
        if (s.zoom || s.expM) return;
        let z = s.el;
        if (!s.macro) {
          ndcVec.set(ndcX, ndcY);
          rc.setFromCamera(ndcVec, camera);
          const hits = rc.intersectObject(inst);
          if (!hits.length) return;
          const id = hits[0].instanceId ?? 0;
          z = s.el2 >= 0 && SF[id] - 0.5 < s.mixX ? s.el2 : s.el;
        }
        openAtomZoom(z);
      },
      onFrame(dt, elapsed) {
        const s = simRef.current;
        fr++;

        if (s.shakeTrigger > 0) {
          s.shakeTrigger = 0;
          for (let i = 0; i < NP * 3; i++) V[i] += (Math.random() - 0.5) * 12;
        }
        if (s.photonTrigger > 0) {
          s.photonTrigger = 0;
          const pick = els[Math.floor(Math.random() * els.length)];
          if (pick) {
            pick.ex = 2.6;
            s.flash = 0.6;
          }
        }

        if (s.tgtT != null) {
          const d = Math.log(s.tgtT) - s.lnT;
          s.lnT += d * (1 - Math.exp(-1.5 * dt));
          setSliderT(T2slider(Math.exp(s.lnT)));
          if (Math.abs(d) < 0.004) s.tgtT = null;
        }

        const T = Math.exp(s.lnT) * (1 + s.W_ * 0.6);
        const e = ELEMENTS_118[s.el];
        const t = computeThresholds(s.el, s.el2, s.mixX, s.lnP, s.E_);
        const st = T < t.mp ? 0 : T < t.bp ? 1 : T < t.tp ? 2 : 3;

        if (s.prevState !== st) {
          if (s.prevState >= 0) {
            const desc = [
              'الجسيمات مقيّدة في شبكة بلورية منتظمة وتهتز حول مواضعها.',
              'ارتفعت الطاقة الحركية فتغلبت على جزء من الروابط وتنزلق الجسيمات.',
              'تحررت الجسيمات وتتحرك بسرعة عشوائية وتملأ الوعاء.',
              'تأيّنت الذرات إلى أيونات موجبة وإلكترونات حرة متوهجة.',
            ][st];
            pushNote(`انتقال إلى الحالة: ${STATE_NAMES[st]} (${e.n})`, desc, STATE_COLORS[st]);
          }
          s.prevState = st;
        }

        const labMode = !s.zoom && !s.expM;
        inst.visible = labMode && !s.macro;
        mac.visible = labMode && s.macro;
        glow.visible = labMode;
        box.visible = labMode;
        grid.visible = labMode;
        atomG.visible = s.zoom;
        expG.visible = s.expM !== 0;

        if (s.zoom) {
          if (builtAtomVer !== s.atomVersion) rebuildAtom();
          controls.target.set(0, 0, 0);
          s.flash = Math.max(0, s.flash - dt);
          nucG.rotation.y += dt * 0.8;
          const ion = st === 3 ? 1 : s.E_ > 0.8 ? (s.E_ - 0.8) * 5 : 0;
          const sp = 1 + Math.log(1 + T) / 5 + s.W_ * 2;
          for (let i = 0; i < els.length; i++) {
            const o = els[i];
            if (o.ex > 0) {
              o.ex -= dt;
              o.r = o.r0 + 1.8;
              if (o.ex <= 0) {
                o.r = o.r0;
                s.flash = 0.7;
              }
            }
            o.a += (dt * sp * 2.2) / o.r;
            const rr = o.r * (o.out ? 1 + ion * 2.0 : 1);
            o.m.position.set(Math.cos(o.a) * rr, 0, Math.sin(o.a) * rr);
          }
          for (let i = 0; i < rings.length; i++) rings[i].position.x = -s.E_ * 0.7;
          atomG.rotation.z = s.B_ * 0.6;
          for (let i = 0; i < hs.length; i++) {
            const side = i ? 1 : -1;
            const v = Math.sin(elapsed * (4 + T / 60)) * (0.1 + Math.min(0.45, T / 3000));
            hs[i].position.set(side * (1.5 + v), -1.1 + v * 0.5, 0);
          }
          return;
        }

        if (s.expM !== 0) {
          if (builtExpVer !== s.expVersion) rebuildExp();
          controls.target.set(0, 0, 0);
          if (jetPoints) {
            const jx = Math.sin(elapsed * 0.8) * 2.2;
            const pw = s.E_;
            const posArr = jetPoints.geometry.attributes.position.array as Float32Array;
            for (let i = 0; i < 80; i++) {
              const f = i / 80;
              posArr[i * 3] = jx + (Math.random() - 0.5) * f * 1.6;
              posArr[i * 3 + 1] = 5 - f * (s.expM === 1 ? 5 : 8);
              posArr[i * 3 + 2] = (Math.random() - 0.5) * f * 1.6;
            }
            jetPoints.geometry.attributes.position.needsUpdate = true;
            (jetPoints.material as THREE.PointsMaterial).opacity = pw > 0.1 ? 0.3 + pw * 0.6 : 0;
            let killed = 0;
            for (let i = 0; i < tg.length; i++) {
              const m = tg[i];
              if (
                alive[i] &&
                pw > 0.25 &&
                Math.abs(m.position.x - jx) < 1.4 &&
                (s.expM === 2 || m.position.y > -0.8) &&
                Math.random() < dt * pw * 3
              ) {
                alive[i] = 0;
                m.visible = false;
              }
              if (!alive[i]) killed++;
            }
            if (s.expM === 1 && toothGroup instanceof THREE.Group) {
              const hot = T > 330;
              const cr = toothGroup.children[0] as THREE.Mesh;
              (cr.material as THREE.MeshStandardMaterial).color.set(
                hot && pw > 0.25 ? 0x8a5a2b : 0xf5f2e8,
              );
            }
            if (fr % 8 === 0) {
              const pct = tg.length ? Math.round((killed / tg.length) * 100) : 0;
              const hot = T > 330;
              setHud((prev) => ({
                ...prev,
                banner: `${
                  s.expM === 1 ? 'علاج الأسنان بالبلازما' : 'تعقيم الماء بالبلازما'
                }: قُضي على ${pct}% · ${
                  pw <= 0.25
                    ? 'ارفع المجال الكهربائي لتشغيل البلازما'
                    : hot
                      ? '⚠ الحرارة >57°C: خطر حراري'
                      : 'بلازما باردة آمنة'
                }`,
              }));
            }
          }
          return;
        }

        // Lab simulation physics
        controls.target.set(0, -1, 0);
        const tk = [70, 3.5, 0, 0][st];
        const tcc = [5, 1.6, 0.02, 0.02][st];
        const tA =
          st === 0
            ? 15 + 70 * Math.min(1, T / t.mp)
            : st === 1
              ? 50 + (25 * (T - t.mp)) / Math.max(1, t.bp - t.mp)
              : 0;
        const a = 1 - Math.exp(-3 * dt);
        mixVals.k += (tk - mixVals.k) * a;
        mixVals.c += (tcc - mixVals.c) * a;
        mixVals.A += (tA - mixVals.A) * a;
        mixVals.g += ((st > 1 ? 1 : 0) - mixVals.g) * a;
        mixVals.p += ((st === 3 ? 1 : 0) - mixVals.p) * a;

        const vt = 0.9 * Math.pow(1 + T, 0.18) * (1 + 0.8 * mixVals.p);
        const fe = s.el >= 26 && s.el <= 28;

        c1.set(e.r);
        c2.set(ELEMENTS_118[s.el2 >= 0 ? s.el2 : 0].r);

        for (let i = 0; i < NP; i++) {
          const j = i * 3;
          if (st > 0) {
            H[j] = Math.max(-4.3, Math.min(4.3, H[j] + (Math.random() - 0.5) * 0.5));
            H[j + 1] = Math.max(-4.4, Math.min(0.5, H[j + 1] + (Math.random() - 0.5) * 0.5));
            H[j + 2] = Math.max(-4.3, Math.min(4.3, H[j + 2] + (Math.random() - 0.5) * 0.5));
          }
          const hm = st === 0 ? L : H;
          for (let d = 0; d < 3; d++) {
            V[j + d] += (-mixVals.k * (P[j + d] - hm[j + d]) - mixVals.c * V[j + d] + (Math.random() - 0.5) * mixVals.A) * dt;
          }
          if (mixVals.g > 0.01) {
            const sp = Math.hypot(V[j], V[j + 1], V[j + 2]) + 1e-4;
            const tv = vt * SF[i] * (st === 3 && (i & 1) ? 1.8 : 1);
            const r = 1 + (tv / sp - 1) * Math.min(1, 2.5 * dt) * mixVals.g;
            V[j] *= r;
            V[j + 1] *= r;
            V[j + 2] *= r;
          }
          const ch = i & 1 ? 1 : -1;
          V[j] += ch * s.E_ * 30 * (st > 1 ? 1 : 0.15) * dt;
          if (s.B_) {
            if (st === 3) {
              const b = s.B_ * 6 * dt * ch;
              const vx = V[j];
              const vz = V[j + 2];
              V[j] = vx * Math.cos(b) - vz * Math.sin(b);
              V[j + 2] = vx * Math.sin(b) + vz * Math.cos(b);
            } else if (fe) {
              V[j] += s.B_ * 12 * dt;
            }
          }
          for (let d = 0; d < 3; d++) {
            P[j + d] += V[j + d] * dt;
            if (P[j + d] > 4.6) {
              P[j + d] = 4.6;
              V[j + d] *= -0.9;
            } else if (P[j + d] < -4.6) {
              P[j + d] = -4.6;
              V[j + d] *= -0.9;
            }
          }
          const base = s.el2 >= 0 && SF[i] - 0.5 < s.mixX ? c2 : c1;
          const elCol = i & 1 ? pc1 : pc0;
          tc.copy(base).lerp(elCol, mixVals.p);
          inst.setColorAt(i, tc);
          const sc = 1 - 0.55 * mixVals.p * (i & 1);
          dm.position.set(P[j], P[j + 1], P[j + 2]);
          dm.scale.setScalar(sc);
          dm.updateMatrix();
          inst.setMatrixAt(i, dm.matrix);
        }

        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        pg.attributes.position.needsUpdate = true;

        pMat.emissive.setScalar(0.4 * mixVals.p);
        pm.opacity = (s.macro ? 0.3 : 0.15) * mixVals.g + 0.5 * mixVals.p;
        pm.size = (s.macro ? 3.2 : 1.4) + 0.8 * mixVals.p;
        pm.color.set(s.macro ? e.c : '#8fb4ff').lerp(pc0, mixVals.p);

        if (s.macro) {
          const ws = Math.min(1, mixVals.k / 45);
          const wl = Math.max(0, (1 - ws) * (1 - mixVals.g));
          rcCol.set(e.r);
          sMat.color.copy(rcCol);
          sMat.opacity = ws;
          solidB.visible = ws > 0.03;
          solidB.scale.setScalar(0.75 + 0.25 * ws);
          solidB.position.y = -5 + 2.52 * solidB.scale.y;

          lMat.color.copy(rcCol).lerp(white, 0.25);
          lMat.opacity = 0.78 * wl;
          liqB.visible = wl > 0.03;
          liqB.scale.y = 5.4 * wl + 0.01;
          liqB.position.y = -5 + liqB.scale.y / 2 + Math.sin(elapsed * 2) * 0.04;

          surf.visible = wl > 0.03;
          (surf.material as THREE.MeshStandardMaterial).color.copy(rcCol).lerp(white, 0.35);
          (surf.material as THREE.MeshStandardMaterial).opacity = 0.85 * wl;
          surf.position.y = liqB.position.y + liqB.scale.y / 2;
          const amp = 0.07 + 0.9 * Math.min(1, Math.max(0, (T - t.bp * 0.85) / Math.max(1, t.bp * 0.15)));
          const spAttr = surfG.attributes.position;
          for (let i = 0; i < spAttr.count; i++) {
            const x = spAttr.getX(i);
            const z = spAttr.getZ(i);
            spAttr.setY(
              i,
              Math.sin(x * 0.9 + elapsed * 2) * amp +
                Math.cos(z * 1.1 + elapsed * 1.7) * amp +
                Math.sin((x + z) * 1.7 + elapsed * 3.1) * amp * 0.5,
            );
          }
          spAttr.needsUpdate = true;
          if (fr % 3 === 0) surfG.computeVertexNormals();

          arcs.visible = mixVals.p > 0.05;
          if (arcs.visible && fr % 3 === 0) {
            const arr = arcs.geometry.attributes.position.array as Float32Array;
            let k = 0;
            for (let i = 0; i < 8; i++) {
              const ex = (Math.random() - 0.5) * 8;
              const ey = (Math.random() - 0.5) * 7 - 1;
              const ez = (Math.random() - 0.5) * 8;
              let px = 0;
              let py = -1;
              let pz = 0;
              for (let step = 1; step <= 8; step++) {
                const f = step / 8;
                const nx = ex * f + (Math.random() - 0.5) * 1.2;
                const ny = -1 + (ey + 1) * f + (Math.random() - 0.5) * 1.2;
                const nz = ez * f + (Math.random() - 0.5) * 1.2;
                arr[k++] = px;
                arr[k++] = py;
                arr[k++] = pz;
                arr[k++] = nx;
                arr[k++] = ny;
                arr[k++] = nz;
                px = nx;
                py = ny;
                pz = nz;
              }
            }
            arcs.geometry.attributes.position.needsUpdate = true;
            (arcs.material as THREE.LineBasicMaterial).opacity = mixVals.p * 0.9;
          }
        }

        hacc += dt;
        if (hacc > 0.12) {
          hacc = 0;
          s.hist.push({ T, s: st });
          if (s.hist.length > 200) s.hist.shift();
          const gr = graphRef.current;
          if (gr) {
            const gw = (gr.width = Math.max(200, gr.clientWidth));
            const gh = (gr.height = 84);
            const gx = gr.getContext('2d');
            if (gx) {
              const Y = (val: number) =>
                gh - 4 - Math.min(1, Math.max(0, Math.log(Math.max(1, val)) / LNMAX)) * (gh - 8);
              gx.clearRect(0, 0, gw, gh);
              [
                [t.mp, STATE_COLORS[0]],
                [t.bp, STATE_COLORS[1]],
                [t.tp, STATE_COLORS[3]],
              ].forEach(([val, col]) => {
                gx.strokeStyle = col as string;
                gx.globalAlpha = 0.4;
                gx.setLineDash([4, 4]);
                gx.beginPath();
                gx.moveTo(0, Y(val as number));
                gx.lineTo(gw, Y(val as number));
                gx.stroke();
              });
              gx.setLineDash([]);
              gx.globalAlpha = 1;
              gx.lineWidth = 2;
              for (let i = 1; i < s.hist.length; i++) {
                gx.strokeStyle = STATE_COLORS[s.hist[i].s];
                gx.beginPath();
                gx.moveTo(((i - 1) / 200) * gw, Y(s.hist[i - 1].T));
                gx.lineTo((i / 200) * gw, Y(s.hist[i].T));
                gx.stroke();
              }
            }
          }
        }

        iacc += dt;
        if (iacc > 0.15) {
          iacc = 0;
          setHud({
            stateIdx: st,
            T,
            P: Math.exp(s.lnP),
            vt,
            mp: t.mp,
            bp: t.bp,
            tp: t.tp,
            banner: 'انقر على المادة أو أي جسيم للتكبير حتى الذرة · اسحب للتدوير',
          });
        }
      },
      dispose() {
        glowTex.dispose();
        rockGeo.dispose();
        surfG.dispose();
      },
    };
  }, [openAtomZoom, pushNote]);

  const activeElement = ELEMENTS_118[el];
  const atomCharge = atomCfg.ap - atomCfg.ae;
  const atomStable =
    atomCfg.ap <= 83 &&
    atomCfg.an >= atomCfg.ap * 0.9 &&
    atomCfg.an <= atomCfg.ap * (1.02 + 0.0085 * atomCfg.ap) + 1;

  const setTempDirect = (targetK: number) => {
    const clamped = Math.min(50000, Math.max(1, targetK));
    simRef.current.tgtT = clamped;
  };

  const atomControlsList = useMemo(
    () => [
      {
        label: '− إلكترون',
        fn: () => setAtomCfg((p) => ({ ...p, ae: Math.max(0, p.ae - 1) })),
        t: 'تأيّن',
        b: 'إزالة إلكترون تجعل الذرة أيوناً موجباً.',
      },
      {
        label: '+ إلكترون',
        fn: () => setAtomCfg((p) => ({ ...p, ae: Math.min(118, p.ae + 1) })),
        t: 'التقاط إلكترون',
        b: 'الذرة تكتسب شحنة سالبة وتصبح أيوناً سالباً.',
      },
      {
        label: '− نيوترون',
        fn: () => setAtomCfg((p) => ({ ...p, an: Math.max(0, p.an - 1) })),
        t: 'نظير',
        b: 'تغيير عدد النيوترونات يغيّر العدد الكتلي فقط.',
      },
      {
        label: '+ نيوترون',
        fn: () => setAtomCfg((p) => ({ ...p, an: p.an + 1 })),
        t: 'نظير',
        b: 'كثرة النيوترونات قد تجعل النواة مشعّة.',
      },
      {
        label: '− بروتون',
        fn: () => setAtomCfg((p) => ({ ...p, ap: Math.max(1, p.ap - 1), wat: false })),
        t: 'تحوّل عنصري',
        b: 'تغيير عدد البروتونات يغيّر هوية العنصر كلياً.',
      },
      {
        label: '+ بروتون',
        fn: () => setAtomCfg((p) => ({ ...p, ap: Math.min(118, p.ap + 1), wat: false })),
        t: 'تحوّل عنصري',
        b: 'تغيير عدد البروتونات يغيّر هوية العنصر كلياً.',
      },
      {
        label: 'فوتون ضوئي',
        fn: () => {
          simRef.current.photonTrigger++;
        },
        t: 'امتصاص فوتون',
        b: 'يقفز إلكترون إلى مدار أعلى ثم يعود مطلقاً فوتوناً.',
      },
      {
        label: 'تحلل ألفا α',
        fn: () =>
          setAtomCfg((p) =>
            p.ap > 2 && p.an > 1 ? { ...p, ap: p.ap - 2, an: p.an - 2, wat: false } : p,
          ),
        t: 'تحلل ألفا',
        b: 'انطلاق نواة هيليوم (2 بروتون + 2 نيوترون).',
      },
      {
        label: 'تحلل بيتا β',
        fn: () =>
          setAtomCfg((p) =>
            p.an > 0 && p.ap < 118 ? { ...p, an: p.an - 1, ap: p.ap + 1, wat: false } : p,
          ),
        t: 'تحلل بيتا',
        b: 'تحوّل نيوترون إلى بروتون وإطلاق إلكترون.',
      },
      {
        label: 'انشطار نووي',
        fn: () =>
          setAtomCfg((p) =>
            p.ap > 3
              ? {
                  ...p,
                  ap: p.ap >> 1,
                  an: p.an >> 1,
                  ae: Math.min(p.ae, (p.ap >> 1) + 2),
                  wat: false,
                }
              : p,
          ),
        t: 'انشطار نووي',
        b: 'انقسمت النواة مع تحرر طاقة هائلة وفق E = mc².',
      },
      {
        label: 'اندماج نووي',
        fn: () =>
          setAtomCfg((p) =>
            p.ap < 117 ? { ...p, ap: p.ap + 1, an: p.an + 1, wat: false } : p,
          ),
        t: 'اندماج نووي',
        b: 'اندماج النوى الخفيفة يطلق طاقة مثل الشمس.',
      },
      {
        label: 'إعادة الذرة',
        fn: () => openAtomZoom(atomCfg.z),
        t: 'إعادة ضبط',
        b: 'عادت الذرة إلى حالتها الطبيعية.',
      },
    ],
    [atomCfg.z, openAtomZoom],
  );

  const renderControlsBody = () => (
    <>
      {/* Element summary */}
      <div className="rounded-xl border border-slate-800 bg-[#101c34] p-2.5 leading-relaxed text-slate-300">
        <div className="flex items-center justify-between gap-2">
          <strong className="text-sm text-white">
            {activeElement.n} ({activeElement.s})
          </strong>
          <button
            type="button"
            onClick={() => {
              openAtomZoom(el);
              setMobileControlsOpen(false);
            }}
            className="min-h-[36px] rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-500 cursor-pointer"
          >
            تكبير للذرة ⚛
          </button>
        </div>
        <div className="mt-1 text-[11px] text-slate-400">
          انصهار: {Math.round(hud.mp)} K ({Math.round(hud.mp - 273.15)}°C) · غليان:{' '}
          {Math.round(hud.bp)} K ({Math.round(hud.bp - 273.15)}°C) · تأين: ≈{Math.round(hud.tp)} K
        </div>
      </div>

      {/* Atom Editor when zoomed */}
      {zoomAtom && (
        <div className="rounded-xl border border-sky-800 bg-[#0e1a33] p-2.5 space-y-2">
          <div className="text-xs font-bold text-sky-300">التحكم بمكونات الذرة والتفاعلات النووية</div>
          <div className="grid grid-cols-3 gap-1.5">
            {atomControlsList.map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={() => {
                  btn.fn();
                  if (btn.label !== 'إعادة الذرة') {
                    pushNote(btn.t, btn.b, '#ffd43b');
                  }
                }}
                className="min-h-[38px] rounded-lg border border-slate-700 bg-[#16264a] px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-[#1f3a72] cursor-pointer"
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Quick Action Row */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => {
            setPickSecondMode(false);
            setMobileControlsOpen(false);
            setTableOpen(true);
          }}
          className="min-h-[40px] flex-1 rounded-lg border border-slate-700 bg-[#16264a] px-2.5 py-2 font-bold text-white hover:bg-[#1f3a72] cursor-pointer"
        >
          الجدول الدوري (118)
        </button>
        <button
          type="button"
          onClick={() => {
            simRef.current.shakeTrigger++;
          }}
          className="min-h-[40px] rounded-lg border border-slate-700 bg-[#16264a] px-3 py-2 font-bold text-white hover:bg-[#1f3a72] cursor-pointer"
        >
          رجّ
        </button>
        <button
          type="button"
          onClick={() => setAutoRotate((r) => !r)}
          className={`min-h-[40px] rounded-lg border px-3 py-2 font-bold cursor-pointer ${
            autoRotate
              ? 'border-sky-400 bg-sky-600/30 text-sky-200'
              : 'border-slate-700 bg-[#16264a] text-slate-300'
          }`}
        >
          دوران
        </button>
      </div>

      {/* View Mode Switch */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => {
            setZoomAtom(false);
            setExpMode(0);
            setMacro(true);
          }}
          className={`min-h-[38px] rounded-lg border py-1.5 font-bold cursor-pointer ${
            macro && !zoomAtom && !expMode
              ? 'border-sky-400 bg-sky-600 text-white'
              : 'border-slate-700 bg-[#16264a] text-slate-300'
          }`}
        >
          عين مجردة
        </button>
        <button
          type="button"
          onClick={() => {
            setZoomAtom(false);
            setExpMode(0);
            setMacro(false);
          }}
          className={`min-h-[38px] rounded-lg border py-1.5 font-bold cursor-pointer ${
            !macro && !zoomAtom && !expMode
              ? 'border-sky-400 bg-sky-600 text-white'
              : 'border-slate-700 bg-[#16264a] text-slate-300'
          }`}
        >
          جزيئات (512)
        </button>
      </div>

      {/* Sliders */}
      <div className="space-y-2">
        <div>
          <div className="flex justify-between text-[11px]">
            <span>درجة الحرارة</span>
            <strong dir="ltr" className="text-sky-300 font-mono-num">
              {hud.T.toFixed(hud.T < 100 ? 1 : 0)} K | {(hud.T - 273.15).toFixed(0)} °C
            </strong>
          </div>
          <input
            type="range"
            min={0}
            max={1000}
            step={1}
            value={sliderT}
            onChange={(e) => {
              const v = Number(e.target.value);
              setSliderT(v);
              simRef.current.tgtT = null;
              simRef.current.lnT = slider2lnT(v);
            }}
            className="w-full accent-sky-400 touch-manipulation cursor-pointer"
          />
        </div>

        <div>
          <div className="flex justify-between text-[11px]">
            <span>الضغط</span>
            <strong dir="ltr" className="text-sky-300 font-mono-num">
              {hud.P.toFixed(2)} atm
            </strong>
          </div>
          <input
            type="range"
            min={0}
            max={1000}
            step={1}
            value={sliderP}
            onChange={(e) => setSliderP(Number(e.target.value))}
            className="w-full accent-sky-400 touch-manipulation cursor-pointer"
          />
        </div>

        <div className="grid grid-cols-3 gap-2 pt-1">
          <div>
            <div className="text-[10px] text-slate-400">كهربائي {eSlider * 10}V</div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={eSlider}
              onChange={(e) => setESlider(Number(e.target.value))}
              className="w-full accent-sky-400 touch-manipulation cursor-pointer"
            />
          </div>
          <div>
            <div className="text-[10px] text-slate-400">مغناطيسي {((bSlider / 100) * 2).toFixed(1)}T</div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={bSlider}
              onChange={(e) => setBSlider(Number(e.target.value))}
              className="w-full accent-sky-400 touch-manipulation cursor-pointer"
            />
          </div>
          <div>
            <div className="text-[10px] text-slate-400">ميكروويف {wSlider}%</div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={wSlider}
              onChange={(e) => setWSlider(Number(e.target.value))}
              className="w-full accent-sky-400 touch-manipulation cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Thermal Presets */}
      <div>
        <div className="mb-1 text-[11px] font-bold text-sky-300">تجارب حرارية سريعة</div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { label: 'تجميد', fn: () => setTempDirect(hud.mp * 0.6) },
            { label: 'صهر', fn: () => setTempDirect(hud.mp * 1.12) },
            { label: 'غليان', fn: () => setTempDirect(hud.bp * 1.08) },
            { label: 'بلازما', fn: () => setTempDirect(hud.tp * 1.08) },
            { label: '25°C', fn: () => setTempDirect(298) },
          ].map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={p.fn}
              className="min-h-[34px] rounded-lg border border-slate-700 bg-[#16264a] px-2.5 py-1 text-[11px] font-semibold hover:bg-[#1f3a72] cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Second Material Mixing */}
      <div className="rounded-xl border border-slate-800 bg-[#101c34] p-2 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setPickSecondMode(true);
              setMobileControlsOpen(false);
              setTableOpen(true);
            }}
            className="min-h-[34px] rounded-lg border border-slate-700 bg-[#16264a] px-2.5 py-1 text-[11px] font-bold hover:bg-[#1f3a72] cursor-pointer"
          >
            + مادة ثانية: {el2 >= 0 ? ELEMENTS_118[el2].s : '—'}
          </button>
          <span className="font-mono-num text-[11px] text-sky-300">{mixPct}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={mixPct}
          onChange={(e) => setMixPct(Number(e.target.value))}
          className="w-full accent-sky-400"
        />
      </div>

      {/* Advanced Experiments */}
      <div>
        <div className="mb-1 text-[11px] font-bold text-sky-300">تطبيقات البلازما والمغناطيسية</div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => {
              startPlasmaExp(1);
              setMobileControlsOpen(false);
            }}
            className="min-h-[38px] rounded-lg border border-slate-700 bg-[#16264a] px-2 py-1.5 text-[11px] hover:bg-[#1f3a72] cursor-pointer"
          >
            علاج الأسنان بالبلازما
          </button>
          <button
            type="button"
            onClick={() => {
              startPlasmaExp(2);
              setMobileControlsOpen(false);
            }}
            className="min-h-[38px] rounded-lg border border-slate-700 bg-[#16264a] px-2 py-1.5 text-[11px] hover:bg-[#1f3a72] cursor-pointer"
          >
            تعقيم الماء بالبلازما
          </button>
          <button
            type="button"
            onClick={() => {
              setZoomAtom(false);
              setExpMode(0);
              setEl(18);
              setTempDirect(300);
              setESlider(100);
              setMobileControlsOpen(false);
            }}
            className="min-h-[38px] rounded-lg border border-slate-700 bg-[#16264a] px-2 py-1.5 text-[11px] hover:bg-[#1f3a72] cursor-pointer"
          >
            مصباح بلازما (أرغون)
          </button>
          <button
            type="button"
            onClick={() => {
              setZoomAtom(false);
              setExpMode(0);
              setEl(26);
              setTempDirect(293);
              setBSlider(90);
              setMobileControlsOpen(false);
            }}
            className="min-h-[38px] rounded-lg border border-slate-700 bg-[#16264a] px-2 py-1.5 text-[11px] hover:bg-[#1f3a72] cursor-pointer"
          >
            مغناطة الحديد (Fe)
          </button>
        </div>
      </div>

      {/* Live Temperature Graph */}
      <div>
        <div className="mb-1 text-[11px] text-slate-400">منحنى تغيّر الحرارة والحالة</div>
        <canvas ref={graphRef} className="h-[84px] w-full rounded-lg bg-[#080f20] border border-slate-800" />
      </div>
    </>
  );

  return (
    <div className="relative flex flex-col lg:flex-row h-full w-full overflow-hidden bg-[#070b14] text-slate-100">
      {/* 3D Canvas Area */}
      <div className="relative flex-1 min-h-[320px] overflow-hidden">
        <ThreeCanvas
          backgroundHex={0x070b14}
          fogDensity={0.014}
          cameraPos={[14, 10, 17]}
          cameraTarget={[0, -1, 0]}
          autoRotate={autoRotate}
          onSetup={onSetupThree}
        />

        {/* Top Floating Badges (solid dark surface - NO backdrop-blur over WebGL) */}
        <div className="pointer-events-none absolute top-2.5 inset-x-2.5 flex items-center justify-between gap-2">
          <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0b1326] px-3 py-1.5 text-xs font-bold shadow">
            <span className="text-sky-300">محاكي المادة والذرة 3D</span>
            {(zoomAtom || expMode !== 0) && (
              <button
                type="button"
                onClick={() => {
                  setZoomAtom(false);
                  setExpMode(0);
                }}
                className="rounded-md bg-rose-700 px-2 py-0.5 text-[11px] font-bold text-white hover:bg-rose-600 cursor-pointer"
              >
                رجوع للمختبر
              </button>
            )}
          </div>

          <div
            className="rounded-xl border px-3 py-1 text-xs font-extrabold bg-[#0b1326]"
            style={{
              color: STATE_COLORS[hud.stateIdx],
              borderColor: STATE_COLORS[hud.stateIdx],
            }}
          >
            {STATE_NAMES[hud.stateIdx]}
          </div>
        </div>

        {/* Notifications Stack */}
        {notes.length > 0 && (
          <div className="pointer-events-none absolute top-14 right-2.5 z-10 flex w-[min(300px,calc(100%-20px))] flex-col gap-1.5">
            {notes.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => setNotes((prev) => prev.filter((x) => x.id !== n.id))}
                className="pointer-events-auto text-right rounded-xl border border-slate-700 bg-[#0b1326] p-2.5 text-[11px] leading-relaxed shadow cursor-pointer"
                style={{ borderRightWidth: '3px', borderRightColor: n.color }}
              >
                <strong className="block text-xs" style={{ color: n.color }}>
                  {n.title}
                </strong>
                <span className="text-slate-300">{n.body}</span>
              </button>
            ))}
          </div>
        )}

        {/* Bottom HUD Status */}
        <div className="pointer-events-none absolute bottom-2.5 inset-x-2.5 text-center">
          <div className="inline-block rounded-lg border border-slate-700 bg-[#0b1326] px-3 py-1 text-[11px] text-slate-200">
            {zoomAtom ? (
              <span>
                {atomCfg.wat ? 'جزيء الماء H₂O — ' : ''}
                <sup>{atomCfg.ap + atomCfg.an}</sup>
                {ELEMENTS_118[atomCfg.ap]?.s || 'X'} · بروتونات {atomCfg.ap} · نيوترونات {atomCfg.an} ·
                إلكترونات {atomCfg.ae} · شحنة {atomCharge > 0 ? `+${atomCharge}` : atomCharge} —{' '}
                <strong className={atomStable ? 'text-emerald-400' : 'text-rose-400'}>
                  {atomStable ? 'نواة مستقرة' : 'نظير مشع غير مستقر'}
                </strong>
              </span>
            ) : (
              hud.banner
            )}
          </div>
        </div>
      </div>

      {/* Desktop Controls Sidebar */}
      <aside className="hidden lg:block w-[340px] shrink-0 overflow-y-auto xl-scroll border-r border-slate-800 bg-[#0c1426] p-3 space-y-3 text-xs">
        {renderControlsBody()}
      </aside>

      {/* Mobile Compact Bottom Bar */}
      <div className="lg:hidden shrink-0 flex items-center gap-1.5 border-t border-slate-800 bg-[#0b1326] px-2.5 py-2 text-xs">
        <button
          type="button"
          onClick={() => setMobileControlsOpen(true)}
          className="min-h-[42px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 text-white font-bold cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>التحكم والحرارة ({activeElement.s})</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setPickSecondMode(false);
            setTableOpen(true);
          }}
          className="min-h-[42px] rounded-xl border border-slate-700 bg-[#16264a] px-3 font-bold text-slate-100 cursor-pointer"
        >
          ⚛ الجدول (118)
        </button>
        <button
          type="button"
          onClick={() => (zoomAtom ? setZoomAtom(false) : openAtomZoom(el))}
          className="min-h-[42px] rounded-xl border border-sky-500/40 bg-sky-900/40 px-3 font-bold text-sky-200 cursor-pointer"
        >
          {zoomAtom ? 'المادة' : 'الذرة'}
        </button>
      </div>

      {/* Mobile Slide-Over Controls Drawer */}
      {mobileControlsOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex justify-end bg-slate-950/70">
          <div className="h-full w-[90vw] max-w-[380px] flex flex-col bg-[#0c1426] border-r border-slate-800 shadow-2xl">
            <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-slate-800">
              <span className="text-sm font-extrabold text-white">أدوات المحاكاة ({activeElement.n})</span>
              <button
                type="button"
                onClick={() => setMobileControlsOpen(false)}
                className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl bg-slate-800 text-slate-200 cursor-pointer"
                aria-label="إغلاق التحكم"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto xl-scroll p-3 space-y-3 text-xs">
              {renderControlsBody()}
            </div>
          </div>
        </div>
      )}

      {/* Periodic Table Modal */}
      {tableOpen && (
        <div className="absolute inset-0 z-40 overflow-auto bg-[#050810] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 sticky top-0 bg-[#050810] z-10">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTableOpen(false)}
                className="rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
              >
                إغلاق
              </button>
              <span className="text-xs text-slate-300">
                {pickSecondMode
                  ? 'اختر المادة الثانية للخلط (مرّر الجدول أفقياً على الهاتف)'
                  : 'اختر مادة أو عنصراً من الجدول الدوري (118 عنصراً + الماء)'}
              </span>
            </div>
          </div>
          <div
            dir="ltr"
            className="grid gap-1 w-max pb-6"
            style={{ gridTemplateColumns: 'repeat(18, 40px)', gridAutoRows: '40px' }}
          >
            {ELEMENTS_118.map((item) => {
              const [row, col] = periodicPos(item.z);
              const selected = el === item.z;
              return (
                <button
                  key={item.z}
                  type="button"
                  title={`${item.n} (${item.s})`}
                  style={{
                    gridRow: row,
                    gridColumn: col,
                    backgroundColor: item.c,
                  }}
                  onClick={() => {
                    if (pickSecondMode) {
                      setEl2(item.z === el ? -1 : item.z);
                      setPickSecondMode(false);
                    } else {
                      setEl(item.z);
                    }
                    setTableOpen(false);
                    pushNote(
                      `تم اختيار ${item.n}`,
                      `نقطة الانصهار ${item.mp}K ونقطة الغليان ${item.bp}K`,
                      item.c,
                    );
                  }}
                  className={`relative flex flex-col items-center justify-center rounded-md text-xs font-extrabold text-slate-950 cursor-pointer ${
                    selected ? 'ring-2 ring-white scale-105' : 'hover:opacity-90'
                  }`}
                >
                  {item.z > 0 && (
                    <span className="absolute top-0.5 left-1 text-[8px] font-normal opacity-75">
                      {item.z}
                    </span>
                  )}
                  <span>{item.s}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
