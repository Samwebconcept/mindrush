export type PracticeMode = "logic" | "memory" | "math";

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
  const values = [answer, answer - 2, answer + 3, answer + 6];
  return shuffled(values.map(String), random);
}

function makeLogicQuestion(
  round: number,
  random: () => number,
): PracticeQuestion {
  const pattern = (round - 1) % 3;

  if (pattern === 0) {
    const start = 2 + randomIndex(7, random);
    const step = round + 2;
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
    const first = round + 1;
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
): PracticeQuestion {
  const length = 4 + Math.floor((round - 1) / 2);
  const preview = Array.from(
    { length },
    () => MEMORY_COLORS[randomIndex(MEMORY_COLORS.length, random)],
  );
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
): PracticeQuestion {
  const operation = (round - 1) % 4;
  let prompt: string;
  let answer: number;
  let explanation: string;

  if (operation === 0) {
    const left = 12 + round * 3;
    const right = 5 + round;
    answer = left + right;
    prompt = `${left} + ${right} = ?`;
    explanation = `${left} + ${right} = ${answer}.`;
  } else if (operation === 1) {
    const left = 30 + round * 4;
    const right = 7 + round;
    answer = left - right;
    prompt = `${left} − ${right} = ?`;
    explanation = `${left} − ${right} = ${answer}.`;
  } else if (operation === 2) {
    const left = 3 + round;
    const right = 4 + (round % 3);
    answer = left * right;
    prompt = `${left} × ${right} = ?`;
    explanation = `${left} × ${right} = ${answer}.`;
  } else {
    const quotient = 4 + round;
    const divisor = 2 + (round % 4);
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
): PracticeQuestion[] {
  return Array.from({ length: PRACTICE_ROUNDS }, (_, index) => {
    const round = index + 1;
    if (mode === "logic") return makeLogicQuestion(round, random);
    if (mode === "memory") return makeMemoryQuestion(round, random);
    return makeMathQuestion(round, random);
  });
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
