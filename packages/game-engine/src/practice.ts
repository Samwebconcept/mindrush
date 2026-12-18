export type PracticeMode = "logic" | "memory" | "math";
export type GameMode = PracticeMode | "daily";
export type PracticeDifficulty = "easy" | "medium" | "hard";

export interface PracticeQuestion {
  id: string;
  mode: PracticeMode;
  prompt: string;
  options: string[];
  answer: string;
  explanation: string;
  preview?: string[];
}

export const PRACTICE_ROUNDS = 5;
export const QUESTION_TIME_SECONDS = 20;
export const MEMORY_REVEAL_MS = 2_500;
export const PRACTICE_DIFFICULTIES: PracticeDifficulty[] = [
  "easy",
  "medium",
  "hard",
];

const DIFFICULTY_SETTINGS: Record<
  PracticeDifficulty,
  { timeLimitSeconds: number; memoryStartLength: number; memoryGrowth: number }
> = {
  easy: { timeLimitSeconds: 30, memoryStartLength: 3, memoryGrowth: 0 },
  medium: { timeLimitSeconds: 20, memoryStartLength: 4, memoryGrowth: 1 },
  hard: { timeLimitSeconds: 15, memoryStartLength: 5, memoryGrowth: 1 },
};

function randomIndex(length: number, random: () => number): number {
  return Math.min(length - 1, Math.max(0, Math.floor(random() * length)));
}

function shuffled<T>(items: T[], random: () => number): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = randomIndex(index + 1, random);
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function numericOptions(answer: number, random: () => number): string[] {
  const distractors = [-7, -4, -2, 2, 3, 5, 8, 11]
    .map((offset) => answer + offset)
    .filter((value) => value >= 0 && value !== answer);
  const uniqueDistractors = [...new Set(distractors)];

  while (uniqueDistractors.length < 3) {
    const candidate = answer + uniqueDistractors.length + 1;
    if (!uniqueDistractors.includes(candidate) && candidate !== answer) {
      uniqueDistractors.push(candidate);
    }
  }

  return shuffled(
    [answer, ...shuffled(uniqueDistractors, random).slice(0, 3)].map(String),
    random,
  );
}

function makeLogicQuestion(
  round: number,
  random: () => number,
  difficulty: PracticeDifficulty,
): PracticeQuestion {
  const pattern = randomIndex(difficulty === "easy" ? 3 : 4, random);

  if (pattern === 0) {
    const start = 2 + randomIndex(7, random);
    const step = 2 + randomIndex(round + 2, random);
    const answer = start + step * 3;
    return {
      id: `logic-${round}`,
      mode: "logic",
      prompt: `${start}, ${start + step}, ${start + step * 2}, ?`,
      options: numericOptions(answer, random),
      answer: String(answer),
      explanation: `The sequence increases by ${step} each time.`,
    };
  }

  if (pattern === 1) {
    const first = 2 + randomIndex(7 + round, random);
    const second = first + 1;
    const third = second + 1;
    const answer = (third + 1) ** 2;
    return {
      id: `logic-${round}`,
      mode: "logic",
      prompt: `${first ** 2}, ${second ** 2}, ${third ** 2}, ?`,
      options: numericOptions(answer, random),
      answer: String(answer),
      explanation: "These are consecutive square numbers.",
    };
  }

  if (pattern === 2) {
    const first = 2 + randomIndex(5, random);
    const multiplier = 2 + randomIndex(difficulty === "hard" ? 4 : 3, random);
    const second = first * multiplier;
    const third = second * multiplier;
    const fourth = third * multiplier;
    const answer = fourth * multiplier;
    return {
      id: `logic-${round}`,
      mode: "logic",
      prompt: `${first}, ${second}, ${third}, ${fourth}, ?`,
      options: numericOptions(answer, random),
      answer: String(answer),
      explanation: `Each number is multiplied by ${multiplier}.`,
    };
  }

  const first = 2 + randomIndex(5, random);
  const second = 3 + randomIndex(5, random);
  const third = first + second;
  const fourth = second + third;
  const answer = third + fourth;
  return {
    id: `logic-${round}`,
    mode: "logic",
    prompt: `${first}, ${second}, ${third}, ${fourth}, ?`,
    options: numericOptions(answer, random),
    answer: String(answer),
    explanation: "Each number is the sum of the two before it.",
  };
}

const MEMORY_COLORS = ["blue", "purple", "cyan", "orange", "green", "pink"];

function makeMemoryQuestion(
  round: number,
  random: () => number,
  difficulty: PracticeDifficulty,
): PracticeQuestion {
  const { memoryStartLength, memoryGrowth } = DIFFICULTY_SETTINGS[difficulty];
  const length = memoryStartLength + Math.floor((round - 1) / 2) * memoryGrowth;
  const preview = Array.from(
    { length },
    () => MEMORY_COLORS[randomIndex(MEMORY_COLORS.length, random)],
  );
  if (new Set(preview).size === 1 && preview.length > 1) {
    preview[preview.length - 1] =
      MEMORY_COLORS[
        (MEMORY_COLORS.indexOf(preview[0]) + 1) % MEMORY_COLORS.length
      ];
  }
  const answer = preview.join("|");
  const options = [answer];

  for (let index = 0; index < 3; index += 1) {
    const variation = [...preview];
    const position = index % length;
    const colorIndex = MEMORY_COLORS.indexOf(variation[position]);
    variation[position] =
      MEMORY_COLORS[(colorIndex + index + 1) % MEMORY_COLORS.length];
    options.push(variation.join("|"));
  }

  return {
    id: `memory-${round}`,
    mode: "memory",
    prompt: "Memorize the colors, then choose the sequence you saw.",
    options: shuffled(options, random),
    answer,
    explanation: `The sequence had ${length} colors.`,
    preview,
  };
}

function makeMathQuestion(
  round: number,
  random: () => number,
  difficulty: PracticeDifficulty,
): PracticeQuestion {
  const operation = (round - 1) % 4;
  const range = difficulty === "easy" ? 9 : difficulty === "medium" ? 20 : 60;
  let prompt: string;
  let answer: number;
  let explanation: string;

  if (operation === 0) {
    const left = 5 + randomIndex(range, random) + round;
    const right = 2 + randomIndex(Math.max(4, Math.floor(range / 2)), random);
    answer = left + right;
    prompt = `${left} + ${right} = ?`;
    explanation = `${left} + ${right} = ${answer}.`;
  } else if (operation === 1) {
    const right = 2 + randomIndex(Math.max(4, Math.floor(range / 2)), random);
    const left = right + 5 + randomIndex(range, random);
    answer = left - right;
    prompt = `${left} − ${right} = ?`;
    explanation = `${left} − ${right} = ${answer}.`;
  } else if (operation === 2) {
    const left = 2 + randomIndex(Math.max(5, Math.floor(range / 3)), random);
    const right = 2 + randomIndex(Math.max(5, Math.floor(range / 4)), random);
    answer = left * right;
    prompt = `${left} × ${right} = ?`;
    explanation = `${left} × ${right} = ${answer}.`;
  } else {
    const quotient =
      2 + randomIndex(Math.max(5, Math.floor(range / 3)), random);
    const divisor = 2 + randomIndex(8, random);
    const dividend = quotient * divisor;
    answer = quotient;
    prompt = `${dividend} ÷ ${divisor} = ?`;
    explanation = `${dividend} ÷ ${divisor} = ${answer}.`;
  }

  return {
    id: `math-${round}`,
    mode: "math",
    prompt,
    options: numericOptions(answer, random),
    answer: String(answer),
    explanation,
  };
}

export function createPracticeQuestions(
  mode: PracticeMode,
  random: () => number = Math.random,
  difficulty: PracticeDifficulty = "medium",
): PracticeQuestion[] {
  return Array.from({ length: PRACTICE_ROUNDS }, (_, index) => {
    const round = index + 1;
    if (mode === "logic") return makeLogicQuestion(round, random, difficulty);
    if (mode === "memory") {
      return makeMemoryQuestion(round, random, difficulty);
    }
    return makeMathQuestion(round, random, difficulty);
  });
}

function dateSeed(date: string): number {
  let seed = 2166136261;
  for (const character of date) {
    seed ^= character.charCodeAt(0);
    seed = Math.imul(seed, 16777619);
  }
  return seed >>> 0;
}

function seededRandom(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4_294_967_296;
  };
}

export function createDailyQuestions(
  utcDate = new Date().toISOString().slice(0, 10),
): PracticeQuestion[] {
  const date = new Date(`${utcDate}T00:00:00.000Z`);
  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== utcDate
  ) {
    throw new Error(
      "Daily challenge date must be a valid UTC YYYY-MM-DD date.",
    );
  }

  const random = seededRandom(dateSeed(utcDate));
  const modes: PracticeMode[] = ["logic", "memory", "math", "logic", "memory"];
  return modes.map((mode, index) => {
    const round = index + 1;
    const question =
      mode === "logic"
        ? makeLogicQuestion(round, random, "medium")
        : mode === "memory"
          ? makeMemoryQuestion(round, random, "medium")
          : makeMathQuestion(round, random, "medium");
    return { ...question, id: `daily-${utcDate}-${mode}-${round}` };
  });
}

export function timeLimitForDifficulty(difficulty: PracticeDifficulty): number {
  return DIFFICULTY_SETTINGS[difficulty].timeLimitSeconds;
}

export function calculateAnswerPoints(
  isCorrect: boolean,
  secondsRemaining: number,
): number {
  if (!isCorrect) return 0;
  const remaining = Math.min(
    QUESTION_TIME_SECONDS,
    Math.max(0, secondsRemaining),
  );
  const speedBonus = Math.floor((remaining / QUESTION_TIME_SECONDS) * 30);
  return 100 + speedBonus;
}

export function calculateAccuracy(correct: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((correct / total) * 100);
}
