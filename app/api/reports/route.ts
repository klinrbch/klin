import { z } from "zod";
import { gpus, providers } from "@/lib/data";
import { addRunReport, hasDb } from "@/lib/db";
import { ipHash, rateLimited } from "@/lib/request";

const Body = z.object({
  providerId: z.enum(providers.map((p) => p.id) as [string, ...string[]]),
  gpuId: z.enum(gpus.map((g) => g.id) as [string, ...string[]]),
  hours: z.number().positive().max(24 * 365),
  estimated: z.number().positive().max(10_000_000),
  actual: z.number().min(0).max(10_000_000),
  interrupted: z.boolean(),
  startMinutes: z.number().int().min(0).max(60 * 24 * 7).nullable(),
});

// POST a finished run: feeds the provider scores.
export async function POST(req: Request) {
  if (!hasDb) return Response.json({ error: "Reports aren't open yet." }, { status: 503 });
  const ip = ipHash(req);
  if (rateLimited(`report:${ip}`, 5, 60_000)) return Response.json({ error: "Too many reports. Try again in a minute." }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Some fields are missing or out of range." }, { status: 400 });
  const r = parsed.data;
  // Bills far off the estimate are almost always typos or a different job.
  if (r.actual > r.estimated * 20) return Response.json({ error: "That bill is over 20 times the estimate. Check the numbers." }, { status: 400 });
  const ok = await addRunReport({ ...r, ipHash: ip });
  if (!ok) return Response.json({ error: "You've sent the most reports allowed for today." }, { status: 429 });
  return Response.json({ ok: true });
}
