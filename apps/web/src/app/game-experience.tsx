"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  calculateAccuracy,
  calculateAnswerPoints,
  createDailyQuestions,
  createPracticeQuestions,
  MEMORY_REVEAL_MS,
  PRACTICE_ROUNDS,
  timeLimitForDifficulty,
  type PracticeDifficulty,
  type PracticeMode,
  type PracticeQuestion,
} from "@mindrush/game-engine/practice";
import {
  getPlayerRank,
  LOCAL_PROGRESS_KEY,
  parseLocalProgress,
  recordRunProgress,
  type ProgressUpdate,
} from "@mindrush/game-engine/progression";

const modes: {
  id: PracticeMode;
  title: string;
  description: string;
  detail: string;
  icon: string;
  color: string;
}[] = [
  {
    id: "logic",
    title: "Logic Rush",
    description: "Spot the pattern. Find what comes next.",
    detail: "Number patterns · 5 rounds",
    icon: "∑",
    color: "blue",
  },
  {
    id: "memory",
    title: "Memory Flash",
    description: "Watch the colors, then recall their order.",
    detail: "Color sequences · 5 rounds",
    icon: "◉",
    color: "purple",
  },
  {
    id: "math",
    title: "Math Attack",
    description: "Solve fast through a mix of calculations.",
    detail: "Four operations · 5 rounds",
    icon: "÷",
    color: "cyan",
  },
];

const dailyMode = {
  id: "daily" as const,
  title: "Daily Five",
  description: "Five shared puzzles, refreshed at midnight UTC.",
  detail: "Logic · memory · math",
  icon: "✦",
  color: "cyan",
};

type GamePhase = "preview" | "question" | "feedback";
type GameMode = PracticeMode | "daily";
type Feedback = {
  correct: boolean;
  points: number;
  timedOut: boolean;
  explanation: string;
};

function colorName(color: string): string {
  return color.charAt(0).toUpperCase() + color.slice(1);
}

function ColorSequence({ sequence }: { sequence: string[] }) {
  return (
    <span className="color-sequence" aria-hidden="true">
      {sequence.map((color, index) => (
        <span
          className={`color-tile color-tile--${color}`}
          key={`${color}-${index}`}
        />
      ))}
    </span>
  );
}

function storedDifficulty(): PracticeDifficulty {
  if (typeof window === "undefined") return "medium";
  try {
    const value = window.localStorage.getItem("mindrush:difficulty");
    return value === "easy" || value === "hard" ? value : "medium";
  } catch {
    return "medium";
  }
}

function storedSoundPreference(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem("mindrush:sound") === "on";
  } catch {
    return false;
  }
}

export default function GameExperience() {
  const [selectedMode, setSelectedMode] = useState<GameMode | null>(null);
  const [screen, setScreen] = useState<
    "home" | "instructions" | "playing" | "results"
  >("home");
  const [questions, setQuestions] = useState<PracticeQuestion[]>([]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [phase, setPhase] = useState<GamePhase>("question");
  const [difficulty, setDifficulty] =
    useState<PracticeDifficulty>(storedDifficulty);
  const [secondsLeft, setSecondsLeft] = useState(
    timeLimitForDifficulty("medium"),
  );
  const [score, setScore] = useState(0);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [showExitConfirmation, setShowExitConfirmation] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(storedSoundPreference);
  const [dailyCountdown, setDailyCountdown] = useState("--:--:--");
  const [progressUpdate, setProgressUpdate] = useState<ProgressUpdate | null>(
    null,
  );
  const [progressSaveError, setProgressSaveError] = useState(false);
  const timerDeadline = useRef(0);
  const pausedSeconds = useRef<number | null>(null);
  const audioContext = useRef<AudioContext | null>(null);
  const runNumber = useRef(0);
  const savedRunNumber = useRef(-1);

  const activeMode =
    selectedMode === "daily"
      ? dailyMode
      : modes.find((mode) => mode.id === selectedMode);
  const question = questions[roundIndex];
  const currentDifficulty = selectedMode === "daily" ? "medium" : difficulty;

  useEffect(() => {
    const updateCountdown = () => {
      const now = new Date();
      const nextUtcDay = Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() + 1,
      );
      const totalSeconds = Math.max(
        0,
        Math.floor((nextUtcDay - now.getTime()) / 1000),
      );
      const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
      const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(
        2,
        "0",
      );
      const seconds = String(totalSeconds % 60).padStart(2, "0");
      setDailyCountdown(`${hours}:${minutes}:${seconds}`);
    };

    updateCountdown();
    const interval = window.setInterval(updateCountdown, 1_000);
    return () => window.clearInterval(interval);
  }, []);

  function changeDifficulty(value: PracticeDifficulty) {
    setDifficulty(value);
    try {
      localStorage.setItem("mindrush:difficulty", value);
    } catch (error) {
      console.warn("Could not save the selected difficulty.", error);
    }
  }

  function changeSound(enabled: boolean) {
    setSoundEnabled(enabled);
    try {
      localStorage.setItem("mindrush:sound", enabled ? "on" : "off");
    } catch (error) {
      console.warn("Could not save the sound preference.", error);
    }
  }

  function startGame(mode: GameMode) {
    runNumber.current += 1;
    setSelectedMode(mode);
    setQuestions(
      mode === "daily"
        ? createDailyQuestions()
        : createPracticeQuestions(mode, Math.random, difficulty),
    );
    setRoundIndex(0);
    setScore(0);
    setCorrectAnswers(0);
    setProgressUpdate(null);
    setProgressSaveError(false);
    setFeedback(null);
    setIsPaused(false);
    setShowExitConfirmation(false);
    setSecondsLeft(
      timeLimitForDifficulty(mode === "daily" ? "medium" : difficulty),
    );
    setScreen("instructions");
  }

  function beginGame() {
    if (!selectedMode) return;
    setPhase(questions[0]?.mode === "memory" ? "preview" : "question");
    setScreen("playing");
  }

  function returnHome() {
    setIsPaused(false);
    setShowExitConfirmation(false);
    setScreen("home");
    setQuestions([]);
    setFeedback(null);
  }

  function nextRound() {
    setFeedback(null);
    if (roundIndex + 1 >= questions.length) {
      if (savedRunNumber.current !== runNumber.current && selectedMode) {
        savedRunNumber.current = runNumber.current;
        try {
          const current = parseLocalProgress(
            window.localStorage.getItem(LOCAL_PROGRESS_KEY),
          );
          const update = recordRunProgress(current, {
            mode: selectedMode,
            score,
            correctAnswers,
            dateUtc: new Date().toISOString().slice(0, 10),
          });
          window.localStorage.setItem(
            LOCAL_PROGRESS_KEY,
            JSON.stringify(update.progress),
          );
          setProgressUpdate(update);
        } catch (error) {
          console.error("Could not save your practice progress.", error);
          setProgressSaveError(true);
        }
      }
      setScreen("results");
      return;
    }
    setRoundIndex((value) => value + 1);
    setSecondsLeft(timeLimitForDifficulty(currentDifficulty));
    setPhase(
      questions[roundIndex + 1]?.mode === "memory" ? "preview" : "question",
    );
  }

  function togglePause() {
    if (isPaused) {
      setIsPaused(false);
      return;
    }
    if (phase === "question") {
      const remaining = Math.max(
        0,
        Math.ceil((timerDeadline.current - Date.now()) / 1000),
      );
      pausedSeconds.current = remaining;
      setSecondsLeft(remaining);
    }
    setIsPaused(true);
  }

  function requestExit() {
    if (!isPaused && phase === "question") {
      const remaining = Math.max(
        0,
        Math.ceil((timerDeadline.current - Date.now()) / 1000),
      );
      pausedSeconds.current = remaining;
      setSecondsLeft(remaining);
    }
    setIsPaused(true);
    setShowExitConfirmation(true);
  }

  function playAnswerSound(correct: boolean) {
    if (!soundEnabled) return;
    try {
      const context =
        audioContext.current ?? (audioContext.current = new AudioContext());
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = correct ? 660 : 220;
      gain.gain.setValueAtTime(0.08, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.14);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.14);
    } catch (error) {
      console.warn("Could not play the answer sound.", error);
    }
  }

  function answerQuestion(answer: string) {
    if (phase !== "question" || !question || isPaused) return;
    const correct = answer === question.answer;
    const points = calculateAnswerPoints(correct, secondsLeft);
    playAnswerSound(correct);

    if (correct) {
      setCorrectAnswers((value) => value + 1);
      setScore((value) => value + points);
    }

    setFeedback({
      correct,
      points,
      timedOut: false,
      explanation: question.explanation,
    });
    setPhase("feedback");
  }

  useEffect(() => {
    if (screen !== "playing" || isPaused || phase === "feedback") return;

    if (phase === "preview") {
      const timeout = window.setTimeout(() => {
        setSecondsLeft(timeLimitForDifficulty(currentDifficulty));
        setPhase("question");
      }, MEMORY_REVEAL_MS);
      return () => window.clearTimeout(timeout);
    }

    if (phase === "question") {
      const duration =
        pausedSeconds.current ?? timeLimitForDifficulty(currentDifficulty);
      pausedSeconds.current = null;
      timerDeadline.current = Date.now() + duration * 1000;
      const interval = window.setInterval(() => {
        const remaining = Math.max(
          0,
          Math.ceil((timerDeadline.current - Date.now()) / 1000),
        );
        if (remaining === 0) {
          setSecondsLeft(0);
          setFeedback({
            correct: false,
            points: 0,
            timedOut: true,
            explanation: question?.explanation ?? "",
          });
          setPhase("feedback");
          return;
        }
        setSecondsLeft((value) => (value === remaining ? value : remaining));
      }, 100);
      return () => window.clearInterval(interval);
    }
  }, [currentDifficulty, phase, isPaused, question?.explanation, screen]);

  if (screen === "instructions" && activeMode) {
    const instructions: Record<PracticeMode, string[]> = {
      logic: [
        "Look for the rule connecting the numbers.",
        "Choose the next number before time runs out.",
        `You have ${timeLimitForDifficulty(difficulty)} seconds each round.`,
      ],
      memory: [
        "Study the color sequence while it is shown.",
        "After it disappears, choose the colors in the same order.",
        `Sequence length increases by difficulty (${difficulty}).`,
      ],
      math: [
        "Solve each equation as quickly as you can.",
        "Choose one of four answers; accuracy earns the base score.",
        `You have ${timeLimitForDifficulty(difficulty)} seconds each round.`,
      ],
    };
    return (
      <main className="app-shell">
        <header className="topbar">
          <Link aria-label="MINDRUSH home" className="wordmark" href="/">
            MIND<span>RUSH</span>
          </Link>
          <span className="practice-badge">
            <i aria-hidden="true" /> PRACTICE · {difficulty.toUpperCase()}
          </span>
        </header>
        <section
          aria-labelledby="instructions-title"
          className="instructions-view"
        >
          <p className="eyebrow">READY WHEN YOU ARE · 5 ROUNDS</p>
          <h1 id="instructions-title">{activeMode.title}</h1>
          <p className="results-intro">{activeMode.description}</p>
          <ol className="instruction-list">
            {(selectedMode === "daily"
              ? [
                  "Play today’s shared set of five logic, memory, and math puzzles.",
                  "The daily set is the same for everyone and changes at 00:00 UTC.",
                  "This browser-only result is for practice and is not ranked.",
                ]
              : instructions[selectedMode!]
            ).map((instruction) => (
              <li key={instruction}>{instruction}</li>
            ))}
          </ol>
          <p className="practice-disclaimer">
            Results and progression are saved only in this browser, never
            ranked.
          </p>
          <div className="results-actions">
            <button
              className="primary-button"
              onClick={beginGame}
              type="button"
            >
              Start challenge <span aria-hidden="true">↗</span>
            </button>
            <button
              className="secondary-button"
              onClick={returnHome}
              type="button"
            >
              Back to modes
            </button>
          </div>
        </section>
      </main>
    );
  }

  if (screen === "playing" && activeMode && question) {
    const progress = ((roundIndex + 1) / PRACTICE_ROUNDS) * 100;
    return (
      <main className="app-shell game-shell">
        <header className="topbar">
          <Link aria-label="MINDRUSH home" className="wordmark" href="/">
            MIND<span>RUSH</span>
          </Link>
          <span className="practice-badge">
            <i aria-hidden="true" /> LOCAL PRACTICE · UNRANKED
          </span>
        </header>

        <section className="game-view" aria-labelledby="game-title">
          <div className="game-topline">
            <button className="text-button" onClick={requestExit} type="button">
              <span aria-hidden="true">←</span> Exit run
            </button>
            <span className="mode-label">
              {activeMode.title} <span aria-hidden="true">/</span> Solo run
            </span>
            <button className="text-button" onClick={togglePause} type="button">
              {isPaused ? "Resume" : "Pause"}
            </button>
          </div>

          <div className="game-heading">
            <div>
              <p className="eyebrow">FOCUS UP · TRUST YOUR THINKING</p>
              <h1 id="game-title">{activeMode.title}</h1>
            </div>
            <div
              aria-label={`Time remaining: ${secondsLeft} seconds`}
              className={`timer ${secondsLeft <= 5 && phase === "question" ? "timer--urgent" : ""}`}
            >
              <span aria-hidden="true">◷</span>
              <strong>
                {phase === "preview"
                  ? "WATCH"
                  : isPaused
                    ? "PAUSED"
                    : `${secondsLeft}s`}
              </strong>
            </div>
          </div>

          <div
            aria-label={`Round ${roundIndex + 1} of ${PRACTICE_ROUNDS}`}
            className="progress-track"
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={PRACTICE_ROUNDS}
            aria-valuenow={roundIndex + 1}
          >
            <span style={{ width: `${progress}%` }} />
          </div>

          <div className="game-meta">
            <span>
              ROUND {roundIndex + 1}{" "}
              <span className="muted">/ {PRACTICE_ROUNDS}</span>
            </span>
            <span className="score-live">
              SCORE <strong>{score}</strong>
            </span>
          </div>

          <section aria-live="polite" className="question-card">
            <div className="question-kicker">
              <span>CHALLENGE {String(roundIndex + 1).padStart(2, "0")}</span>
              {question.mode === "memory" && phase === "preview" ? (
                <span className="memory-countdown">MEMORIZE</span>
              ) : null}
            </div>
            <h2>{question.prompt}</h2>

            {phase === "preview" && question.preview ? (
              <div
                aria-label={`Color sequence: ${question.preview.map(colorName).join(", ")}`}
                className="memory-preview"
                role="img"
              >
                <ColorSequence sequence={question.preview} />
                <span className="sequence-caption">
                  View the pattern carefully
                </span>
              </div>
            ) : null}

            {phase === "question" ? (
              <>
                <p className="question-hint">
                  {question.mode === "memory"
                    ? "Select the exact color order you just saw."
                    : "Choose the best answer before the timer runs out."}
                </p>
                <div
                  aria-label="Answer options"
                  className="answer-grid"
                  role="group"
                >
                  {question.options.map((option, index) => {
                    const sequence = option.split("|");
                    const isSequence = question.mode === "memory";
                    return (
                      <button
                        aria-label={
                          isSequence
                            ? `Option ${index + 1}: ${sequence.map(colorName).join(", ")}`
                            : `Option ${index + 1}: ${option}`
                        }
                        className={`answer-button ${isSequence ? "answer-button--sequence" : ""}`}
                        data-testid="answer-option"
                        key={`${question.id}-${option}`}
                        onClick={() => answerQuestion(option)}
                        type="button"
                      >
                        <span className="answer-index">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        {isSequence ? (
                          <ColorSequence sequence={sequence} />
                        ) : (
                          <span className="answer-value">{option}</span>
                        )}
                        <span aria-hidden="true" className="answer-arrow">
                          ↗
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : null}

            {phase === "feedback" && feedback ? (
              <div
                className={`feedback ${feedback.correct ? "feedback--correct" : "feedback--wrong"}`}
                role="status"
              >
                <strong>
                  {feedback.timedOut
                    ? "Time’s up"
                    : feedback.correct
                      ? `Correct · +${feedback.points} points`
                      : "Not quite"}
                </strong>
                <span>
                  {feedback.correct
                    ? feedback.explanation
                    : `Answer: ${question.preview ? question.preview.map(colorName).join(" · ") : question.answer}. ${feedback.explanation}`}
                </span>
                <button
                  className="feedback-next"
                  onClick={nextRound}
                  type="button"
                >
                  {roundIndex + 1 === questions.length
                    ? "See results"
                    : "Next round"}{" "}
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            ) : null}
          </section>

          <p className="practice-disclaimer">
            Practice scores are stored only in this browser and are not ranked.
          </p>
        </section>
        {isPaused && !showExitConfirmation ? (
          <div className="modal-backdrop" role="presentation">
            <section
              aria-labelledby="pause-title"
              aria-modal="true"
              className="game-modal"
              role="dialog"
            >
              <p className="eyebrow">TAKE A BREATH</p>
              <h2 id="pause-title">Game paused</h2>
              <p>Your timer is stopped. Resume when you’re ready.</p>
              <div className="modal-actions">
                <button
                  className="primary-button"
                  onClick={togglePause}
                  type="button"
                >
                  Resume game
                </button>
                <button
                  className="secondary-button"
                  onClick={requestExit}
                  type="button"
                >
                  Exit run
                </button>
              </div>
            </section>
          </div>
        ) : null}
        {showExitConfirmation ? (
          <div className="modal-backdrop" role="presentation">
            <section
              aria-labelledby="exit-title"
              aria-modal="true"
              className="game-modal"
              role="alertdialog"
            >
              <p className="eyebrow">LEAVE THIS RUN?</p>
              <h2 id="exit-title">Your score will be lost</h2>
              <p>
                This practice run is not saved. Are you sure you want to exit?
              </p>
              <div className="modal-actions">
                <button
                  className="secondary-button"
                  onClick={() => setShowExitConfirmation(false)}
                  type="button"
                >
                  Keep playing
                </button>
                <button
                  className="primary-button"
                  onClick={returnHome}
                  type="button"
                >
                  Exit run
                </button>
              </div>
            </section>
          </div>
        ) : null}
      </main>
    );
  }

  if (screen === "results" && activeMode) {
    const accuracy = calculateAccuracy(correctAnswers, PRACTICE_ROUNDS);
    return (
      <main className="app-shell">
        <header className="topbar">
          <Link aria-label="MINDRUSH home" className="wordmark" href="/">
            MIND<span>RUSH</span>
          </Link>
          <span className="practice-badge">
            <i aria-hidden="true" /> LOCAL PRACTICE · UNRANKED
          </span>
        </header>
        <section aria-labelledby="results-title" className="results-view">
          <p className="eyebrow">
            {selectedMode === "daily"
              ? "DAILY CHALLENGE COMPLETE"
              : "PRACTICE COMPLETE"}{" "}
            · {activeMode.title.toUpperCase()}
          </p>
          <h1 id="results-title">
            {correctAnswers === PRACTICE_ROUNDS
              ? "Brilliant run."
              : correctAnswers >= 3
                ? "Nice thinking."
                : "Keep sharpening."}
          </h1>
          <p className="results-intro">
            Five rounds down. Every run is a chance to think a little faster.
          </p>
          <div className="results-score">
            <span>YOUR PRACTICE SCORE</span>
            <strong>{score}</strong>
            <small>unranked · saved in this browser only</small>
          </div>
          <div className="results-stats">
            <div>
              <span>ACCURACY</span>
              <strong>{accuracy}%</strong>
            </div>
            <div>
              <span>CORRECT</span>
              <strong>
                {correctAnswers} <small>/ {PRACTICE_ROUNDS}</small>
              </strong>
            </div>
          </div>
          {progressUpdate ? (
            <section aria-label="Progress earned" className="progress-summary">
              <p>
                <strong>+{progressUpdate.xpEarned} XP</strong> ·{" "}
                {getPlayerRank(progressUpdate.progress.totalXp)} ·{" "}
                {progressUpdate.progress.totalXp} total XP
              </p>
              <p>
                {progressUpdate.progress.dailyStreak}-day streak ·{" "}
                {progressUpdate.progress.gamesPlayed} runs played
              </p>
              {progressUpdate.unlockedAchievements.length > 0 ? (
                <p>
                  Achievement unlocked:{" "}
                  {progressUpdate.unlockedAchievements
                    .map((achievement) =>
                      achievement
                        .split("-")
                        .map(
                          (word) =>
                            word.charAt(0).toUpperCase() + word.slice(1),
                        )
                        .join(" "),
                    )
                    .join(", ")}
                </p>
              ) : null}
            </section>
          ) : progressSaveError ? (
            <p className="progress-save-error" role="status">
              This run is complete, but browser storage is unavailable. Your
              progress could not be saved.
            </p>
          ) : null}
          <div className="results-actions">
            <button
              className="primary-button"
              onClick={() => startGame(activeMode.id)}
              type="button"
            >
              Play again <span aria-hidden="true">↗</span>
            </button>
            <button
              className="secondary-button"
              onClick={returnHome}
              type="button"
            >
              Choose another mode
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <Link aria-label="MINDRUSH home" className="wordmark" href="/">
          MIND<span>RUSH</span>
        </Link>
        <span className="practice-badge">
          <i aria-hidden="true" /> PLAY NOW · NO ACCOUNT NEEDED
        </span>
      </header>

      <section className="hero" aria-labelledby="hero-title">
        <p className="eyebrow">YOUR BRAIN’S READY FOR A RUN</p>
        <h1 id="hero-title">
          Think fast.
          <br />
          <span>Solve smart.</span>
          <br />
          Beat your best.
        </h1>
        <p className="intro">
          Pick a challenge and jump straight in. Five quick rounds, one sharp
          mind, no sign-up required.
        </p>
        <div className="actions">
          <a className="primary-button" href="#modes">
            Choose a challenge <span aria-hidden="true">↓</span>
          </a>
          <span className="launch-note">
            Three ways to put your brain in gear.
          </span>
        </div>
      </section>

      <section aria-labelledby="daily-title" className="daily-card">
        <div className="daily-art" aria-hidden="true">
          ✦
        </div>
        <div className="daily-copy">
          <p className="eyebrow">A FRESH SET EVERY UTC DAY</p>
          <h2 id="daily-title">Daily Five</h2>
          <p>Five shared puzzles across logic, memory, and math.</p>
          <span className="daily-countdown">
            NEXT SET IN {dailyCountdown} UTC
          </span>
        </div>
        <button
          className="primary-button"
          onClick={() => startGame("daily")}
          type="button"
        >
          Play today’s set <span aria-hidden="true">↗</span>
        </button>
      </section>

      <section
        aria-labelledby="modes-title"
        className="mode-section"
        id="modes"
      >
        <div className="section-heading">
          <div>
            <p className="eyebrow">PICK YOUR PLAY</p>
            <h2 id="modes-title">Choose a challenge</h2>
          </div>
          <span>5 rounds · untimed setup · just you</span>
        </div>
        <div className="modes">
          {modes.map((mode, index) => (
            <article className="mode-card" key={mode.id}>
              <div
                className={`mode-icon mode-icon--${mode.color}`}
                aria-hidden="true"
              >
                {mode.icon}
              </div>
              <span className="mode-number">0{index + 1}</span>
              <div className="mode-copy">
                <h3>{mode.title}</h3>
                <p>{mode.description}</p>
                <span className="mode-detail">{mode.detail}</span>
              </div>
              <button
                aria-label={`Play ${mode.title}`}
                className="mode-play"
                onClick={() => startGame(mode.id)}
                type="button"
              >
                Play <span aria-hidden="true">↗</span>
              </button>
            </article>
          ))}
        </div>
      </section>

      <section aria-label="Practice settings" className="settings-panel">
        <div>
          <p className="eyebrow">MAKE IT YOURS</p>
          <h2>Practice settings</h2>
        </div>
        <fieldset className="difficulty-picker">
          <legend>Difficulty</legend>
          {(["easy", "medium", "hard"] as const).map((value) => (
            <button
              aria-pressed={difficulty === value}
              className={`setting-choice ${difficulty === value ? "setting-choice--selected" : ""}`}
              key={value}
              onClick={() => changeDifficulty(value)}
              type="button"
            >
              {value}
            </button>
          ))}
        </fieldset>
        <label className="sound-setting">
          <span>
            <strong>Sound effects</strong>
            <small>Audio feedback for answers</small>
          </span>
          <input
            checked={soundEnabled}
            onChange={(event) => changeSound(event.target.checked)}
            type="checkbox"
          />
        </label>
      </section>

      <footer className="footer">
        <span>© MINDRUSH</span>
        <span>
          Solo practice · progress is saved in this browser, not ranked.
        </span>
      </footer>
    </main>
  );
}
