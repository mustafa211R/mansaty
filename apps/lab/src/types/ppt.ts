export type PptTabId = 'home' | 'ins' | 'des' | 'tra' | 'ani' | 'sho' | 'vw' | 'ex';
export type PptShapeKind =
  | 'rect'
  | 'round'
  | 'ellipse'
  | 'tri'
  | 'diamond'
  | 'star'
  | 'arrow'
  | 'line';
export type PptTransition = 'none' | 'fade' | 'push' | 'zoom' | 'wipe';
export type PptAnimation = 'none' | 'appear' | 'fade' | 'fly' | 'zoom';
export type PptSlideLayout = 'title' | 'content' | 'section' | 'two' | 'only' | 'blank';

export interface PptElement {
  id: number;
  t: 'text' | 'shape' | 'img' | 'table';
  x: number;
  y: number;
  w: number;
  h: number;
  fs: number;
  c: string;
  al: 'right' | 'center' | 'left' | 'justify';
  b: number;
  i: number;
  u: number;
  s?: number;
  ff: string;
  html: string;
  ph?: string;
  anim: PptAnimation;
  kind?: PptShapeKind;
  fill?: string;
  stroke?: string;
  sw?: number;
  src?: string;
  resized?: boolean;
}

export interface PptSlide {
  bg: string;
  trans: PptTransition;
  notes: string;
  els: PptElement[];
}

export interface PptDeck {
  slides: PptSlide[];
  theme: string;
  size: '16:9' | '4:3';
}

export interface PptExamFlags {
  z?: boolean;
  bg?: boolean;
  played?: boolean;
  sorter?: boolean;
}

export interface PptExamCriterion {
  t: string;
  p: number;
  h: string;
  k: (deck: PptDeck, flags: PptExamFlags) => boolean;
}

export interface PptExamTask {
  id: string;
  title: string;
  goal: string;
  start: PptSlideLayout[];
  crit: PptExamCriterion[];
}

export interface PptExam {
  id: string;
  icon: string;
  title: string;
  desc: string;
  tasks: PptExamTask[];
}

export interface PptExamConfig {
  name: string;
  min: number;
}

export interface PptExamHistoryItem {
  name: string;
  exam: string;
  task: string;
  score: number;
  date: number;
}
