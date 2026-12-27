import { INTERVIEW } from "@/lib/server/prompts";
import { aiFailure, ask } from "@/lib/server/ask";
import { readRequest } from "@/lib/server/guard";
import { interviewIn, interviewOut } from "@/lib/schemas";
import { tidyInterview } from "@/lib/tidy";

export const maxDuration = 240;

export async function POST(req: Request) {
  const input = await readRequest(req, interviewIn);
  if (!input.ok) return input.res;
  try {
    const raw = await ask(INTERVIEW, input.data, interviewOut);
    return Response.json(tidyInterview(raw, input.data.facts), { headers: { "Cache-Control": "no-store" } });
  } catch (e) { return aiFailure(e); }
}
