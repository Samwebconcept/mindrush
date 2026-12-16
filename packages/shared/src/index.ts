import { z } from "zod";

export const PuzzleModeSchema = z.enum(["logic", "memory", "math"]);
export type PuzzleMode = z.infer<typeof PuzzleModeSchema>;

export const DifficultySchema = z.enum(["easy", "medium", "hard"]);
export type Difficulty = z.infer<typeof DifficultySchema>;

export const PublicPuzzleSchema = z
  .object({
    id: z.string().uuid(),
    mode: PuzzleModeSchema,
    difficulty: DifficultySchema,
    question: z.string().min(1),
    options: z.array(z.string()).optional(),
    timeLimitSeconds: z.number().int().positive(),
  })
  .strict();
export type PublicPuzzle = z.infer<typeof PublicPuzzleSchema>;

export const PlayerProfileSchema = z.object({
  id: z.string().uuid(),
  username: z.string().min(3).max(24),
  displayName: z.string().min(1).max(40),
  countryCode: z.string().length(2).nullable(),
  totalXp: z.number().int().nonnegative(),
});
export type PlayerProfile = z.infer<typeof PlayerProfileSchema>;
