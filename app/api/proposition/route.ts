import { PROPOSITION } from "@/lib/server/prompts";
import { aiFailure, ask } from "@/lib/server/ask";
import { readRequest } from "@/lib/server/guard";
import { propositionIn, propositionOut } from "@/lib/schemas";
import { tidyProposition } from "@/lib/tidy";

export const maxDuration = 240;

export async function POST(req: Request) {
  const input = await readRequest(req, propositionIn);
  if (!input.ok) return input.res;
  const { roles, facts, previousHeadline } = input.data;
  try {
    const raw = await ask(PROPOSITION, {
      roles, facts,
      ...(previousHeadline ? { rejectedHeadline: previousHeadline, note: "The candidate asked for a different angle from rejectedHeadline." } : {}),
    }, propositionOut);
    return Response.json(tidyProposition(raw, facts), { headers: { "Cache-Control": "no-store" } });
  } catch (e) { return aiFailure(e); }
}
