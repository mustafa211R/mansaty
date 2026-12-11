import type {
  LeaderboardEntry,
  PlayerProfile,
  TeacherSpecialization,
  UserRole,
} from '../types/game';

const ACTIVE_PLAYER_KEY = 'talib_iq_active_player';
const PLAYERS_CACHE_KEY = 'talib_iq_players_cache';
const CUSTOM_SCRIPT_URL_KEY = 'talib_iq_google_script_url';

function lsGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function lsSet(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota errors
  }
}

function getTimezoneHint(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    return '';
  }
}

export function getConfiguredScriptUrl(): string {
  const custom = lsGet(CUSTOM_SCRIPT_URL_KEY) || '';
  const envUrl =
    (typeof import.meta !== 'undefined' &&
      import.meta.env &&
      import.meta.env.VITE_GOOGLE_SCRIPT_URL) ||
    '';
  return (custom || envUrl).trim();
}

export function setConfiguredScriptUrl(url: string): void {
  lsSet(CUSTOM_SCRIPT_URL_KEY, url.trim());
}

function normalizeClientPlayer(raw: Partial<PlayerProfile>): PlayerProfile {
  const role: UserRole = raw.role === 'teacher' ? 'teacher' : 'student';
  return {
    uniqueId: String(raw.uniqueId || '').toUpperCase(),
    name: String(raw.name || ''),
    age: Math.max(6, Math.min(100, Number(raw.age) || 12)),
    role,
    specialization: role === 'teacher' ? (raw.specialization || '') : '',
    country: raw.country || 'العراق',
    region: raw.region || 'بغداد',
    points: Math.max(0, Number(raw.points) || 0),
    bestScore: Math.max(0, Number(raw.bestScore) || 0),
    totalScore: Math.max(0, Number(raw.totalScore) || 0),
    progress: Math.min(100, Math.max(0, Number(raw.progress) || 0)),
    gamesPlayed: Math.max(0, Number(raw.gamesPlayed) || 0),
    gamesWon: Math.max(0, Number(raw.gamesWon) || 0),
    correctAnswers: Math.max(0, Number(raw.correctAnswers) || 0),
    questionsAnswered: Math.max(0, Number(raw.questionsAnswered) || 0),
    answeredQuestionIds: Array.isArray(raw.answeredQuestionIds)
      ? raw.answeredQuestionIds.map((n) => Number(n)).filter((n) => Number.isFinite(n))
      : [],
    estimatedIQ: Math.max(90, Math.min(165, Number(raw.estimatedIQ) || 96)),
    thinkingStyle:
      typeof raw.thinkingStyle === 'string' && raw.thinkingStyle.trim()
        ? raw.thinkingStyle.trim()
        : 'مستكشف معرفي',
    mindGamesPlayed: Math.max(0, Number(raw.mindGamesPlayed) || 0),
    mindGamesWon: Math.max(0, Number(raw.mindGamesWon) || 0),
    articlesRead: Math.max(0, Number(raw.articlesRead) || 0),
    secretsDiscovered: Math.max(0, Number(raw.secretsDiscovered) || 0),
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || new Date().toISOString(),
  };
}

export function loadActivePlayerFromLocal(): PlayerProfile | null {
  const raw = lsGet(ACTIVE_PLAYER_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    if (parsed && parsed.uniqueId && parsed.name) {
      return normalizeClientPlayer(parsed);
    }
    return null;
  } catch {
    return null;
  }
}

export function saveActivePlayerToLocal(player: PlayerProfile): void {
  const clean = normalizeClientPlayer(player);
  lsSet(ACTIVE_PLAYER_KEY, JSON.stringify(clean));
  const cache = loadLocalPlayersCache();
  const idx = cache.findIndex(
    (p) => p.uniqueId.toUpperCase() === clean.uniqueId.toUpperCase()
  );
  if (idx >= 0) {
    cache[idx] = clean;
  } else {
    cache.push(clean);
  }
  lsSet(PLAYERS_CACHE_KEY, JSON.stringify(cache));
}

export function clearActivePlayerFromLocal(): void {
  try {
    localStorage.removeItem(ACTIVE_PLAYER_KEY);
  } catch {
    // Ignore
  }
}

function loadLocalPlayersCache(): PlayerProfile[] {
  const raw = lsGet(PLAYERS_CACHE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.map((p) => normalizeClientPlayer(p as Partial<PlayerProfile>))
      : [];
  } catch {
    return [];
  }
}

async function fetchClientGeo(): Promise<{ country: string; region: string }> {
  const tz = getTimezoneHint();
  try {
    const qs = tz ? `?tz=${encodeURIComponent(tz)}` : '';
    const res = await fetch(`/api/client-geo${qs}`);
    if (res.ok) {
      const data = (await res.json()) as { country?: string; region?: string };
      if (data.country && data.region) {
        return { country: data.country, region: data.region };
      }
    }
  } catch {
    // Fallback below
  }
  return { country: 'العراق', region: 'بغداد' };
}

function generateLocalUniqueId(): string {
  const cache = loadLocalPlayersCache();
  const used = new Set(cache.map((p) => p.uniqueId.toUpperCase()));
  for (let i = 0; i < 30; i++) {
    const num = Math.floor(100000 + Math.random() * 900000);
    const id = `TLB-${num}`;
    if (!used.has(id)) return id;
  }
  return `TLB-${Date.now().toString().slice(-6)}`;
}

async function postDirectToGoogleScript(player: PlayerProfile): Promise<boolean> {
  const scriptUrl = getConfiguredScriptUrl();
  if (!scriptUrl || !scriptUrl.startsWith('https://script.google.com/')) {
    return false;
  }

  const body = JSON.stringify({
    action: 'upsertPlayer',
    ...player,
  });

  try {
    const res = await fetch(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      redirect: 'follow',
      body,
    });
    return res.ok;
  } catch {
    try {
      await fetch(scriptUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body,
        keepalive: true,
      });
      return true;
    } catch {
      return false;
    }
  }
}

export interface RegisterPlayerInput {
  name: string;
  age: number;
  role: UserRole;
  specialization: TeacherSpecialization | '';
}

export async function registerNewPlayer(
  input: RegisterPlayerInput
): Promise<PlayerProfile> {
  const trimmed = input.name.trim();
  const age = Math.floor(Number(input.age));
  if (trimmed.length < 2) {
    throw new Error('يرجى إدخال اسمك الكامل (حرفين على الأقل).');
  }
  if (!Number.isFinite(age) || age < 6 || age > 100) {
    throw new Error('الحد الأدنى لعمر المشارك هو 6 سنوات.');
  }
  if (input.role === 'teacher' && !input.specialization) {
    throw new Error('يرجى اختيار التخصص الدراسي للأستاذ.');
  }

  const tz = getTimezoneHint();
  const scriptUrl = getConfiguredScriptUrl();

  try {
    const res = await fetch('/api/players/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: trimmed,
        age,
        role: input.role,
        specialization: input.role === 'teacher' ? input.specialization : '',
        tz,
        scriptUrl: scriptUrl || undefined,
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as {
        player: Partial<PlayerProfile>;
        syncedToSheet?: boolean;
      };
      const clean = normalizeClientPlayer(data.player);
      saveActivePlayerToLocal(clean);
      if (!data.syncedToSheet && scriptUrl) {
        void postDirectToGoogleScript(clean);
      }
      return clean;
    } else {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      if (errData.error) throw new Error(errData.error);
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('الحد الأدنى')) {
      throw err;
    }
    // Fallback to localStorage + geo endpoint
  }

  const geo = await fetchClientGeo();
  const now = new Date().toISOString();
  const fallbackPlayer = normalizeClientPlayer({
    uniqueId: generateLocalUniqueId(),
    name: trimmed,
    age,
    role: input.role,
    specialization: input.role === 'teacher' ? input.specialization : '',
    country: geo.country,
    region: geo.region,
    points: 0,
    bestScore: 0,
    totalScore: 0,
    progress: 0,
    gamesPlayed: 0,
    gamesWon: 0,
    correctAnswers: 0,
    questionsAnswered: 0,
    answeredQuestionIds: [],
    estimatedIQ: 96,
    thinkingStyle: 'مستكشف معرفي',
    mindGamesPlayed: 0,
    mindGamesWon: 0,
    articlesRead: 0,
    secretsDiscovered: 0,
    createdAt: now,
    updatedAt: now,
  });
  saveActivePlayerToLocal(fallbackPlayer);
  void postDirectToGoogleScript(fallbackPlayer);
  return fallbackPlayer;
}

export async function loginWithUniqueId(rawId: string): Promise<PlayerProfile> {
  const id = rawId.trim().toUpperCase();
  if (!/^TLB-[A-Z0-9]{4,12}$/i.test(id)) {
    throw new Error('صيغة المعرّف غير صحيحة. مثال: TLB-482917');
  }

  const scriptUrl = getConfiguredScriptUrl();

  try {
    const qs = scriptUrl ? `?scriptUrl=${encodeURIComponent(scriptUrl)}` : '';
    const res = await fetch(`/api/players/${encodeURIComponent(id)}${qs}`);
    if (res.ok) {
      const data = (await res.json()) as { player: Partial<PlayerProfile> };
      const localExisting = loadLocalPlayersCache().find(
        (p) => p.uniqueId.toUpperCase() === id
      );
      const mergedIds = Array.from(
        new Set([
          ...(data.player.answeredQuestionIds || []),
          ...(localExisting?.answeredQuestionIds || []),
        ])
      );
      const refreshed = normalizeClientPlayer({
        ...data.player,
        answeredQuestionIds: mergedIds,
      });
      saveActivePlayerToLocal(refreshed);
      return refreshed;
    }
  } catch {
    // Fallback to local cache & direct Google Apps Script
  }

  if (scriptUrl && scriptUrl.startsWith('https://script.google.com/')) {
    try {
      const sep = scriptUrl.includes('?') ? '&' : '?';
      const r = await fetch(
        `${scriptUrl}${sep}action=getPlayer&id=${encodeURIComponent(id)}`,
        { redirect: 'follow' }
      );
      if (r.ok) {
        const j = (await r.json()) as { player?: Partial<PlayerProfile> | null };
        if (j && j.player) {
          const synced = normalizeClientPlayer(j.player);
          saveActivePlayerToLocal(synced);
          return synced;
        }
      }
    } catch {
      // Ignore
    }
  }

  const cached = loadLocalPlayersCache().find(
    (p) => p.uniqueId.toUpperCase() === id
  );
  if (cached) {
    saveActivePlayerToLocal(cached);
    return cached;
  }

  throw new Error('لم يتم العثور على مشارك مسجّل بهذا المعرّف الفريد.');
}

export async function syncPlayerProgress(
  player: PlayerProfile
): Promise<PlayerProfile> {
  const tz = getTimezoneHint();
  const updated = normalizeClientPlayer({
    ...player,
    updatedAt: new Date().toISOString(),
  });

  saveActivePlayerToLocal(updated);
  const scriptUrl = getConfiguredScriptUrl();

  try {
    const res = await fetch('/api/players/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...updated,
        tz,
        scriptUrl: scriptUrl || undefined,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        player: Partial<PlayerProfile>;
        syncedToSheet?: boolean;
      };
      const clean = normalizeClientPlayer(data.player);
      saveActivePlayerToLocal(clean);
      if (!data.syncedToSheet && scriptUrl) {
        void postDirectToGoogleScript(clean);
      }
      return clean;
    }
  } catch {
    // Fallback direct post
  }

  if (scriptUrl) {
    void postDirectToGoogleScript(updated);
  }
  return updated;
}

export async function fetchLeaderboard(): Promise<{
  entries: LeaderboardEntry[];
  source: string;
}> {
  const scriptUrl = getConfiguredScriptUrl();
  const merged = new Map<string, LeaderboardEntry>();

  for (const localPlayer of loadLocalPlayersCache()) {
    const { answeredQuestionIds: _ids, ...rest } = localPlayer;
    merged.set(rest.uniqueId.toUpperCase(), rest);
  }

  let source = 'local';

  try {
    const qs = scriptUrl ? `?scriptUrl=${encodeURIComponent(scriptUrl)}` : '';
    const res = await fetch(`/api/leaderboard${qs}`);
    if (res.ok) {
      const data = (await res.json()) as {
        leaderboard?: Partial<LeaderboardEntry>[];
        source?: string;
      };
      if (Array.isArray(data.leaderboard)) {
        for (const item of data.leaderboard) {
          const clean = normalizeClientPlayer(item);
          const { answeredQuestionIds: _ids, ...entry } = clean;
          merged.set(entry.uniqueId.toUpperCase(), entry);
        }
        source = data.source || 'local';
      }
    }
  } catch {
    // Ignore
  }

  if (scriptUrl && scriptUrl.startsWith('https://script.google.com/')) {
    try {
      const sep = scriptUrl.includes('?') ? '&' : '?';
      const res = await fetch(`${scriptUrl}${sep}action=leaderboard`, {
        redirect: 'follow',
      });
      if (res.ok) {
        const json = (await res.json()) as { players?: Partial<LeaderboardEntry>[] };
        if (Array.isArray(json.players)) {
          for (const item of json.players) {
            const clean = normalizeClientPlayer(item);
            const { answeredQuestionIds: _ids, ...entry } = clean;
            merged.set(entry.uniqueId.toUpperCase(), entry);
          }
          source = 'google_sheet';
        }
      }
    } catch {
      // Ignore CORS errors on direct fetch; server proxy handles it
    }
  }

  const entries = Array.from(merged.values()).sort((a, b) => {
    if (b.bestScore !== a.bestScore) return b.bestScore - a.bestScore;
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    return b.correctAnswers - a.correctAnswers;
  });

  return { entries, source };
}
