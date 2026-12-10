export interface StudentParticipant {
  id: string;
  name: string;
  description: string;
  photoUrl: string;
}

export interface SupervisorInfo {
  id: string;
  name: string;
  specialization: string;
  photoUrl: string;
}

export const PROJECT_TYPES = [
  { value: 'general', label: 'مشروع عام' },
  { value: 'physics', label: 'مشروع فيزياء' },
  { value: 'chemistry', label: 'مشروع كيمياء' },
  { value: 'biology', label: 'مشروع أحياء' },
  { value: 'mathematics', label: 'مشروع رياضيات' },
  { value: 'computer', label: 'مشروع حاسوب وبرمجة' },
  { value: 'engineering', label: 'مشروع هندسة وروبوتات' },
  { value: 'environment', label: 'مشروع بيئة وطاقة' },
] as const;

export interface ProjectPost {
  id: string;
  title: string;
  projectType: string;
  school: string;
  summary: string;
  publicationDate: string;
  city: string;
  studentsCount: number;
  students: StudentParticipant[];
  supervisorsCount: number;
  supervisors: SupervisorInfo[];
  details: string;
  projectImages: string[];
  likes: number;
  dislikes: number;
  views: number;
  postUrl: string;
  createdAt: string;
}

export interface ArchiveStatus {
  ready: boolean;
  remoteConnected: boolean;
  lastSyncedAt?: string;
  rows?: number;
}

export type UserReaction = 'like' | 'dislike' | null;
