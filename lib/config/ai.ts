/** The AI model and its settings. Change the model name here only. */
export const ai = {
  model: "claude-sonnet-5-6",
  effort: "medium",
  maxTokens: 16000,
  timeoutMs: 110_000,
} as const;

export const limits = {
  fileBytes: 4 * 1024 * 1024,
  cvChars: 40_000,
  jobChars: 20_000,
  requestChars: 120_000,
  questions: 8,
} as const;
