import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Lock,
  Play,
  RotateCcw,
  Scissors,
  ShieldAlert,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { buildQuizRoundQuestions, getTrackStats } from '../data/questions';
import {
  DIFFICULTY_META,
  LIFELINE_COSTS,
  QUESTION_POINTS_LADDER,
  getAgeGroupLabel,
  getRoleDisplayLabel,
  type AppSection,
  type PlayerProfile,
  type QuizQuestion,
} from '../types/game';
import {
  playCorrectSound,
  playLifelineSound,
  playVictorySound,
  playWrongSound,
} from '../utils/soundFx';
import { enrichCognitiveProfile } from '../utils/cognitiveMetrics';

interface QuizArenaProps {
  player: PlayerProfile;
  onPlayerUpdate: (updated: PlayerProfile) => Promise<void>;
  onActiveStateChange: (isActive: boolean) => void;
  onNavigate: (section: AppSection) => void;
  externalExitLossTrigger: number;
}

type QuizPhase = 'ready' | 'playing' | 'won' | 'lost';
type LossReason = 'wrong_answer' | 'timeout' | 'left_page';
type AnswerState = 'idle' | 'locked' | 'correct' | 'wrong';

const OPTION_LETTERS = ['أ', 'ب', 'ج', 'د'] as const;

export const QuizArena: React.FC<QuizArenaProps> = ({
  player,
  onPlayerUpdate,
  onActiveStateChange,
  onNavigate,
  externalExitLossTrigger,
}) => {
  const [phase, setPhase] = useState<QuizPhase>('ready');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(25);
  const [eliminatedOptions, setEliminatedOptions] = useState<number[]>([]);
  const [usedLifelineThisQuestion, setUsedLifelineThisQuestion] = useState(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answerState, setAnswerState] = useState<AnswerState>('idle');
  const [roundScore, setRoundScore] = useState(0);
  const [roundCorrectCount, setRoundCorrectCount] = useState(0);
  const [lossReason, setLossReason] = useState<LossReason | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [captureWarning, setCaptureWarning] = useState(false);
  const [mobileLadderOpen, setMobileLadderOpen] = useState(false);

  const playerRef = useRef(player);
  playerRef.current = player;
  const roundScoreRef = useRef(roundScore);
  roundScoreRef.current = roundScore;
  const roundCorrectRef = useRef(roundCorrectCount);
  roundCorrectRef.current = roundCorrectCount;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const roundSeenIdsRef = useRef<number[]>([]);
  const finalizedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const currentQuestion = questions[currentIndex] || null;
  const isLifelineLockedByStage = currentIndex >= 8;
  const trackStats = useMemo(() => getTrackStats(player), [player]);

  const finalizeRound = useCallback(
    async (
      outcome: 'won' | 'lost',
      reason: LossReason | null,
      earnedInRound: number,
      correctInRound: number
    ) => {
      if (finalizedRef.current) return;
      finalizedRef.current = true;
      clearAllTimers();

      setPhase(outcome);
      setLossReason(reason);
      onActiveStateChange(false);

      const latest = playerRef.current;
      const mergedAnswered = Array.from(
        new Set([...(latest.answeredQuestionIds || []), ...roundSeenIdsRef.current])
      );
      const roundProgress = Math.round((correctInRound / 10) * 100);
      const nextProfile: PlayerProfile = enrichCognitiveProfile({
        ...latest,
        bestScore: Math.max(latest.bestScore, earnedInRound),
        totalScore: latest.totalScore + earnedInRound,
        progress: Math.max(latest.progress, roundProgress),
        gamesPlayed: latest.gamesPlayed + 1,
        gamesWon: latest.gamesWon + (outcome === 'won' ? 1 : 0),
        correctAnswers: latest.correctAnswers + correctInRound,
        questionsAnswered:
          latest.questionsAnswered +
          Math.min(10, correctInRound + (outcome === 'lost' ? 1 : 0)),
        answeredQuestionIds: mergedAnswered,
        updatedAt: new Date().toISOString(),
      });

      await onPlayerUpdate(nextProfile);
    },
    [clearAllTimers, onActiveStateChange, onPlayerUpdate]
  );

  useEffect(() => {
    if (externalExitLossTrigger > 0 && phaseRef.current === 'playing') {
      if (soundEnabled) playWrongSound();
      void finalizeRound(
        'lost',
        'left_page',
        roundScoreRef.current,
        roundCorrectRef.current
      );
    }
  }, [externalExitLossTrigger, finalizeRound, soundEnabled]);

  useEffect(() => {
    if (phase !== 'playing') {
      document.body.classList.remove('quiz-active-print-block');
      onActiveStateChange(false);
      return;
    }

    document.body.classList.add('quiz-active-print-block');
    onActiveStateChange(true);

    const handleVisibilityChange = () => {
      if (document.hidden && phaseRef.current === 'playing') {
        if (soundEnabled) playWrongSound();
        void finalizeRound(
          'lost',
          'left_page',
          roundScoreRef.current,
          roundCorrectRef.current
        );
      }
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (phaseRef.current === 'playing') {
        e.preventDefault();
        e.returnValue = '';
      }
    };

    const triggerCaptureBlock = () => {
      setCaptureWarning(true);
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          void navigator.clipboard.writeText('');
        }
      } catch {
        // Ignore
      }
      window.setTimeout(() => setCaptureWarning(false), 2600);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const isPrintScreen = e.key === 'PrintScreen';
      const isPrintOrSave = (e.ctrlKey || e.metaKey) && (key === 'p' || key === 's' || key === 'u');
      const isDevTools =
        e.key === 'F12' ||
        ((e.ctrlKey || e.metaKey) &&
          e.shiftKey &&
          (key === 'i' || key === 'j' || key === 's' || key === 'c'));
      const isMacScreenshot = e.metaKey && e.shiftKey && ['3', '4', '5'].includes(key);

      if (isPrintScreen || isPrintOrSave || isDevTools || isMacScreenshot) {
        e.preventDefault();
        e.stopPropagation();
        triggerCaptureBlock();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen') {
        e.preventDefault();
        triggerCaptureBlock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('keyup', handleKeyUp, true);

    return () => {
      document.body.classList.remove('quiz-active-print-block');
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('keyup', handleKeyUp, true);
    };
  }, [phase, finalizeRound, onActiveStateChange, soundEnabled]);

  useEffect(() => {
    if (phase !== 'playing' || !currentQuestion || answerState !== 'idle') return;

    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          if (soundEnabled) playWrongSound();
          void finalizeRound(
            'lost',
            'timeout',
            roundScoreRef.current,
            roundCorrectRef.current
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [phase, currentQuestion, answerState, finalizeRound, soundEnabled]);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  const startNewRound = () => {
    clearAllTimers();
    const selected = buildQuizRoundQuestions(player);
    finalizedRef.current = false;
    roundSeenIdsRef.current = selected.length > 0 ? [selected[0].id] : [];
    setQuestions(selected);
    setCurrentIndex(0);
    setTimeLeft(DIFFICULTY_META[selected[0].difficulty].timeLimitSec);
    setEliminatedOptions([]);
    setUsedLifelineThisQuestion(false);
    setSelectedOption(null);
    setAnswerState('idle');
    setRoundScore(0);
    setRoundCorrectCount(0);
    setLossReason(null);
    setCaptureWarning(false);
    setMobileLadderOpen(false);
    setPhase('playing');
  };

  const handleSelectOption = (optionIndex: number) => {
    if (
      phase !== 'playing' ||
      !currentQuestion ||
      answerState !== 'idle' ||
      eliminatedOptions.includes(optionIndex)
    ) {
      return;
    }

    setSelectedOption(optionIndex);
    setAnswerState('locked');

    if (!roundSeenIdsRef.current.includes(currentQuestion.id)) {
      roundSeenIdsRef.current.push(currentQuestion.id);
    }

    // Millionaire suspense reveal
    const lockTimer = window.setTimeout(() => {
      const isCorrect = optionIndex === currentQuestion.correctIndex;
      if (isCorrect) {
        setAnswerState('correct');
        if (soundEnabled) playCorrectSound();

        const earnedPts = QUESTION_POINTS_LADDER[currentIndex] || 10;
        const newRoundScore = roundScore + earnedPts;
        const newCorrectCount = roundCorrectCount + 1;
        setRoundScore(newRoundScore);
        setRoundCorrectCount(newCorrectCount);

        const mergedAnswered = Array.from(
          new Set([
            ...(playerRef.current.answeredQuestionIds || []),
            ...roundSeenIdsRef.current,
          ])
        );

        const updatedPlayer: PlayerProfile = {
          ...playerRef.current,
          points: playerRef.current.points + earnedPts,
          answeredQuestionIds: mergedAnswered,
          updatedAt: new Date().toISOString(),
        };
        void onPlayerUpdate(updatedPlayer);

        const nextTimer = window.setTimeout(() => {
          if (currentIndex >= 9) {
            if (soundEnabled) playVictorySound();
            void finalizeRound('won', null, newRoundScore, newCorrectCount);
          } else {
            const nextIdx = currentIndex + 1;
            const nextQ = questions[nextIdx];
            if (!roundSeenIdsRef.current.includes(nextQ.id)) {
              roundSeenIdsRef.current.push(nextQ.id);
            }
            setCurrentIndex(nextIdx);
            setTimeLeft(DIFFICULTY_META[nextQ.difficulty].timeLimitSec);
            setEliminatedOptions([]);
            setUsedLifelineThisQuestion(false);
            setSelectedOption(null);
            setAnswerState('idle');
          }
        }, 1050);
        timersRef.current.push(nextTimer);
      } else {
        setAnswerState('wrong');
        if (soundEnabled) playWrongSound();
        const endTimer = window.setTimeout(() => {
          void finalizeRound('lost', 'wrong_answer', roundScore, roundCorrectCount);
        }, 1250);
        timersRef.current.push(endTimer);
      }
    }, 620);

    timersRef.current.push(lockTimer);
  };

  const handleUseLifeline = async (removeCount: 1 | 2) => {
    if (
      phase !== 'playing' ||
      !currentQuestion ||
      answerState !== 'idle' ||
      isLifelineLockedByStage ||
      usedLifelineThisQuestion
    ) {
      return;
    }

    const cost = removeCount === 1 ? LIFELINE_COSTS.removeOne : LIFELINE_COSTS.removeTwo;
    if (player.points < cost) return;

    const wrongIndices = [0, 1, 2, 3].filter(
      (idx) => idx !== currentQuestion.correctIndex && !eliminatedOptions.includes(idx)
    );
    if (wrongIndices.length <= removeCount - 1) return;

    const shuffled = [...wrongIndices].sort(() => Math.random() - 0.5);
    const toEliminate = shuffled.slice(0, removeCount);

    setEliminatedOptions((prev) => [...prev, ...toEliminate]);
    setUsedLifelineThisQuestion(true);
    if (soundEnabled) playLifelineSound();

    const updatedPlayer: PlayerProfile = {
      ...playerRef.current,
      points: Math.max(0, playerRef.current.points - cost),
      updatedAt: new Date().toISOString(),
    };
    await onPlayerUpdate(updatedPlayer);
  };

  const totalTimeForCurrent = useMemo(() => {
    if (!currentQuestion) return 25;
    return DIFFICULTY_META[currentQuestion.difficulty].timeLimitSec;
  }, [currentQuestion]);

  const timePercent = Math.max(0, Math.min(100, (timeLeft / totalTimeForCurrent) * 100));
  const isCriticalTime = timeLeft <= 7;

  if (phase === 'ready') {
    return (
      <div className="max-w-4xl mx-auto space-y-5">
        <section className="rounded-3xl bg-gradient-to-b from-[#071528] via-[#0b1f3a] to-[#0a1a30] text-white p-5 sm:p-9 border-2 border-[#c9a227]/45 shadow-lg">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
            <div>
              <p className="text-xs font-bold text-[#c9a227] mb-1">
                الجزء الأول · بأسلوب من سيربح المليون
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                تحدي المعرفة والعلوم
              </h1>
            </div>
            <div className="bg-white/10 rounded-2xl px-4 py-3 text-sm shrink-0 border border-white/10">
              <span className="text-white/75">رصيد المساعدة: </span>
              <strong className="text-[#c9a227] font-mono-num">{player.points} نقطة</strong>
            </div>
          </div>

          {/* Personalized Track Card */}
          <div className="p-4 rounded-2xl bg-white/10 border border-[#c9a227]/30 mb-5 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs sm:text-sm">
            <div>
              <span className="text-white/65 block text-[11px]">المتسابق والعمر</span>
              <strong className="text-white">
                {player.name} · {player.age} سنة
              </strong>
              <span className="block text-[11px] text-[#c9a227]">
                {getAgeGroupLabel(player.age)}
              </span>
            </div>
            <div>
              <span className="text-white/65 block text-[11px]">الدور والتخصص</span>
              <strong className="text-white">
                {getRoleDisplayLabel(player.role, player.specialization)}
              </strong>
            </div>
            <div>
              <span className="text-white/65 block text-[11px]">الأسئلة المتتبعة في مسارك</span>
              <strong className="text-[#c9a227] font-mono-num">
                {trackStats.completedInTrack} / {trackStats.totalEligible} سؤال
              </strong>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs sm:text-sm text-white/85">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1.5">
              <div className="font-bold text-[#c9a227]">نظام السُلّم والأسئلة</div>
              <p>10 أسئلة متدرجة (2 سهل · 3 متوسط · 3 صعب · 2 خبير) مخصصة لعمرك وتخصصك.</p>
              <p>النقاط التصاعدية: 2، 4، 6، 8، وحتى 10 نقاط لكل إجابة صحيحة.</p>
            </div>
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1.5">
              <div className="font-bold text-[#c9a227]">وسائل المساعدة والمؤقت</div>
              <p>حذف إجابة واحدة (4 نقاط) أو حذف إجابتين (8 نقاط) — متاحة حتى السؤال الثامن.</p>
              <p>المؤقت: 25ث سهل · 35ث متوسط · 45ث صعب · 60ث خبير.</p>
            </div>
          </div>

          <div className="mt-5 p-4 rounded-2xl bg-amber-500/10 border border-[#c9a227]/40 flex items-start gap-3 text-xs sm:text-sm text-white/90">
            <ShieldAlert className="w-5 h-5 text-[#c9a227] shrink-0 mt-0.5" />
            <div>
              <strong className="text-[#c9a227] block mb-0.5">تنبيه النزاهة:</strong>
              مغادرة صفحة الاختبار أو تبديل النافذة يُنهي الجولة كخسارة فورية، والتقاط الشاشة معطّل.
            </div>
          </div>

          <div className="mt-6 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-[#c9a227]" /> : <VolumeX className="w-4 h-4" />}
              <span>{soundEnabled ? 'المؤثرات الصوتية مفعّلة' : 'المؤثرات الصوتية صامتة'}</span>
            </button>

            <button
              type="button"
              onClick={startNewRound}
              className="min-h-[52px] px-9 py-3 rounded-2xl bg-[#c9a227] hover:bg-[#b8911f] text-[#071528] font-extrabold text-base shadow-lg transition-all active:scale-[0.98] inline-flex items-center justify-center gap-2"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>ابدأ المسابقة الآن</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (phase === 'won' || phase === 'lost') {
    const isWin = phase === 'won';
    const title = isWin
      ? 'مبروك! أتممت رحلة الأسئلة العشرة بنجاح'
      : lossReason === 'left_page'
        ? 'انتهت الجولة بخسارة — مغادرة صفحة الاختبار'
        : lossReason === 'timeout'
          ? 'انتهى الوقت المحدد للسؤال!'
          : 'إجابة غير صحيحة — حظاً أوفر في المحاولة القادمة';

    return (
      <div className="max-w-3xl mx-auto">
        <section className="bg-white rounded-3xl border border-[#0b1f3a]/15 p-5 sm:p-9 shadow-sm text-center space-y-6">
          <div
            className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center ${
              isWin ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
            }`}
          >
            {isWin ? <Trophy className="w-9 h-9" /> : <XCircle className="w-9 h-9" />}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold text-[#a88212]">
              {isWin ? 'تتويج الفائز' : 'ملخص الجولة'}
            </p>
            <h1 className="text-xl sm:text-3xl font-extrabold text-[#0b1f3a] text-balance">
              {title}
            </h1>
            {!isWin && currentQuestion && lossReason !== 'left_page' && (
              <div className="mt-3 p-3.5 rounded-2xl bg-[#f6f3ec] text-xs sm:text-sm text-[#636369]">
                الإجابة الصحيحة:{' '}
                <strong className="text-[#0b1f3a]">
                  {currentQuestion.options[currentQuestion.correctIndex]}
                </strong>
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3.5 rounded-2xl bg-[#f6f3ec]">
              <div className="text-[11px] sm:text-xs text-[#636369]">الأسئلة الصحيحة</div>
              <div className="text-xl sm:text-2xl font-extrabold text-[#0b1f3a] font-mono-num">
                {roundCorrectCount} / 10
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#f6f3ec]">
              <div className="text-[11px] sm:text-xs text-[#636369]">نقاط الجولة</div>
              <div className="text-xl sm:text-2xl font-extrabold text-[#a88212] font-mono-num">
                +{roundScore}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#f6f3ec]">
              <div className="text-[11px] sm:text-xs text-[#636369]">رصيدك الآن</div>
              <div className="text-xl sm:text-2xl font-extrabold text-[#0b1f3a] font-mono-num">
                {player.points}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={startNewRound}
              className="min-h-[48px] px-7 py-2.5 rounded-2xl bg-[#c9a227] hover:bg-[#b8911f] text-white font-extrabold text-sm shadow-sm inline-flex items-center justify-center gap-2 transition-all"
            >
              <RotateCcw className="w-4 h-4" />
              <span>جولة جديدة</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('leaderboard')}
              className="min-h-[48px] px-6 py-2.5 rounded-2xl bg-[#0b1f3a] hover:bg-[#132f55] text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Award className="w-4 h-4 text-[#c9a227]" />
              <span>لوحة المتصدرين</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (!currentQuestion) return null;

  const diffMeta = DIFFICULTY_META[currentQuestion.difficulty];
  const questionReward = QUESTION_POINTS_LADDER[currentIndex] || 10;
  const circleRadius = 22;
  const circleCirc = 2 * Math.PI * circleRadius;
  const strokeDashoffset = circleCirc - (timePercent / 100) * circleCirc;

  return (
    <div
      className="quiz-protected relative grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
      onContextMenu={(e) => e.preventDefault()}
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
    >
      {/* Screenshot / Print Deterrent Overlay */}
      {captureWarning && (
        <div
          role="alert"
          className="fixed inset-0 z-50 bg-[#0b1f3a]/95 text-white flex flex-col items-center justify-center p-6 text-center"
        >
          <ShieldAlert className="w-14 h-14 text-[#c9a227] mb-4" />
          <h2 className="text-2xl font-extrabold mb-2">التقاط الشاشة والطباعة معطّل</h2>
          <p className="text-white/80 max-w-md text-sm">
            تم إخفاء محتوى السؤال مؤقتاً لحماية نزاهة المسابقة. يرجى عدم استخدام أدوات التصوير أو الاختصارات أثناء الاختبار.
          </p>
        </div>
      )}

      {/* Millionaire Stage (Main 8 Columns) */}
      <section
        className={`lg:col-span-8 rounded-3xl bg-gradient-to-b from-[#071528] via-[#0b1f3a] to-[#081729] text-white p-4 sm:p-7 border-2 border-[#c9a227]/40 shadow-xl space-y-5 ${
          captureWarning ? 'blur-md' : ''
        }`}
      >
        {/* Top Millionaire HUD Card */}
        <div className="rounded-2xl bg-white/10 border border-white/10 p-3.5 sm:p-4 flex items-center justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-white/80">
              <span className="font-extrabold text-[#c9a227]">
                السؤال {currentIndex + 1} / 10
              </span>
              <span aria-hidden="true">·</span>
              <span>{currentQuestion.category}</span>
              <span aria-hidden="true">·</span>
              <span>{diffMeta.label}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num font-bold text-[#c9a227]">+{questionReward} نقاط</span>
            </div>
            <div className="w-full max-w-xs h-1.5 rounded-full bg-white/15 overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${
                  isCriticalTime ? 'bg-red-500' : 'bg-[#c9a227]'
                }`}
                style={{ width: `${timePercent}%` }}
              />
            </div>
          </div>

          {/* Radial Countdown Timer */}
          <div className="flex items-center gap-2.5 shrink-0">
            {isCriticalTime && (
              <span className="text-[11px] font-bold text-red-400">وقت حرج</span>
            )}
            <div className="relative w-14 h-14 flex items-center justify-center">
              <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
                <circle
                  cx="28"
                  cy="28"
                  r={circleRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth="4"
                />
                <circle
                  cx="28"
                  cy="28"
                  r={circleRadius}
                  fill="none"
                  stroke={isCriticalTime ? '#ef4444' : '#c9a227'}
                  strokeWidth="4"
                  strokeDasharray={circleCirc}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  className="transition-all duration-500"
                />
              </svg>
              <span
                className={`absolute font-mono-num font-extrabold text-sm ${
                  isCriticalTime ? 'text-red-400' : 'text-white'
                }`}
              >
                {timeLeft}
              </span>
            </div>
          </div>
        </div>

        {/* Mobile Compact Ladder Toggle Card */}
        <div className="lg:hidden rounded-2xl bg-white/5 border border-[#c9a227]/30 overflow-hidden">
          <button
            type="button"
            onClick={() => setMobileLadderOpen((v) => !v)}
            className="w-full min-h-[44px] px-4 py-2.5 flex items-center justify-between text-xs font-bold text-white"
          >
            <span className="flex items-center gap-2">
              <span>سُلّم النقاط · المرحلة {currentIndex + 1} من 10</span>
              <span className="text-[#c9a227] font-mono-num">({roundScore} نقطة)</span>
            </span>
            {mobileLadderOpen ? (
              <ChevronUp className="w-4 h-4 text-[#c9a227]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#c9a227]" />
            )}
          </button>

          {mobileLadderOpen && (
            <div className="px-3 pb-3 grid grid-cols-2 gap-1.5">
              {[...Array(10)].map((_, qIdx) => {
                const isCurrent = qIdx === currentIndex;
                const isDone = qIdx < currentIndex;
                return (
                  <div
                    key={qIdx}
                    className={`px-3 py-1.5 rounded-xl text-[11px] flex items-center justify-between ${
                      isCurrent
                        ? 'bg-[#c9a227] text-[#071528] font-extrabold'
                        : isDone
                          ? 'bg-emerald-500/20 text-emerald-200'
                          : 'bg-white/5 text-white/65'
                    }`}
                  >
                    <span className="font-mono-num">س {qIdx + 1}</span>
                    <span className="font-mono-num">+{QUESTION_POINTS_LADDER[qIdx]}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Millionaire Center Question Card */}
        <div className="relative py-2">
          <div className="hidden sm:block absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2px] bg-gradient-to-r from-transparent via-[#c9a227]/60 to-transparent pointer-events-none" />
          <div className="relative rounded-2xl bg-[#071528] border-2 border-[#c9a227] px-5 py-6 sm:px-8 sm:py-8 text-center shadow-lg">
            <div className="text-[11px] font-bold text-[#c9a227] mb-2">
              {player.role === 'teacher' && player.specialization
                ? `مسار ${player.specialization}`
                : getAgeGroupLabel(player.age)}
            </div>
            <h2 className="text-lg sm:text-2xl font-extrabold leading-relaxed text-white text-balance">
              {currentQuestion.question}
            </h2>
          </div>
        </div>

        {/* Millionaire 4 Answer Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {currentQuestion.options.map((optionText, idx) => {
            const isEliminated = eliminatedOptions.includes(idx);
            const isSelected = selectedOption === idx;
            const isCorrectOption = idx === currentQuestion.correctIndex;

            let cardStyle =
              'bg-[#102849] border-[#c9a227]/45 text-white hover:border-[#c9a227] hover:bg-[#173661]';
            let letterBg = 'bg-[#071528] text-[#c9a227] border border-[#c9a227]/50';
            let statusLabel: React.ReactNode = null;

            if (isEliminated) {
              cardStyle = 'bg-white/5 border-white/10 text-white/25 cursor-not-allowed';
              letterBg = 'bg-white/5 text-white/25 border border-white/10';
              statusLabel = <span className="text-[11px] text-white/35">مستبعدة</span>;
            } else if (answerState === 'locked' && isSelected) {
              cardStyle = 'bg-[#c9a227] border-white text-[#071528] shadow-md';
              letterBg = 'bg-[#071528] text-[#c9a227]';
              statusLabel = (
                <span className="text-[11px] font-extrabold text-[#071528]">جاري التثبيت...</span>
              );
            } else if (answerState === 'correct' || answerState === 'wrong') {
              if (isCorrectOption) {
                cardStyle = 'bg-emerald-600 border-emerald-300 text-white shadow-md';
                letterBg = 'bg-white text-emerald-700';
                statusLabel = (
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-white">
                    <CheckCircle2 className="w-4 h-4" />
                    صحيحة
                  </span>
                );
              } else if (isSelected && answerState === 'wrong') {
                cardStyle = 'bg-red-600 border-red-300 text-white shadow-md';
                letterBg = 'bg-white text-red-700';
                statusLabel = (
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-white">
                    <XCircle className="w-4 h-4" />
                    خاطئة
                  </span>
                );
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={isEliminated || answerState !== 'idle'}
                onClick={() => handleSelectOption(idx)}
                className={`min-h-[60px] px-4 py-3.5 rounded-2xl border-2 text-right transition-all active:scale-[0.98] flex items-center justify-between gap-3 ${cardStyle}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-9 h-9 rounded-xl font-extrabold text-sm flex items-center justify-center shrink-0 ${letterBg}`}
                  >
                    {OPTION_LETTERS[idx]}
                  </span>
                  <span className={`font-bold text-sm sm:text-base ${isEliminated ? 'line-through' : ''}`}>
                    {optionText}
                  </span>
                </div>
                {statusLabel}
              </button>
            );
          })}
        </div>

        {/* Lifelines Card Deck */}
        <div className="rounded-2xl bg-white/10 border border-white/15 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#c9a227]" />
              <span>وسائل المساعدة</span>
            </div>
            <div className="text-xs font-bold text-[#c9a227] font-mono-num">
              رصيدك: {player.points} نقطة
            </div>
          </div>

          {isLifelineLockedByStage ? (
            <div className="p-3 rounded-xl bg-white/10 text-xs text-white/85 font-semibold flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#c9a227] shrink-0" />
              <span>وسائل المساعدة مقفلة في السؤالين التاسع والعاشر.</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={
                  usedLifelineThisQuestion ||
                  answerState !== 'idle' ||
                  player.points < LIFELINE_COSTS.removeOne
                }
                onClick={() => void handleUseLifeline(1)}
                className="min-h-[48px] px-4 py-2.5 rounded-2xl border border-[#c9a227]/45 bg-[#071528] hover:bg-[#102849] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-white transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <Scissors className="w-4 h-4 text-[#c9a227]" />
                  حذف إجابة واحدة
                </span>
                <span className="font-mono-num text-xs text-[#c9a227]">
                  {LIFELINE_COSTS.removeOne} نقاط
                </span>
              </button>

              <button
                type="button"
                disabled={
                  usedLifelineThisQuestion ||
                  answerState !== 'idle' ||
                  player.points < LIFELINE_COSTS.removeTwo
                }
                onClick={() => void handleUseLifeline(2)}
                className="min-h-[48px] px-4 py-2.5 rounded-2xl border border-[#c9a227]/45 bg-[#071528] hover:bg-[#102849] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-white transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <Scissors className="w-4 h-4 text-[#c9a227]" />
                  حذف إجابتين (50:50)
                </span>
                <span className="font-mono-num text-xs text-[#c9a227]">
                  {LIFELINE_COSTS.removeTwo} نقاط
                </span>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Desktop Millionaire Ladder Card (4 Columns) */}
      <aside className="hidden lg:block lg:col-span-4 bg-[#0b1f3a] text-white rounded-3xl border-2 border-[#c9a227]/40 p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h3 className="text-base font-extrabold text-white">سُلّم المسابقة</h3>
          <span className="text-xs font-mono-num font-bold text-[#c9a227]">
            الجولة: {roundScore} نقطة
          </span>
        </div>

        <ol className="space-y-1.5">
          {[...Array(10)].map((_, reverseIdx) => {
            const qIdx = 9 - reverseIdx;
            const isCurrent = qIdx === currentIndex;
            const isCompleted = qIdx < currentIndex;
            const pts = QUESTION_POINTS_LADDER[qIdx];
            const tierLabel =
              qIdx < 2 ? 'سهل' : qIdx < 5 ? 'متوسط' : qIdx < 8 ? 'صعب' : 'خبير';

            return (
              <li
                key={qIdx}
                className={`px-3.5 py-2.5 rounded-xl flex items-center justify-between text-xs sm:text-sm transition-colors ${
                  isCurrent
                    ? 'bg-[#c9a227] text-[#071528] font-extrabold shadow-sm'
                    : isCompleted
                      ? 'bg-emerald-500/20 text-emerald-200 font-semibold'
                      : 'bg-white/5 text-white/70'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-mono-num w-5 text-center">{qIdx + 1}</span>
                  <span>{tierLabel}</span>
                  {qIdx >= 8 && (
                    <Lock
                      className={`w-3.5 h-3.5 ${
                        isCurrent ? 'text-[#071528]' : 'text-[#c9a227]/70'
                      }`}
                      aria-label="بدون وسائل مساعدة"
                    />
                  )}
                </div>
                <span className="font-mono-num font-bold">+{pts}</span>
              </li>
            );
          })}
        </ol>

        <div className="pt-3 border-t border-white/10 text-xs text-white/70 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-[#c9a227] shrink-0" />
          <span>الخروج أو تبديل النافذة يُحتسب خسارة فورية.</span>
        </div>
      </aside>
    </div>
  );
};
