import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import type { z } from "zod";
import { limits } from "../config/ai";

export const fail = (status: number, code: string, message: string) =>
  Response.json({ error: { code, message } }, { status, headers: { "Cache-Control": "no-store" } });

const hash = (s: string) => createHash("sha256").update(s).digest();

/** Every AI request passes through here first. Nothing submitted is ever logged. */
export async function readRequest<S extends z.ZodType>(req: Request, schema: S):
  Promise<{ ok: true; data: z.infer<S> } | { ok: false; res: Response }> {
  const expected = process.env.INVITE_CODE?.trim();
  if (!expected) return { ok: false, res: fail(503, "setup", "This test site has not been set up yet. INVITE_CODE is missing.") };

  let given = "";
  try { given = decodeURIComponent(req.headers.get("x-invite-code") ?? "").trim(); } catch { /* treated as wrong */ }
  if (!given || !timingSafeEqual(hash(given), hash(expected))) {
    return { ok: false, res: fail(401, "invite", "Your invite link is missing or no longer valid. Please open the link you were sent again.") };
  }

  if (Number(req.headers.get("content-length") ?? 0) > limits.requestChars * 4) {
    return { ok: false, res: fail(413, "size", "That is too much text to process in one go.") };
  }
  const body = await req.text();
  if (body.length > limits.requestChars) return { ok: false, res: fail(413, "size", "That is too much text to process in one go.") };
  let json: unknown;
  try { json = JSON.parse(body); } catch { return { ok: false, res: fail(400, "request", "Something in that request was not readable.") }; }
  const parsed = schema.safeParse(json);
  if (!parsed.success) return { ok: false, res: fail(400, "request", "Something in that request was missing or too long.") };
  return { ok: true, data: parsed.data };
}
