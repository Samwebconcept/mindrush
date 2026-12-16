import { describe, expect, it } from "vitest";
import { PublicPuzzleSchema } from "./index";

describe("PublicPuzzleSchema", () => {
  it("accepts a client-safe puzzle without an answer key", () => {
    const puzzle = {
      id: "c688659a-9419-46d8-9d73-caa9c80b4772",
      mode: "logic",
      difficulty: "easy",
      question: "What comes next?",
      options: ["2", "4", "6"],
      timeLimitSeconds: 30,
    };

    expect(PublicPuzzleSchema.parse(puzzle)).toEqual(puzzle);
    expect(
      PublicPuzzleSchema.safeParse({ ...puzzle, answer: "6" }).success,
    ).toBe(false);
  });
});
