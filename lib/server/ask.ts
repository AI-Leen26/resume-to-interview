import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";
import { ai } from "../config/ai";
import { fail } from "./guard";

class NoUsableAnswer extends Error {}

/** One AI call that returns data matching the schema, or throws. */
export async function ask<S extends z.ZodType>(system: string, material: unknown, schema: S): Promise<z.infer<S>> {
  const client = new Anthropic({ timeout: ai.timeoutMs, maxRetries: 1, logLevel: "off" });
  // Stops submitted text from closing the <material> tag early.
  const text = (typeof material === "string" ? material : JSON.stringify(material, null, 1))
    .replace(/<(\/?)material/gi, "‹$1material");
  const started = Date.now();
  const response = await client.messages.parse({
    model: ai.model,
    max_tokens: ai.maxTokens,
    system,
    messages: [{ role: "user", content: `<material>\n${text}\n</material>` }],
    output_config: { effort: ai.effort, format: zodOutputFormat(schema) },
  });
  // Size, time and outcome only, to track cost. Never any content.
  console.info(`AI call: in ${response.usage.input_tokens}, out ${response.usage.output_tokens}, ${Math.round((Date.now() - started) / 1000)}s, ${response.stop_reason}`);
  if (response.stop_reason !== "end_turn" || !response.parsed_output) {
    throw new NoUsableAnswer(String(response.stop_reason));
  }
  return response.parsed_output as z.infer<S>;
}

/** Turns any failure into a plain message. Logs the type of error only, never content. */
export function aiFailure(error: unknown): Response {
  const status = error instanceof Anthropic.APIError ? error.status : undefined;
  console.error("AI call failed:", error instanceof Error ? error.constructor.name : "unknown", status ?? "");
  if (!process.env.ANTHROPIC_API_KEY || error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
    return fail(503, "setup", "The AI service is not connected yet. The site owner needs to check ANTHROPIC_API_KEY.");
  }
  if (error instanceof Anthropic.RateLimitError || status === 529) {
    return fail(503, "busy", "The AI service is busy. Your work is safe. Please try again in a minute.");
  }
  if (error instanceof Anthropic.APIConnectionTimeoutError) {
    return fail(504, "slow", "That took longer than expected. Your work is safe. Please try again.");
  }
  return fail(502, "ai", "We could not finish that step. Your work is safe. Please try again.");
}
