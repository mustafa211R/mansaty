import { getProjectTypeLabel } from '../i18n';
import { ProjectPost } from '../types';

const INTEREST_STORAGE_KEY = 'talib_gallery_interest_v1';

export interface InterestProfile {
  types: Record<string, number>;
  schools: Record<string, number>;
  cities: Record<string, number>;
  keywords: Record<string, number>;
}

const STOP_WORDS = new Set([
  'في',
  'من',
  'على',
  'الى',
  'عن',
  'مع',
  'هذا',
  'هذه',
  'التي',
  'الذي',
  'مشروع',
  'طالب',
  'طلبه',
  'الطلبه',
  'معرض',
]);

/**
 * Normalize Arabic characters for smart matching (hamza, alef maksura, taa marbuta, diacritics, digits)
 */
export function normalizeArabicText(input: string): string {
  return (input || '')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // remove tashkeel & tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function editDistanceAtMostOne(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i += 1;
      j += 1;
    } else {
      edits += 1;
      if (edits > 1) return false;
      if (a.length > b.length) i += 1;
      else if (b.length > a.length) j += 1;
      else {
        i += 1;
        j += 1;
      }
    }
  }
  if (i < a.length || j < b.length) edits += 1;
  return edits <= 1;
}

/**
 * Smart multi-field weighted Arabic search with fuzzy tolerance
 */
export function computeSmartSearchScore(post: ProjectPost, rawQuery: string): number {
  const qNorm = normalizeArabicText(rawQuery);
  if (!qNorm) return 1;
  const queryTerms = qNorm.split(' ').filter(Boolean);
  if (queryTerms.length === 0) return 1;

  const fields: Array<{ text: string; weight: number }> = [
    { text: normalizeArabicText(post.title), weight: 6 },
    { text: normalizeArabicText(post.id), weight: 5 },
    { text: normalizeArabicText(getProjectTypeLabel(post.projectType)), weight: 4.5 },
    { text: normalizeArabicText(post.school), weight: 4 },
    { text: normalizeArabicText(post.city), weight: 3.5 },
    {
      text: normalizeArabicText(
        [
          ...post.students.map((s) => `${s.name} ${s.description}`),
          ...post.supervisors.map((s) => `${s.name} ${s.specialization}`),
        ].join(' ')
      ),
      weight: 3.5,
    },
    { text: normalizeArabicText(post.summary), weight: 2.5 },
    { text: normalizeArabicText(post.details), weight: 1.5 },
  ];

  let totalScore = 0;
  let matchedTerms = 0;

  for (const term of queryTerms) {
    let bestTermScore = 0;
    for (const field of fields) {
      if (!field.text) continue;
      if (field.text.includes(term)) {
        bestTermScore = Math.max(bestTermScore, field.weight * 2);
      } else if (term.length >= 4) {
        const words = field.text.split(' ');
        for (const w of words) {
          if (w.length >= 4 && editDistanceAtMostOne(term, w)) {
            bestTermScore = Math.max(bestTermScore, field.weight * 1.1);
            break;
          }
        }
      }
    }
    if (bestTermScore > 0) {
      matchedTerms += 1;
      totalScore += bestTermScore;
    }
  }

  // Require all query terms to match (or at least majority if 3+ words)
  const requiredMatches = queryTerms.length <= 2 ? queryTerms.length : Math.ceil(queryTerms.length * 0.7);
  if (matchedTerms < requiredMatches) return 0;

  return totalScore + post.likes * 0.15;
}

export function extractContentKeywords(
  post: Pick<ProjectPost, 'title' | 'summary' | 'details' | 'projectType' | 'school'>
): string[] {
  const normalized = normalizeArabicText(`${post.title} ${post.summary} ${post.details} ${post.school}`);
  const tokens = normalized
    .split(' ')
    .filter((tok) => tok.length >= 3 && !STOP_WORDS.has(tok));
  return Array.from(new Set(tokens)).slice(0, 30);
}

export function loadInterestProfile(): InterestProfile {
  try {
    const raw = localStorage.getItem(INTEREST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        types: parsed.types || {},
        schools: parsed.schools || {},
        cities: parsed.cities || {},
        keywords: parsed.keywords || {},
      };
    }
  } catch {
    // ignore storage errors
  }
  return { types: {}, schools: {}, cities: {}, keywords: {} };
}

function saveInterestProfile(profile: InterestProfile) {
  try {
    localStorage.setItem(INTEREST_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore
  }
}

export function recordSmartInteraction(post: ProjectPost, weight: number): InterestProfile {
  const profile = loadInterestProfile();
  if (post.projectType) {
    profile.types[post.projectType] = Math.max(0, (profile.types[post.projectType] || 0) + weight);
  }
  if (post.school) {
    profile.schools[post.school] = Math.max(0, (profile.schools[post.school] || 0) + weight);
  }
  if (post.city) {
    profile.cities[post.city] = Math.max(0, (profile.cities[post.city] || 0) + weight * 0.5);
  }
  for (const kw of extractContentKeywords(post)) {
    profile.keywords[kw] = Math.max(0, (profile.keywords[kw] || 0) + weight * 0.4);
  }
  saveInterestProfile(profile);
  return profile;
}

export function computeSmartScore(post: ProjectPost, profile: InterestProfile): number {
  const engagementScore = post.likes * 3 - post.dislikes * 1.5 + Number(post.views || 0) * 0.25;

  const detailWords = (post.details || '').trim().split(/\s+/).filter(Boolean).length;
  const contentDepth =
    Math.min(12, detailWords * 0.15) +
    (post.projectImages?.length || 0) * 2.5 +
    (post.students?.length || 0) * 0.8 +
    (post.supervisors?.length || 0) * 0.8;

  let affinity = 0;
  if (post.projectType && profile.types[post.projectType]) {
    affinity += Math.min(18, profile.types[post.projectType] * 2.2);
  }
  if (post.school && profile.schools[post.school]) {
    affinity += Math.min(10, profile.schools[post.school] * 1.5);
  }
  if (post.city && profile.cities[post.city]) {
    affinity += Math.min(6, profile.cities[post.city]);
  }
  for (const kw of extractContentKeywords(post)) {
    if (profile.keywords[kw]) {
      affinity += Math.min(2, profile.keywords[kw] * 0.6);
    }
  }

  const ageDays = Math.max(
    0,
    (Date.now() - new Date(post.publicationDate || post.createdAt || Date.now()).getTime()) /
      86400000
  );
  const recency = Math.max(0, 10 - ageDays * 0.35);

  return Math.round((engagementScore + contentDepth + affinity + recency) * 10) / 10;
}

export function getRelatedPosts(target: ProjectPost, allPosts: ProjectPost[], limit = 3): ProjectPost[] {
  const targetKeywords = new Set(extractContentKeywords(target));
  return allPosts
    .filter((p) => p.id !== target.id)
    .map((candidate) => {
      const candidateKeywords = extractContentKeywords(candidate);
      let overlap = 0;
      for (const kw of candidateKeywords) {
        if (targetKeywords.has(kw)) overlap += 1;
      }
      const sameType = candidate.projectType === target.projectType ? 6 : 0;
      const sameSchool = candidate.school && candidate.school === target.school ? 3 : 0;
      const sameCity = candidate.city === target.city ? 2 : 0;
      const likesWeight = candidate.likes * 0.6 - candidate.dislikes * 0.3;
      const score = overlap * 2.5 + sameType + sameSchool + sameCity + likesWeight;
      return { candidate, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.candidate);
}

export interface SmartAnalyticsSummary {
  rankedPosts: Array<{ post: ProjectPost; score: number }>;
  topTypes: Array<{ projectType: string; count: number; likes: number }>;
  topSchools: Array<{ school: string; count: number; likes: number }>;
  suggestedSearchTerms: string[];
}

export function computeSmartAnalytics(posts: ProjectPost[]): SmartAnalyticsSummary {
  const emptyProfile: InterestProfile = { types: {}, schools: {}, cities: {}, keywords: {} };

  const rankedPosts = posts
    .map((post) => ({ post, score: computeSmartScore(post, emptyProfile) }))
    .sort((a, b) => b.score - a.score);

  const typeMap = new Map<string, { count: number; likes: number }>();
  const schoolMap = new Map<string, { count: number; likes: number }>();
  const suggestionPool = new Set<string>();

  for (const post of posts) {
    const typeKey = post.projectType || 'general';
    const tEntry = typeMap.get(typeKey) || { count: 0, likes: 0 };
    tEntry.count += 1;
    tEntry.likes += post.likes;
    typeMap.set(typeKey, tEntry);

    if (post.city) suggestionPool.add(post.city);
    if (post.school) {
      suggestionPool.add(post.school);
      const sEntry = schoolMap.get(post.school) || { count: 0, likes: 0 };
      sEntry.count += 1;
      sEntry.likes += post.likes;
      schoolMap.set(post.school, sEntry);
    }
    suggestionPool.add(getProjectTypeLabel(typeKey));
  }

  return {
    rankedPosts,
    topTypes: Array.from(typeMap.entries())
      .map(([projectType, stats]) => ({ projectType, ...stats }))
      .sort((a, b) => b.likes - a.likes || b.count - a.count),
    topSchools: Array.from(schoolMap.entries())
      .map(([school, stats]) => ({ school, ...stats }))
      .sort((a, b) => b.likes - a.likes || b.count - a.count),
    suggestedSearchTerms: Array.from(suggestionPool).slice(0, 6),
  };
}
