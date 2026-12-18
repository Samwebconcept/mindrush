import type { GameMode } from "./practice";

export const LOCAL_PROGRESS_KEY = "mindrush:progress:v1";

export interface LocalPlayerProgress {
  gamesPlayed: number;
  totalXp: number;
  bestScores: Partial<Record<GameMode, number>>;
  achievements: string[];
  dailyStreak: number;
  lastPlayedUtc: string | null;
}

export interface RunResult {
  mode: GameMode;
  score: number;
  correctAnswers: number;
  dateUtc: string;
}

export interface ProgressUpdate {
  progress: LocalPlayerProgress;
  xpEarned: number;
  unlockedAchievements: string[];
}

export function createEmptyProgress(): LocalPlayerProgress {
  return {
    gamesPlayed: 0,
    totalXp: 0,
    bestScores: {},
    achievements: [],
    dailyStreak: 0,
    lastPlayedUtc: null,
  };
}

export function parseLocalProgress(value: string | null): LocalPlayerProgress {
  if (!value) return createEmptyProgress();

  try {
    const parsed: unknown = JSON.parse(value);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("gamesPlayed" in parsed) ||
      !("totalXp" in parsed) ||
      !("bestScores" in parsed) ||
      !("achievements" in parsed) ||
      !("dailyStreak" in parsed) ||
      !("lastPlayedUtc" in parsed)
    ) {
      return createEmptyProgress();
    }

    const candidate = parsed as Record<string, unknown>;
    if (
      !Number.isSafeInteger(candidate.gamesPlayed) ||
      (candidate.gamesPlayed as number) < 0 ||
      !Number.isSafeInteger(candidate.totalXp) ||
      (candidate.totalXp as number) < 0 ||
      !Number.isSafeInteger(candidate.dailyStreak) ||
      (candidate.dailyStreak as number) < 0 ||
      !Array.isArray(candidate.achievements) ||
      !candidate.achievements.every(
        (achievement) => typeof achievement === "string",
      ) ||
      typeof candidate.bestScores !== "object" ||
      candidate.bestScores === null ||
      !(
        candidate.lastPlayedUtc === null ||
        (typeof candidate.lastPlayedUtc === "string" &&
          isUtcDate(candidate.lastPlayedUtc))
      )
    ) {
      return createEmptyProgress();
    }

    const bestScores = candidate.bestScores as Record<string, unknown>;
    const validModes: GameMode[] = ["logic", "memory", "math", "daily"];
    if (
      Object.entries(bestScores).some(
        ([mode, score]) =>
          !validModes.includes(mode as GameMode) ||
          !Number.isSafeInteger(score) ||
          (score as number) < 0,
      )
    ) {
      return createEmptyProgress();
    }

    return {
      gamesPlayed: candidate.gamesPlayed as number,
      totalXp: candidate.totalXp as number,
      bestScores: bestScores as Partial<Record<GameMode, number>>,
      achievements: [...new Set(candidate.achievements as string[])],
      dailyStreak: candidate.dailyStreak as number,
      lastPlayedUtc: candidate.lastPlayedUtc as string | null,
    };
  } catch {
    return createEmptyProgress();
  }
}

function isNextUtcDay(previous: string, current: string): boolean {
  const previousDate = new Date(`${previous}T00:00:00.000Z`);
  const currentDate = new Date(`${current}T00:00:00.000Z`);
  return (
    !Number.isNaN(previousDate.getTime()) &&
    !Number.isNaN(currentDate.getTime()) &&
    currentDate.getTime() - previousDate.getTime() === 86_400_000
  );
}

function isUtcDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

export function recordRunProgress(
  current: LocalPlayerProgress,
  result: RunResult,
): ProgressUpdate {
  if (!isUtcDate(result.dateUtc)) {
    throw new Error("Run date must be a valid UTC YYYY-MM-DD date.");
  }
  if (
    !Number.isSafeInteger(result.score) ||
    result.score < 0 ||
    !Number.isInteger(result.correctAnswers) ||
    result.correctAnswers < 0 ||
    result.correctAnswers > 5
  ) {
    throw new Error("Run score and correct answer count are invalid.");
  }
  const xpEarned = Math.min(100, 10 + Math.floor(result.score / 20));
  const wasPlayedToday = current.lastPlayedUtc === result.dateUtc;
  const dailyStreak = wasPlayedToday
    ? current.dailyStreak
    : current.lastPlayedUtc &&
        isNextUtcDay(current.lastPlayedUtc, result.dateUtc)
      ? current.dailyStreak + 1
      : 1;
  const achievements = new Set(current.achievements);

  if (current.gamesPlayed === 0) achievements.add("first-move");
  if (result.correctAnswers === 5) achievements.add("perfect-mind");
  if (result.mode === "daily") achievements.add("daily-master");
  if (dailyStreak >= 7) achievements.add("seven-day-streak");

  const unlockedAchievements = [...achievements].filter(
    (achievement) => !current.achievements.includes(achievement),
  );
  const bestScores = { ...current.bestScores };
  bestScores[result.mode] = Math.max(
    bestScores[result.mode] ?? 0,
    result.score,
  );

  return {
    progress: {
      gamesPlayed: current.gamesPlayed + 1,
      totalXp: current.totalXp + xpEarned,
      bestScores,
      achievements: [...achievements],
      dailyStreak,
      lastPlayedUtc: result.dateUtc,
    },
    xpEarned,
    unlockedAchievements,
  };
}

export function getPlayerRank(totalXp: number): string {
  if (totalXp >= 50_000) return "Legend";
  if (totalXp >= 25_000) return "Mastermind";
  if (totalXp >= 12_000) return "Genius";
  if (totalXp >= 5_000) return "Strategist";
  if (totalXp >= 1_000) return "Thinker";
  return "Rookie";
}
