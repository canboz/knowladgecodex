import "server-only";

import { z } from "zod";

export const AI_REQUEST_TIMEOUT_MS = 60_000;

const environmentSchema = z.object({
  apiKey: z.string().trim().min(1),
  model: z.string().trim().min(1).max(200),
});

// Lazy validation keeps builds and unrelated pages usable before AI is configured.
export function getAiConfig() {
  const result = environmentSchema.safeParse({
    apiKey: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_MODEL,
  });
  return result.success ? result.data : null;
}
