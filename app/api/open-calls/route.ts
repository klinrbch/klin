import { randomBytes } from "node:crypto";
import { z } from "zod";
import { gpus } from "@/lib/data";
import { createOpenCall, hasDb, removeOpenCall } from "@/lib/db";
import { ipHash, rateLimited, sha256 } from "@/lib/request";

const clean = (s: string) => s.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
const LINKS = /(https?:\/\/|www\.|\.(com|io|xyz|ru|cn)\b)/i;

const Body = z.object({
  title: z.string().transform(clean).pipe(z.string().min(6).max(90)),
  job: z.string().transform(clean).pipe(z.string().max(300)),
  gpuId: z.enum(gpus.map((g) => g.id) as [string, ...string[]]),
  gpuCount: z.number().int().min(1).max(512),
  maxPrice: z.number().positive().max(100).nullable(),
  days: z.union([z.literal(1), z.literal(3), z.literal(7), z.literal(14)]),
});

export async function POST(req: Request) {
  if (!hasDb) return Response.json({ error: "Open calls aren't open yet." }, { status: 503 });
  const ip = ipHash(req);
  if (rateLimited(`call:${ip}`, 3, 60_000)) return Response.json({ error: "Too many calls. Try again in a minute." }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Give the call a title of at least 6 characters, a GPU and how many you need." }, { status: 400 });
  const c = parsed.data;
  if (LINKS.test(c.title) || LINKS.test(c.job)) return Response.json({ error: "Links aren't allowed in open calls." }, { status: 400 });
  const id = `oc-${randomBytes(5).toString("hex")}`;
  const token = randomBytes(24).toString("hex");
  const ok = await createOpenCall({ ...c, id, ownerHash: sha256(token), ipHash: ip });
  if (!ok) return Response.json({ error: "You've posted the most open calls allowed for today." }, { status: 429 });
  return Response.json({ id, token });
}

// DELETE { id, token }: only the browser that posted a call holds its token.
export async function DELETE(req: Request) {
  if (!hasDb) return Response.json({ error: "Open calls aren't open yet." }, { status: 503 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body.id !== "string" || typeof body.token !== "string") return Response.json({ error: "Missing id or token." }, { status: 400 });
  const ok = await removeOpenCall(body.id, sha256(body.token));
  return ok ? Response.json({ ok: true }) : Response.json({ error: "That call isn't yours or is already gone." }, { status: 403 });
}
