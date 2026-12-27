import { CV } from "@/lib/server/prompts";
import { aiFailure, ask } from "@/lib/server/ask";
import { readRequest } from "@/lib/server/guard";
import { cvIn, cvOut } from "@/lib/schemas";
import { tidyCv } from "@/lib/tidy";

export const maxDuration = 240;

export async function POST(req: Request) {
  const input = await readRequest(req, cvIn);
  if (!input.ok) return input.res;
  try {
    const raw = await ask(CV, input.data, cvOut);
    return Response.json(tidyCv(raw, input.data.facts, input.data.roles), { headers: { "Cache-Control": "no-store" } });
  } catch (e) { return aiFailure(e); }
}
