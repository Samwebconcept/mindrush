import { describe, expect, it } from "vitest";
import {
  createEmptyProgress,
  getPlayerRank,
  parseLocalProgress,
  recordRunProgress,
} from "./progression";

describe("local progression", () => {
  it("awards XP, records a best score, and unlocks first-run achievements", () => {
    const update = recordRunProgress(createEmptyProgress(), {
      mode: "logic",
      score: 500,
      correctAnswers: 5,
      dateUtc: "2026-12-18",
    });

    expect(update.xpEarned).toBe(35);
    expect(update.progress.gamesPlayed).toBe(1);
    expect(update.progress.totalXp).toBe(35);
    expect(update.progress.bestScores.logic).toBe(500);
    expect(update.progress.achievements).toEqual([
      "first-move",
      "perfect-mind",
    ]);
  });

  it("increments streaks only once per UTC day and resets after a missed day", () => {
    const first = recordRunProgress(createEmptyProgress(), {
      mode: "daily",
      score: 100,
      correctAnswers: 2,
      dateUtc: "2026-12-18",
    });
    const sameDay = recordRunProgress(first.progress, {
      mode: "math",
      score: 100,
      correctAnswers: 2,
      dateUtc: "2026-12-18",
    });
    const nextDay = recordRunProgress(sameDay.progress, {
      mode: "memory",
      score: 100,
      correctAnswers: 2,
      dateUtc: "2026-12-19",
    });
    const afterMissedDay = recordRunProgress(nextDay.progress, {
      mode: "logic",
      score: 100,
      correctAnswers: 2,
      dateUtc: "2026-12-21",
    });

    expect(first.progress.achievements).toContain("daily-master");
    expect(sameDay.progress.dailyStreak).toBe(1);
    expect(nextDay.progress.dailyStreak).toBe(2);
    expect(afterMissedDay.progress.dailyStreak).toBe(1);
  });

  it("validates persisted data and maps XP to player ranks", () => {
    expect(parseLocalProgress("{broken")).toEqual(createEmptyProgress());
    expect(
      parseLocalProgress(
        JSON.stringify({ ...createEmptyProgress(), totalXp: -1 }),
      ),
    ).toEqual(createEmptyProgress());
    expect(getPlayerRank(0)).toBe("Rookie");
    expect(getPlayerRank(1_000)).toBe("Thinker");
    expect(getPlayerRank(50_000)).toBe("Legend");
  });

  it("rejects malformed run results instead of awarding progress", () => {
    expect(() =>
      recordRunProgress(createEmptyProgress(), {
        mode: "logic",
        score: -1,
        correctAnswers: 5,
        dateUtc: "2026-12-18",
      }),
    ).toThrow("Run score and correct answer count are invalid.");
    expect(() =>
      recordRunProgress(createEmptyProgress(), {
        mode: "logic",
        score: 100,
        correctAnswers: 6,
        dateUtc: "2026-12-18",
      }),
    ).toThrow("Run score and correct answer count are invalid.");
  });
});
