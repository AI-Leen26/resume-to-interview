import { EXTRACT } from "@/lib/server/prompts";
import { aiFailure, ask } from "@/lib/server/ask";
import { readRequest } from "@/lib/server/guard";
import { extractIn, extractOut } from "@/lib/schemas";
import { tidyExtract } from "@/lib/tidy";

export const maxDuration = 240;

export async function POST(req: Request) {
  const input = await readRequest(req, extractIn);
  if (!input.ok) return input.res;
  try {
    const raw = await ask(EXTRACT, input.data.text, extractOut);
    return Response.json(tidyExtract(raw, input.data.text), { headers: { "Cache-Control": "no-store" } });
  } catch (e) { return aiFailure(e); }
}
