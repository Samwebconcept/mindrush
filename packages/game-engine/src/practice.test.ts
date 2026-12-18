import { describe, expect, it } from "vitest";
import {
  calculateAccuracy,
  calculateAnswerPoints,
  createDailyQuestions,
  createPracticeQuestions,
  PRACTICE_ROUNDS,
  QUESTION_TIME_SECONDS,
  timeLimitForDifficulty,
  type PracticeMode,
} from "./practice";

const fixedRandom = () => 0.37;

describe("createPracticeQuestions", () => {
  it.each<PracticeMode>(["logic", "memory", "math"])(
    "creates five playable %s rounds with one valid answer each",
    (mode) => {
      const questions = createPracticeQuestions(mode, fixedRandom);

      expect(questions).toHaveLength(PRACTICE_ROUNDS);
      for (const question of questions) {
        expect(question.mode).toBe(mode);
        expect(question.options).toHaveLength(4);
        expect(new Set(question.options).size).toBe(4);
        expect(question.options).toContain(question.answer);
      }
    },
  );

  it("includes the memory preview as one of the answer choices", () => {
    const [question] = createPracticeQuestions("memory", fixedRandom);

    expect(question.preview).toBeDefined();
    expect(question.options).toContain(question.preview?.join("|"));
  });

  it("supports three distinct difficulty time limits", () => {
    expect(timeLimitForDifficulty("easy")).toBe(30);
    expect(timeLimitForDifficulty("medium")).toBe(20);
    expect(timeLimitForDifficulty("hard")).toBe(15);
  });

  it("generates the same five mixed daily puzzles for each player on a UTC date", () => {
    const first = createDailyQuestions("2026-12-18");
    const second = createDailyQuestions("2026-12-18");

    expect(first).toHaveLength(5);
    expect(first.map((question) => question.prompt)).toEqual(
      second.map((question) => question.prompt),
    );
    expect(new Set(first.map((question) => question.mode))).toEqual(
      new Set(["logic", "memory", "math"]),
    );
    expect(() => createDailyQuestions("2026-02-30")).toThrow(
      "Daily challenge date must be a valid UTC YYYY-MM-DD date.",
    );
  });
});

describe("practice scoring", () => {
  it("awards a speed bonus for correct answers and nothing for incorrect answers", () => {
    expect(calculateAnswerPoints(true, QUESTION_TIME_SECONDS)).toBe(130);
    expect(calculateAnswerPoints(true, 0)).toBe(100);
    expect(calculateAnswerPoints(false, QUESTION_TIME_SECONDS)).toBe(0);
    expect(calculateAnswerPoints(true, QUESTION_TIME_SECONDS + 5)).toBe(130);
  });

  it("calculates rounded accuracy and handles an empty session", () => {
    expect(calculateAccuracy(2, 3)).toBe(67);
    expect(calculateAccuracy(0, 0)).toBe(0);
  });

  it("produces different numeric question sets when the random seed differs", () => {
    const first = createPracticeQuestions("math", () => 0.1);
    const second = createPracticeQuestions("math", () => 0.8);

    expect(first.map((question) => question.prompt)).not.toEqual(
      second.map((question) => question.prompt),
    );
  });
});
