export type NumberFormatType = 'gen' | 'num' | 'cur' | 'pct' | 'date' | 'txt';
export type AlignType = 'left' | 'center' | 'right';
export type ChartType = 'col' | 'line' | 'pie';
export type CondOp = '>' | '<' | '=' | 'has' | 'scale';

export interface CellStyle {
  b?: number;
  i?: number;
  u?: number;
  bg?: string;
  c?: string;
  al?: AlignType;
  fs?: number;
  ff?: string;
  wrap?: number;
  nf?: NumberFormatType;
  dec?: number | null;
  bt?: number;
  bb?: number;
  bl?: number;
  br?: number;
}

export interface CellData {
  v: string;
  s?: CellStyle;
}

export interface SelectionRange {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
}

export interface CellPos {
  r: number;
  c: number;
}

export interface CondFormatRule {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
  op: CondOp;
  val?: string;
  bg?: string;
  c?: string;
  min?: number;
  max?: number;
}

export interface ChartConfig {
  id: number;
  type: ChartType;
  rng: SelectionRange;
  /** Offset in px from the right edge of the RTL sheet canvas (anchored near column A). */
  rx: number;
  y: number;
  w: number;
  h: number;
  title: string;
}

export interface Sheet {
  name: string;
  cells: Record<string, CellData>;
  cw: Record<number, number>;
  rh: Record<number, number>;
  hidden: Record<number, number>;
  merges: SelectionRange[];
  cf: CondFormatRule[];
  charts: ChartConfig[];
  freeze: number;
}

export interface Workbook {
  sheets: Sheet[];
  active: number;
}

export interface ExamCriterion {
  t: string;
  p: number;
  h: string;
  k: (doc: Workbook, flags: Record<string, boolean>) => boolean;
}

export interface ExamTask {
  id: string;
  title: string;
  goal: string;
  st: () => Record<string, CellData>;
  crit: ExamCriterion[];
}

export interface Exam {
  id: string;
  icon: string;
  title: string;
  desc: string;
  tasks: ExamTask[];
}

export interface ExamConfig {
  name: string;
  min: number;
}

export interface ExamHistoryItem {
  name: string;
  exam: string;
  task: string;
  score: number;
  date: number;
}

export interface EvalFlags {
  ins?: boolean;
  filt?: boolean;
  tbl?: boolean;
}

export type RibbonTabId = 'home' | 'ins' | 'fm' | 'dt' | 'vw' | 'ex';
