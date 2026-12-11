import type { MindLens } from '../data/mindGamesEngine';
import type { PlayerProfile, ThinkingStyle } from '../types/game';

const LENS_STATS_KEY = 'talib_cognitive_lens_stats';

export type LensAffinityMap = Record<MindLens, number>;

const DEFAULT_AFFINITY: LensAffinityMap = {
  magic: 0,
  geometry: 0,
  philosophy: 0,
  logic: 0,
  imagination: 0,
  science: 0,
};

export function loadLensAffinity(): LensAffinityMap {
  try {
    const raw = localStorage.getItem(LENS_STATS_KEY);
    if (!raw) return { ...DEFAULT_AFFINITY };
    return { ...DEFAULT_AFFINITY, ...(JSON.parse(raw) as Partial<LensAffinityMap>) };
  } catch {
    return { ...DEFAULT_AFFINITY };
  }
}

export function incrementLensAffinity(lens: MindLens, delta = 1): LensAffinityMap {
  const current = loadLensAffinity();
  const next: LensAffinityMap = {
    ...current,
    [lens]: (current[lens] || 0) + delta,
  };
  try {
    localStorage.setItem(LENS_STATS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function deriveThinkingStyle(
  player: Pick<
    PlayerProfile,
    'correctAnswers' | 'mindGamesWon' | 'articlesRead' | 'secretsDiscovered'
  >,
  affinity: LensAffinityMap = loadLensAffinity()
): ThinkingStyle {
  const entries = (Object.entries(affinity) as [MindLens, number][]).sort(
    (a, b) => b[1] - a[1]
  );
  const topLens = entries[0];
  if (topLens && topLens[1] > 0) {
    const secondLens = entries[1];
    if (secondLens && secondLens[1] >= topLens[1] && entries.filter((e) => e[1] > 0).length >= 3) {
      return 'استراتيجي متكامل';
    }
    switch (topLens[0]) {
      case 'geometry':
        return 'هندسي بصري';
      case 'philosophy':
        return 'فلسفي عميق';
      case 'magic':
        return 'عقلية الخدع السحرية';
      case 'imagination':
        return 'تخيلي إبداعي';
      case 'logic':
      case 'science':
        return 'تحليلي منطقي';
    }
  }

  if (player.secretsDiscovered >= 3 && player.articlesRead >= 3) {
    return 'عقلية الخدع السحرية';
  }
  if (player.mindGamesWon >= 4) {
    return 'تحليلي منطقي';
  }
  if (player.correctAnswers >= 10) {
    return 'استراتيجي متكامل';
  }
  return 'مستكشف معرفي';
}

export function computeEstimatedIQ(
  player: Pick<
    PlayerProfile,
    | 'correctAnswers'
    | 'questionsAnswered'
    | 'gamesWon'
    | 'mindGamesWon'
    | 'mindGamesPlayed'
    | 'articlesRead'
    | 'secretsDiscovered'
  >
): number {
  const quizAccuracy =
    player.questionsAnswered > 0
      ? player.correctAnswers / player.questionsAnswered
      : 0;
  const quizBonus =
    Math.min(18, Math.round(quizAccuracy * 14)) +
    Math.min(10, player.gamesWon * 2) +
    Math.min(6, Math.floor(player.correctAnswers / 5));

  const mindBonus =
    Math.min(18, player.mindGamesWon * 2) +
    Math.min(6, Math.floor(player.mindGamesPlayed / 2));

  const discoveryBonus =
    Math.min(7, Math.floor(player.articlesRead / 2)) +
    Math.min(8, player.secretsDiscovered * 2);

  const raw = 96 + quizBonus + mindBonus + discoveryBonus;
  return Math.max(90, Math.min(162, raw));
}

export function enrichCognitiveProfile(
  player: PlayerProfile,
  affinity?: LensAffinityMap
): PlayerProfile {
  return {
    ...player,
    estimatedIQ: computeEstimatedIQ(player),
    thinkingStyle: deriveThinkingStyle(player, affinity),
  };
}
