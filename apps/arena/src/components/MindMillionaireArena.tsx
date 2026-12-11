import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Lightbulb,
  Lock,
  Play,
  RotateCcw,
  Scissors,
  Search,
  Shuffle,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import {
  MIND_LENS_META,
  TOTAL_MIND_GAMES,
  getMindGameByIndex,
  getMindGamesPage,
  type MindGameItem,
  type MindLens,
} from '../data/mindGamesEngine';
import {
  LIFELINE_COSTS,
  QUESTION_POINTS_LADDER,
  type AppSection,
  type PlayerProfile,
} from '../types/game';
import {
  enrichCognitiveProfile,
  incrementLensAffinity,
} from '../utils/cognitiveMetrics';
import {
  playCorrectSound,
  playLifelineSound,
  playVictorySound,
  playWrongSound,
} from '../utils/soundFx';
import { MindVisualCanvas } from './MindVisualCanvas';

interface MindMillionaireArenaProps {
  player: PlayerProfile;
  onPlayerUpdate: (updated: PlayerProfile) => Promise<void>;
  onNavigate: (section: AppSection) => void;
}

type ArenaMode = 'millionaire' | 'explorer';
type StagePhase = 'ready' | 'playing' | 'won' | 'lost';
type AnswerState = 'idle' | 'locked' | 'correct' | 'wrong';

const OPTION_LETTERS = ['أ', 'ب', 'ج', 'د'] as const;
const STAGE_TIME_LIMITS = [35, 35, 40, 40, 45, 45, 50, 50, 60, 60] as const;

function buildMillionaireMindDeck(): MindGameItem[] {
  const perDomain = TOTAL_MIND_GAMES / 6; // 1800
  const picks: MindGameItem[] = [];
  const usedIds = new Set<number>();

  // 10 progressive questions across all 6 cognitive lenses
  const domainSchedule = [0, 1, 2, 3, 4, 5, 1, 3, 2, 0];
  for (const domain of domainSchedule) {
    let safety = 0;
    while (safety < 40) {
      const k = Math.floor(Math.random() * perDomain);
      const item = getMindGameByIndex(k * 6 + domain);
      if (!usedIds.has(item.id)) {
        usedIds.add(item.id);
        picks.push(item);
        break;
      }
      safety++;
    }
  }
  return picks;
}

export const MindMillionaireArena: React.FC<MindMillionaireArenaProps> = ({
  player,
  onPlayerUpdate,
  onNavigate,
}) => {
  const [mode, setMode] = useState<ArenaMode>('millionaire');
  const [phase, setPhase] = useState<StagePhase>('ready');
  const [deck, setDeck] = useState<MindGameItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(35);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answerState, setAnswerState] = useState<AnswerState>('idle');
  const [eliminatedOptions, setEliminatedOptions] = useState<number[]>([]);
  const [usedLifelineThisQ, setUsedLifelineThisQ] = useState(false);
  const [roundScore, setRoundScore] = useState(0);
  const [roundCorrect, setRoundCorrect] = useState(0);
  const [mobileLadderOpen, setMobileLadderOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [revealedSecret, setRevealedSecret] = useState(false);

  // Explorer mode state
  const [lensFilter, setLensFilter] = useState<MindLens | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [explorerPage, setExplorerPage] = useState(0);
  const [explorerPuzzle, setExplorerPuzzle] = useState<MindGameItem>(() =>
    getMindGameByIndex(0)
  );
  const [explorerPicked, setExplorerPicked] = useState<number | null>(null);

  const playerRef = useRef(player);
  playerRef.current = player;
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const currentQuestion = deck[currentIndex] || null;
  const isLifelineLocked = currentIndex >= 8;

  // Countdown Timer during active question
  useEffect(() => {
    if (mode !== 'millionaire' || phase !== 'playing' || answerState !== 'idle') {
      return;
    }

    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          if (soundEnabled) playWrongSound();
          setPhase('lost');
          const latest = playerRef.current;
          const next = enrichCognitiveProfile({
            ...latest,
            mindGamesPlayed: latest.mindGamesPlayed + 1,
            bestScore: Math.max(latest.bestScore, roundScore),
            updatedAt: new Date().toISOString(),
          });
          void onPlayerUpdate(next);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [mode, phase, answerState, soundEnabled, roundScore, onPlayerUpdate]);

  const startRound = () => {
    clearTimers();
    const newDeck = buildMillionaireMindDeck();
    setDeck(newDeck);
    setCurrentIndex(0);
    setTimeLeft(STAGE_TIME_LIMITS[0]);
    setSelectedOption(null);
    setAnswerState('idle');
    setEliminatedOptions([]);
    setUsedLifelineThisQ(false);
    setRoundScore(0);
    setRoundCorrect(0);
    setRevealedSecret(false);
    setMobileLadderOpen(false);
    setPhase('playing');
  };

  const handleChooseOption = (optionIdx: number) => {
    if (
      phase !== 'playing' ||
      !currentQuestion ||
      answerState !== 'idle' ||
      eliminatedOptions.includes(optionIdx)
    ) {
      return;
    }

    setSelectedOption(optionIdx);
    setAnswerState('locked');

    const lockTimer = window.setTimeout(() => {
      const isCorrect = optionIdx === currentQuestion.correctIndex;
      if (isCorrect) {
        setAnswerState('correct');
        setRevealedSecret(true);
        if (soundEnabled) playCorrectSound();

        const earned = QUESTION_POINTS_LADDER[currentIndex] || 10;
        const nextRoundScore = roundScore + earned;
        const nextCorrect = roundCorrect + 1;
        setRoundScore(nextRoundScore);
        setRoundCorrect(nextCorrect);

        const affinity = incrementLensAffinity(currentQuestion.lens, 1);
        const latest = playerRef.current;
        const isFinalStep = currentIndex >= 9;

        const updated = enrichCognitiveProfile(
          {
            ...latest,
            points: latest.points + earned,
            totalScore: latest.totalScore + earned,
            bestScore: Math.max(latest.bestScore, nextRoundScore),
            correctAnswers: latest.correctAnswers + 1,
            questionsAnswered: latest.questionsAnswered + 1,
            mindGamesPlayed: latest.mindGamesPlayed + (isFinalStep ? 1 : 0),
            mindGamesWon: latest.mindGamesWon + 1,
            secretsDiscovered: latest.secretsDiscovered + 1,
            updatedAt: new Date().toISOString(),
          },
          affinity
        );
        void onPlayerUpdate(updated);
      } else {
        setAnswerState('wrong');
        setRevealedSecret(true);
        if (soundEnabled) playWrongSound();

        const latest = playerRef.current;
        const updated = enrichCognitiveProfile({
          ...latest,
          questionsAnswered: latest.questionsAnswered + 1,
          mindGamesPlayed: latest.mindGamesPlayed + 1,
          bestScore: Math.max(latest.bestScore, roundScore),
          updatedAt: new Date().toISOString(),
        });
        void onPlayerUpdate(updated);
      }
    }, 620);

    timersRef.current.push(lockTimer);
  };

  const handleAdvanceNext = () => {
    if (answerState === 'wrong') {
      setPhase('lost');
      return;
    }
    if (currentIndex >= 9) {
      if (soundEnabled) playVictorySound();
      setPhase('won');
      return;
    }
    const nextIdx = currentIndex + 1;
    setCurrentIndex(nextIdx);
    setTimeLeft(STAGE_TIME_LIMITS[nextIdx] || 50);
    setSelectedOption(null);
    setAnswerState('idle');
    setEliminatedOptions([]);
    setUsedLifelineThisQ(false);
    setRevealedSecret(false);
  };

  const handleLifeline = async (removeCount: 1 | 2) => {
    if (
      phase !== 'playing' ||
      !currentQuestion ||
      answerState !== 'idle' ||
      isLifelineLocked ||
      usedLifelineThisQ
    ) {
      return;
    }
    const cost = removeCount === 1 ? LIFELINE_COSTS.removeOne : LIFELINE_COSTS.removeTwo;
    if (player.points < cost) return;

    const wrongIndices = [0, 1, 2, 3].filter(
      (idx) => idx !== currentQuestion.correctIndex && !eliminatedOptions.includes(idx)
    );
    const chosen = [...wrongIndices].sort(() => Math.random() - 0.5).slice(0, removeCount);
    setEliminatedOptions((prev) => [...prev, ...chosen]);
    setUsedLifelineThisQ(true);
    if (soundEnabled) playLifelineSound();

    const updated = enrichCognitiveProfile({
      ...playerRef.current,
      points: Math.max(0, playerRef.current.points - cost),
      updatedAt: new Date().toISOString(),
    });
    await onPlayerUpdate(updated);
  };

  // Explorer mode handlers
  const explorerResults = useMemo(
    () => getMindGamesPage(explorerPage, 6, lensFilter, searchQuery),
    [explorerPage, lensFilter, searchQuery]
  );
  const totalExplorerPages = Math.max(1, Math.ceil(explorerResults.totalMatching / 6));

  const handleExplorerAnswer = (idx: number) => {
    if (explorerPicked !== null) return;
    setExplorerPicked(idx);
    const isRight = idx === explorerPuzzle.correctIndex;
    const latest = playerRef.current;
    if (isRight) {
      if (soundEnabled) playCorrectSound();
      const affinity = incrementLensAffinity(explorerPuzzle.lens, 1);
      const updated = enrichCognitiveProfile(
        {
          ...latest,
          points: latest.points + 2,
          totalScore: latest.totalScore + 2,
          mindGamesPlayed: latest.mindGamesPlayed + 1,
          mindGamesWon: latest.mindGamesWon + 1,
          secretsDiscovered: latest.secretsDiscovered + 1,
          updatedAt: new Date().toISOString(),
        },
        affinity
      );
      void onPlayerUpdate(updated);
    } else {
      if (soundEnabled) playWrongSound();
      const updated = enrichCognitiveProfile({
        ...latest,
        mindGamesPlayed: latest.mindGamesPlayed + 1,
        updatedAt: new Date().toISOString(),
      });
      void onPlayerUpdate(updated);
    }
  };

  const totalSec = STAGE_TIME_LIMITS[currentIndex] || 40;
  const timePct = Math.max(0, Math.min(100, (timeLeft / totalSec) * 100));
  const isCritical = timeLeft <= 8;

  return (
    <div className="space-y-4">
      {/* Mode Switch Bar (Millionaire Challenge vs Free 10,800 Library) */}
      <div className="bg-white rounded-3xl border border-[#0b1f3a]/10 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setMode('millionaire')}
            className={`min-h-[44px] px-4 py-2 rounded-2xl text-xs sm:text-sm font-extrabold transition-colors whitespace-nowrap ${
              mode === 'millionaire'
                ? 'bg-[#0b1f3a] text-[#c9a227]'
                : 'bg-[#f6f3ec] text-[#0b1f3a] hover:bg-[#ece6d8]'
            }`}
          >
            جولة المليون الذهنية (10 مراحل)
          </button>
          <button
            type="button"
            onClick={() => setMode('explorer')}
            className={`min-h-[44px] px-4 py-2 rounded-2xl text-xs sm:text-sm font-extrabold transition-colors whitespace-nowrap ${
              mode === 'explorer'
                ? 'bg-[#0b1f3a] text-[#c9a227]'
                : 'bg-[#f6f3ec] text-[#0b1f3a] hover:bg-[#ece6d8]'
            }`}
          >
            التحدي الحر (10,800 لعبة)
          </button>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 px-2 text-xs text-[#636369]">
          <span>
            مؤشر الذكاء:{' '}
            <strong className="font-mono-num text-[#0b1f3a]">{player.estimatedIQ}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            نمطك: <strong className="text-[#a88212]">{player.thinkingStyle}</strong>
          </span>
        </div>
      </div>

      {/* MODE 1: MILLIONAIRE-STYLE MIND GAMES */}
      {mode === 'millionaire' && phase === 'ready' && (
        <section className="rounded-3xl bg-gradient-to-b from-[#071528] via-[#0b1f3a] to-[#081729] text-white p-5 sm:p-8 border-2 border-[#c9a227]/45 shadow-lg space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-[#c9a227]">
                تحدي ألعاب العقل · بأسلوب من سيربح المليون
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
                رحلة المليون للعقل والمنطق والهندسة
              </h2>
            </div>
            <div className="bg-white/10 rounded-2xl px-4 py-3 text-xs sm:text-sm border border-white/10 shrink-0">
              رصيد المساعدة:{' '}
              <strong className="text-[#c9a227] font-mono-num">{player.points} نقطة</strong>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-white/80 leading-relaxed max-w-3xl">
            10 تحديات متدرجة من المكعبات الملونة ثلاثية الأبعاد، قراءة الأفكار، المفارقات الفلسفية، المنطق الجانبي، والأوهام البصرية. كل إجابة صحيحة ترفع مؤشر ذكائك (IQ)، تكشف نمط تفكيرك وتحدّث ترتيبك في لوحة المتصدرين وجدول البيانات تلقائياً!
          </p>

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#c9a227]" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
              <span>{soundEnabled ? 'المؤثرات الصوتية مفعّلة' : 'صامت'}</span>
            </button>

            <button
              type="button"
              onClick={startRound}
              className="min-h-[52px] px-9 py-3 rounded-2xl bg-[#c9a227] hover:bg-[#b8911f] text-[#071528] font-extrabold text-base shadow-lg inline-flex items-center justify-center gap-2"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>ابدأ تحدي العقل الآن</span>
            </button>
          </div>
        </section>
      )}

      {mode === 'millionaire' && (phase === 'won' || phase === 'lost') && (
        <section className="bg-white rounded-3xl border border-[#0b1f3a]/15 p-6 sm:p-8 shadow-sm text-center space-y-5">
          <div
            className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center ${
              phase === 'won' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
            }`}
          >
            {phase === 'won' ? <Trophy className="w-9 h-9" /> : <XCircle className="w-9 h-9" />}
          </div>
          <div>
            <div className="text-xs font-bold text-[#a88212]">نتيجة جولة ألعاب العقل</div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#0b1f3a] mt-1">
              {phase === 'won'
                ? 'أحسنت! أتممت مراحل العقل العشرة بنجاح'
                : 'انتهت الجولة — واصل تدريب عقلك!'}
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="p-3.5 rounded-2xl bg-[#f6f3ec]">
              <div className="text-[11px] text-[#636369]">التحديات الصحيحة</div>
              <div className="text-xl font-extrabold text-[#0b1f3a] font-mono-num">
                {roundCorrect} / 10
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#f6f3ec]">
              <div className="text-[11px] text-[#636369]">نقاط الجولة</div>
              <div className="text-xl font-extrabold text-[#a88212] font-mono-num">
                +{roundScore}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#f6f3ec]">
              <div className="text-[11px] text-[#636369]">مؤشر الذكاء (IQ)</div>
              <div className="text-xl font-extrabold text-[#0b1f3a] font-mono-num">
                {player.estimatedIQ}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#f6f3ec]">
              <div className="text-[11px] text-[#636369]">نمط التفكير</div>
              <div className="text-xs font-extrabold text-[#0b1f3a] mt-1">
                {player.thinkingStyle}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row justify-center gap-3">
            <button
              type="button"
              onClick={startRound}
              className="min-h-[48px] px-7 py-2.5 rounded-2xl bg-[#c9a227] hover:bg-[#b8911f] text-[#0b1f3a] font-extrabold text-sm inline-flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>جولة جديدة</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('leaderboard')}
              className="min-h-[48px] px-6 py-2.5 rounded-2xl bg-[#0b1f3a] text-white font-bold text-sm inline-flex items-center justify-center gap-2"
            >
              <Award className="w-4 h-4 text-[#c9a227]" />
              <span>رسم المتصدرين وملفك</span>
            </button>
          </div>
        </section>
      )}

      {mode === 'millionaire' && phase === 'playing' && currentQuestion && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Main Stage */}
          <section className="lg:col-span-8 rounded-3xl bg-gradient-to-b from-[#071528] via-[#0b1f3a] to-[#081729] text-white p-4 sm:p-6 border-2 border-[#c9a227]/40 shadow-xl space-y-4">
            {/* Top HUD */}
            <div className="rounded-2xl bg-white/10 border border-white/10 p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-white/85">
                  <span className="font-extrabold text-[#c9a227]">
                    المرحلة {currentIndex + 1} / 10
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{currentQuestion.lensLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num text-[#c9a227] font-bold">
                    +{QUESTION_POINTS_LADDER[currentIndex] || 10} نقاط
                  </span>
                </div>
                <div className="w-full max-w-xs h-1.5 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ${
                      isCritical ? 'bg-red-500' : 'bg-[#c9a227]'
                    }`}
                    style={{ width: `${timePct}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`font-mono-num font-extrabold text-base px-3 py-1.5 rounded-xl border ${
                    isCritical
                      ? 'bg-red-500/20 border-red-400 text-red-300'
                      : 'bg-white/10 border-[#c9a227]/40 text-white'
                  }`}
                >
                  {timeLeft}ث
                </span>
              </div>
            </div>

            {/* Mobile Collapsible Ladder */}
            <div className="lg:hidden rounded-2xl bg-white/5 border border-[#c9a227]/30 overflow-hidden">
              <button
                type="button"
                onClick={() => setMobileLadderOpen((v) => !v)}
                className="w-full min-h-[44px] px-4 py-2 flex items-center justify-between text-xs font-bold text-white"
              >
                <span>
                  سُلّم ألعاب العقل ({currentIndex + 1}/10) ·{' '}
                  <span className="text-[#c9a227] font-mono-num">{roundScore} نقطة</span>
                </span>
                {mobileLadderOpen ? (
                  <ChevronUp className="w-4 h-4 text-[#c9a227]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#c9a227]" />
                )}
              </button>
              {mobileLadderOpen && (
                <div className="px-3 pb-3 grid grid-cols-2 gap-1.5">
                  {[...Array(10)].map((_, qIdx) => (
                    <div
                      key={qIdx}
                      className={`px-3 py-1.5 rounded-xl text-[11px] flex justify-between ${
                        qIdx === currentIndex
                          ? 'bg-[#c9a227] text-[#071528] font-extrabold'
                          : qIdx < currentIndex
                            ? 'bg-emerald-500/20 text-emerald-200'
                            : 'bg-white/5 text-white/65'
                      }`}
                    >
                      <span className="font-mono-num">م {qIdx + 1}</span>
                      <span className="font-mono-num">+{QUESTION_POINTS_LADDER[qIdx]}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Visual SVG Cube/Geometry/Illusion Stage + Question Card */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-5">
                <MindVisualCanvas spec={currentQuestion.visualSpec} title={currentQuestion.title} />
              </div>
              <div className="md:col-span-7 rounded-2xl bg-[#071528] border-2 border-[#c9a227] p-4 sm:p-5 space-y-2">
                <div className="text-[11px] font-bold text-[#c9a227]">
                  {currentQuestion.title}
                </div>
                <p className="text-sm sm:text-base font-extrabold text-white leading-relaxed">
                  {currentQuestion.prompt}
                </p>
              </div>
            </div>

            {/* 4 Millionaire Options */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {currentQuestion.options.map((opt, idx) => {
                const isEliminated = eliminatedOptions.includes(idx);
                const isSelected = selectedOption === idx;
                const isRight = idx === currentQuestion.correctIndex;

                let cardStyle =
                  'bg-[#102849] border-[#c9a227]/45 text-white hover:border-[#c9a227] hover:bg-[#173661]';
                let letterStyle = 'bg-[#071528] text-[#c9a227] border border-[#c9a227]/50';

                if (isEliminated) {
                  cardStyle = 'bg-white/5 border-white/10 text-white/25 cursor-not-allowed';
                  letterStyle = 'bg-white/5 text-white/25 border border-white/10';
                } else if (answerState === 'locked' && isSelected) {
                  cardStyle = 'bg-[#c9a227] border-white text-[#071528]';
                  letterStyle = 'bg-[#071528] text-[#c9a227]';
                } else if (answerState === 'correct' || answerState === 'wrong') {
                  if (isRight) {
                    cardStyle = 'bg-emerald-600 border-emerald-300 text-white';
                    letterStyle = 'bg-white text-emerald-700';
                  } else if (isSelected && answerState === 'wrong') {
                    cardStyle = 'bg-red-600 border-red-300 text-white';
                    letterStyle = 'bg-white text-red-700';
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isEliminated || answerState !== 'idle'}
                    onClick={() => handleChooseOption(idx)}
                    className={`min-h-[58px] px-4 py-3 rounded-2xl border-2 text-right transition-all flex items-center gap-3 ${cardStyle}`}
                  >
                    <span
                      className={`w-8 h-8 rounded-xl font-extrabold text-xs flex items-center justify-center shrink-0 ${letterStyle}`}
                    >
                      {OPTION_LETTERS[idx]}
                    </span>
                    <span className={`font-bold text-xs sm:text-sm leading-snug ${isEliminated ? 'line-through' : ''}`}>
                      {opt}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Revealed Brain Games Secret + Next Step Button */}
            {revealedSecret && (
              <div className="rounded-2xl bg-white/10 border border-[#c9a227] p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#c9a227]">
                  <Lightbulb className="w-4 h-4" />
                  <span>السر الخفي وحقيقة الخدعة</span>
                </div>
                <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
                  {currentQuestion.magicReveal}
                </p>
                <div className="text-xs text-[#c9a227] leading-relaxed">
                  <strong>جرّبها مع صديقك: </strong>
                  <span className="text-white/85">{currentQuestion.empowermentTip}</span>
                </div>
                <div className="pt-1 flex justify-end">
                  <button
                    type="button"
                    onClick={handleAdvanceNext}
                    className="min-h-[46px] px-7 py-2 rounded-2xl bg-[#c9a227] hover:bg-[#b8911f] text-[#071528] font-extrabold text-sm"
                  >
                    {answerState === 'wrong'
                      ? 'عرض ملخص الجولة'
                      : currentIndex >= 9
                        ? 'تتويج الفائز'
                        : 'الانتقال إلى المرحلة التالية'}
                  </button>
                </div>
              </div>
            )}

            {/* Lifelines Deck */}
            <div className="rounded-2xl bg-white/10 border border-white/15 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white inline-flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#c9a227]" />
                  <span>وسائل المساعدة</span>
                </span>
                <span className="font-mono-num font-bold text-[#c9a227]">
                  الرصيد: {player.points} نقطة
                </span>
              </div>
              {isLifelineLocked ? (
                <div className="text-xs text-white/75 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#c9a227]" />
                  <span>وسائل المساعدة مقفلة في المرحلتين 9 و10.</span>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={
                      usedLifelineThisQ ||
                      answerState !== 'idle' ||
                      player.points < LIFELINE_COSTS.removeOne
                    }
                    onClick={() => void handleLifeline(1)}
                    className="min-h-[44px] px-4 rounded-xl border border-[#c9a227]/45 bg-[#071528] disabled:opacity-40 flex items-center justify-between text-xs font-bold"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Scissors className="w-4 h-4 text-[#c9a227]" />
                      حذف إجابة
                    </span>
                    <span className="font-mono-num text-[#c9a227]">4 نقاط</span>
                  </button>
                  <button
                    type="button"
                    disabled={
                      usedLifelineThisQ ||
                      answerState !== 'idle' ||
                      player.points < LIFELINE_COSTS.removeTwo
                    }
                    onClick={() => void handleLifeline(2)}
                    className="min-h-[44px] px-4 rounded-xl border border-[#c9a227]/45 bg-[#071528] disabled:opacity-40 flex items-center justify-between text-xs font-bold"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Scissors className="w-4 h-4 text-[#c9a227]" />
                      حذف إجابتين (50:50)
                    </span>
                    <span className="font-mono-num text-[#c9a227]">8 نقاط</span>
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Desktop 10-Rung Ladder */}
          <aside className="hidden lg:block lg:col-span-4 bg-[#0b1f3a] text-white rounded-3xl border-2 border-[#c9a227]/40 p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-extrabold text-white">سُلّم ألعاب العقل</h3>
              <span className="text-xs font-mono-num font-bold text-[#c9a227]">
                {roundScore} نقطة
              </span>
            </div>
            <ol className="space-y-1.5">
              {[...Array(10)].map((_, rev) => {
                const idx = 9 - rev;
                const active = idx === currentIndex;
                const done = idx < currentIndex;
                return (
                  <li
                    key={idx}
                    className={`px-3.5 py-2.5 rounded-xl flex items-center justify-between text-xs ${
                      active
                        ? 'bg-[#c9a227] text-[#071528] font-extrabold'
                        : done
                          ? 'bg-emerald-500/20 text-emerald-200'
                          : 'bg-white/5 text-white/70'
                    }`}
                  >
                    <span className="font-mono-num">المرحلة {idx + 1}</span>
                    <span className="font-mono-num font-bold">
                      +{QUESTION_POINTS_LADDER[idx]}
                    </span>
                  </li>
                );
              })}
            </ol>
          </aside>
        </div>
      )}

      {/* MODE 2: FREE EXPLORER ACROSS ALL 10,800 PUZZLES */}
      {mode === 'explorer' && (
        <div className="space-y-5">
          <section className="bg-white rounded-3xl border border-[#c9a227]/45 p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#0b1f3a]/10 pb-4">
              <div>
                <div className="text-xs font-bold text-[#a88212]">
                  {explorerPuzzle.lensLabel} · #{explorerPuzzle.id}
                </div>
                <h3 className="text-lg sm:text-xl font-extrabold text-[#0b1f3a] mt-0.5">
                  {explorerPuzzle.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  const g = getMindGameByIndex(Math.floor(Math.random() * TOTAL_MIND_GAMES));
                  setExplorerPuzzle(g);
                  setExplorerPicked(null);
                }}
                className="min-h-[44px] px-5 py-2 rounded-2xl bg-[#0b1f3a] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 self-start"
              >
                <Shuffle className="w-4 h-4 text-[#c9a227]" />
                <span>تحدٍّ عشوائي</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-5">
                <MindVisualCanvas spec={explorerPuzzle.visualSpec} title={explorerPuzzle.title} />
              </div>
              <div className="lg:col-span-7 space-y-4">
                <p className="text-sm sm:text-base font-bold text-[#0b1f3a] leading-relaxed">
                  {explorerPuzzle.prompt}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {explorerPuzzle.options.map((opt, idx) => {
                    const isPicked = explorerPicked === idx;
                    const isRight = idx === explorerPuzzle.correctIndex;
                    const answered = explorerPicked !== null;
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={answered}
                        onClick={() => handleExplorerAnswer(idx)}
                        className={`min-h-[54px] p-3.5 rounded-2xl border-2 text-right text-xs sm:text-sm font-bold flex items-center justify-between gap-2 transition-all ${
                          answered
                            ? isRight
                              ? 'bg-emerald-50 border-emerald-600 text-emerald-950'
                              : isPicked
                                ? 'bg-red-50 border-red-500 text-red-950'
                                : 'bg-[#f6f3ec]/40 border-[#0b1f3a]/10 opacity-65'
                            : 'bg-[#f6f3ec]/60 border-[#0b1f3a]/15 hover:border-[#c9a227] text-[#0b1f3a]'
                        }`}
                      >
                        <span>{opt}</span>
                        {answered && isRight && (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        )}
                        {answered && isPicked && !isRight && (
                          <XCircle className="w-5 h-5 text-red-600 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
                {explorerPicked !== null && (
                  <div className="rounded-2xl bg-[#0b1f3a] text-white p-4 text-xs sm:text-sm space-y-2">
                    <div className="font-bold text-[#c9a227]">السر الخفي:</div>
                    <p className="text-white/90 leading-relaxed">{explorerPuzzle.magicReveal}</p>
                  </div>
                )}
              </div>
            </div>
          </section>

          <section className="bg-white rounded-3xl border border-[#0b1f3a]/10 p-5 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setLensFilter('all');
                    setExplorerPage(0);
                  }}
                  className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold ${
                    lensFilter === 'all' ? 'bg-[#0b1f3a] text-[#c9a227]' : 'bg-[#f6f3ec] text-[#0b1f3a]'
                  }`}
                >
                  الكل (10,800)
                </button>
                {(Object.keys(MIND_LENS_META) as MindLens[]).map((lens) => (
                  <button
                    key={lens}
                    type="button"
                    onClick={() => {
                      setLensFilter(lens);
                      setExplorerPage(0);
                    }}
                    className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold ${
                      lensFilter === lens ? 'bg-[#0b1f3a] text-[#c9a227]' : 'bg-[#f6f3ec] text-[#0b1f3a]'
                    }`}
                  >
                    {MIND_LENS_META[lens].label}
                  </button>
                ))}
              </div>

              <div className="relative min-w-[210px]">
                <Search className="w-4 h-4 text-[#636369] absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setExplorerPage(0);
                  }}
                  placeholder="ابحث بكلمة أو #رقم..."
                  className="w-full min-h-[42px] pr-10 pl-3 rounded-2xl border border-[#0b1f3a]/15 bg-[#f6f3ec]/60 text-xs sm:text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {explorerResults.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setExplorerPuzzle(item);
                    setExplorerPicked(null);
                  }}
                  className={`p-4 rounded-2xl border text-right transition-all flex flex-col justify-between gap-2 ${
                    explorerPuzzle.id === item.id
                      ? 'bg-[#0b1f3a] text-white border-[#c9a227]'
                      : 'bg-[#f6f3ec]/50 text-[#0b1f3a] border-[#0b1f3a]/10 hover:border-[#c9a227]'
                  }`}
                >
                  <div className="text-[11px] font-bold text-[#c9a227]">
                    {item.lensLabel} · #{item.id}
                  </div>
                  <div className="text-sm font-extrabold line-clamp-2">{item.title}</div>
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between text-xs pt-2 border-t border-[#0b1f3a]/10">
              <span className="text-[#636369] font-mono-num">
                صفحة {explorerPage + 1} من {totalExplorerPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={explorerPage === 0}
                  onClick={() => setExplorerPage((p) => Math.max(0, p - 1))}
                  className="min-h-[38px] px-3 rounded-xl border border-[#0b1f3a]/15 font-bold disabled:opacity-40 inline-flex items-center gap-1"
                >
                  <ChevronRight className="w-4 h-4" />
                  <span>السابق</span>
                </button>
                <button
                  type="button"
                  disabled={explorerPage + 1 >= totalExplorerPages}
                  onClick={() => setExplorerPage((p) => Math.min(totalExplorerPages - 1, p + 1))}
                  className="min-h-[38px] px-3 rounded-xl border border-[#0b1f3a]/15 font-bold disabled:opacity-40 inline-flex items-center gap-1"
                >
                  <span>التالي</span>
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
