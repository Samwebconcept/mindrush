"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  calculateAccuracy,
  calculateAnswerPoints,
  createPracticeQuestions,
  MEMORY_REVEAL_MS,
  PRACTICE_ROUNDS,
  QUESTION_TIME_SECONDS,
  type PracticeMode,
  type PracticeQuestion,
} from "@mindrush/game-engine/practice";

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

type GamePhase = "preview" | "question" | "feedback";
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

export default function GameExperience() {
  const [selectedMode, setSelectedMode] = useState<PracticeMode | null>(null);
  const [screen, setScreen] = useState<"home" | "playing" | "results">("home");
  const [questions, setQuestions] = useState<PracticeQuestion[]>([]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [phase, setPhase] = useState<GamePhase>("question");
  const [secondsLeft, setSecondsLeft] = useState(QUESTION_TIME_SECONDS);
  const [score, setScore] = useState(0);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const activeMode = modes.find((mode) => mode.id === selectedMode);
  const question = questions[roundIndex];

  function startGame(mode: PracticeMode) {
    setSelectedMode(mode);
    setQuestions(createPracticeQuestions(mode));
    setRoundIndex(0);
    setScore(0);
    setCorrectAnswers(0);
    setFeedback(null);
    setSecondsLeft(QUESTION_TIME_SECONDS);
    setPhase(mode === "memory" ? "preview" : "question");
    setScreen("playing");
  }

  function returnHome() {
    setScreen("home");
    setQuestions([]);
    setFeedback(null);
  }

  function answerQuestion(answer: string) {
    if (phase !== "question" || !question) return;
    const correct = answer === question.answer;
    const points = calculateAnswerPoints(correct, secondsLeft);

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
    if (screen !== "playing") return;

    if (phase === "preview") {
      const timeout = window.setTimeout(() => {
        setSecondsLeft(QUESTION_TIME_SECONDS);
        setPhase("question");
      }, MEMORY_REVEAL_MS);
      return () => window.clearTimeout(timeout);
    }

    if (phase === "feedback") {
      const timeout = window.setTimeout(
        () => {
          setFeedback(null);
          if (roundIndex + 1 >= questions.length) {
            setScreen("results");
            return;
          }
          setRoundIndex((value) => value + 1);
          setSecondsLeft(QUESTION_TIME_SECONDS);
          setPhase(selectedMode === "memory" ? "preview" : "question");
        },
        feedback?.timedOut ? 1_500 : 850,
      );
      return () => window.clearTimeout(timeout);
    }

    if (phase === "question") {
      const timeout = window.setTimeout(() => {
        if (secondsLeft <= 1) {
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
        setSecondsLeft((value) => value - 1);
      }, 1_000);
      return () => window.clearTimeout(timeout);
    }
  }, [
    feedback?.timedOut,
    phase,
    questions.length,
    question?.explanation,
    roundIndex,
    screen,
    secondsLeft,
    selectedMode,
  ]);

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
            <button className="text-button" onClick={returnHome} type="button">
              <span aria-hidden="true">←</span> All challenges
            </button>
            <span className="mode-label">
              {activeMode.title} <span aria-hidden="true">/</span> Solo run
            </span>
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
                {phase === "preview" ? "WATCH" : `${secondsLeft}s`}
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
              {selectedMode === "memory" && phase === "preview" ? (
                <span className="memory-countdown">MEMORIZE</span>
              ) : null}
            </div>
            <h2>{question.prompt}</h2>

            {phase === "preview" && question.preview ? (
              <div className="memory-preview">
                <ColorSequence sequence={question.preview} />
                <span className="sequence-caption">
                  {question.preview.map(colorName).join(" · ")}
                </span>
              </div>
            ) : null}

            {phase === "question" ? (
              <>
                <p className="question-hint">
                  {selectedMode === "memory"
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
                    const isSequence = selectedMode === "memory";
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
              </div>
            ) : null}
          </section>

          <p className="practice-disclaimer">
            Practice scores stay in this session and are not ranked or saved.
          </p>
        </section>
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
            PRACTICE COMPLETE · {activeMode.title.toUpperCase()}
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
            <small>unranked · this session only</small>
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

      <footer className="footer">
        <span>© MINDRUSH</span>
        <span>Solo practice · scores are not ranked or saved.</span>
      </footer>
    </main>
  );
}
