export type WordOrientation = 'portrait' | 'landscape';
export type WordMargin = 'normal' | 'narrow' | 'moderate' | 'wide';
export type WordSize = 'A4' | 'A5' | 'Letter';
export type WordTabId = 'home' | 'insert' | 'layout' | 'view' | 'table' | 'pic' | 'exam';

export interface WordLayoutState {
  orientation: WordOrientation;
  margin: WordMargin;
  size: WordSize;
  columns: number;
  zoom: number;
  name: string;
  view: 'print' | 'mobile';
}

export interface WordExamCriterion {
  t: string;
  pts: number;
  hint: string;
  check: (editor: HTMLElement, layout: WordLayoutState) => boolean;
}

export interface WordExamTask {
  id: string;
  title: string;
  goal: string;
  start: string;
  crit: WordExamCriterion[];
}

export interface WordExam {
  id: string;
  icon: string;
  title: string;
  desc: string;
  tasks: WordExamTask[];
}

export interface WordExamConfig {
  name: string;
  timer: boolean;
  scope: 'task' | 'exam';
  taskMin: number;
  examMin: number;
  live: boolean;
}

export interface WordExamHistoryItem {
  type: 'task' | 'exam';
  name: string;
  exam: string;
  task: string;
  score: number;
  date: number;
  used: number;
}
