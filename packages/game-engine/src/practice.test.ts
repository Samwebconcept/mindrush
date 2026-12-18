import { describe, expect, it } from "vitest";
import {
  calculateAccuracy,
  calculateAnswerPoints,
  createPracticeQuestions,
  PRACTICE_ROUNDS,
  QUESTION_TIME_SECONDS,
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
});
