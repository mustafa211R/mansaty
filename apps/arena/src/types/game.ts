export type QuestionCategory =
  | 'العلوم'
  | 'المعلومات العامة'
  | 'التاريخ'
  | 'الجغرافيا'
  | 'الرياضيات'
  | 'الفنون';

export type QuestionDifficulty = 'easy' | 'medium' | 'hard' | 'expert';

export type AgeGroup = 'child' | 'teen' | 'adult';

export type UserRole = 'student' | 'teacher';

export type TeacherSpecialization =
  | 'العلوم'
  | 'الرياضيات'
  | 'التاريخ'
  | 'الجغرافيا'
  | 'الفنون'
  | 'المعلومات العامة'
  | 'الفيزياء والكيمياء'
  | 'الأحياء'
  | 'اللغة العربية'
  | 'الحاسوب';

export const TEACHER_SPECIALIZATIONS: readonly TeacherSpecialization[] = [
  'العلوم',
  'الرياضيات',
  'التاريخ',
  'الجغرافيا',
  'الفنون',
  'المعلومات العامة',
  'الفيزياء والكيمياء',
  'الأحياء',
  'اللغة العربية',
  'الحاسوب',
] as const;

export interface QuizQuestion {
  id: number;
  category: QuestionCategory;
  difficulty: QuestionDifficulty;
  ageGroups: AgeGroup[];
  roles: UserRole[];
  specializations: TeacherSpecialization[];
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
}

export type ThinkingStyle =
  | 'مستكشف معرفي'
  | 'تحليلي منطقي'
  | 'هندسي بصري'
  | 'فلسفي عميق'
  | 'عقلية الخدع السحرية'
  | 'تخيلي إبداعي'
  | 'استراتيجي متكامل';

export interface PlayerProfile {
  uniqueId: string;
  name: string;
  age: number;
  role: UserRole;
  specialization: TeacherSpecialization | '';
  country: string;
  region: string;
  points: number;
  bestScore: number;
  totalScore: number;
  progress: number;
  gamesPlayed: number;
  gamesWon: number;
  correctAnswers: number;
  questionsAnswered: number;
  answeredQuestionIds: number[];
  estimatedIQ: number;
  thinkingStyle: string;
  mindGamesPlayed: number;
  mindGamesWon: number;
  articlesRead: number;
  secretsDiscovered: number;
  createdAt: string;
  updatedAt: string;
}

export interface LeaderboardEntry {
  uniqueId: string;
  name: string;
  age: number;
  role: UserRole;
  specialization: TeacherSpecialization | '';
  country: string;
  region: string;
  points: number;
  bestScore: number;
  totalScore: number;
  progress: number;
  gamesPlayed: number;
  gamesWon: number;
  correctAnswers: number;
  questionsAnswered: number;
  estimatedIQ: number;
  thinkingStyle: string;
  mindGamesPlayed: number;
  mindGamesWon: number;
  articlesRead: number;
  secretsDiscovered: number;
  createdAt: string;
  updatedAt: string;
}

export type AppSection = 'dashboard' | 'quiz' | 'leaderboard' | 'math-mind' | 'profile';

export const DIFFICULTY_META: Record<
  QuestionDifficulty,
  { label: string; timeLimitSec: number }
> = {
  easy: { label: 'سهل', timeLimitSec: 25 },
  medium: { label: 'متوسط', timeLimitSec: 35 },
  hard: { label: 'صعب', timeLimitSec: 45 },
  expert: { label: 'خبير', timeLimitSec: 60 },
};

export const QUESTION_POINTS_LADDER: readonly number[] = [
  2, 4, 6, 8, 10, 10, 10, 10, 10, 10,
];

export const LIFELINE_COSTS = {
  removeOne: 4,
  removeTwo: 8,
} as const;

export function getAgeGroup(age: number): AgeGroup {
  if (age < 12) return 'child';
  if (age < 18) return 'teen';
  return 'adult';
}

export function getAgeGroupLabel(age: number): string {
  if (age < 12) return 'الناشئة الصغار (6–11 سنة)';
  if (age < 18) return 'اليافعون (12–17 سنة)';
  return 'الشباب والبالغون (18+ سنة)';
}

export function getRoleDisplayLabel(
  role: UserRole,
  specialization?: TeacherSpecialization | ''
): string {
  if (role === 'teacher') {
    return specialization ? `أستاذ · ${specialization}` : 'أستاذ';
  }
  return 'طالب';
}
