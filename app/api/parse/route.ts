import { aiParseJob } from "@/lib/aiParse";
import { ipHash, rateLimited } from "@/lib/request";

// POST { text, localTime } -> { source: "ai", spec } or { source: "rules" } when the AI is unavailable.
// The browser falls back to its own keyword rules, so Plan a job always works.
export async function POST(request: Request) {
  if (rateLimited(`parse:${ipHash(request)}`, 30, 60_000)) {
    return Response.json({ source: "rules", reason: "rate limited" }, { status: 429 });
  }
  let body: { text?: unknown; localTime?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ source: "rules", reason: "bad request" }, { status: 400 });
  }
  const text = String(body.text ?? "").trim().slice(0, 400);
  const localTime = String(body.localTime ?? new Date().toISOString()).slice(0, 80);
  if (text.length < 3) return Response.json({ source: "rules", reason: "too short" });

  try {
    const spec = await aiParseJob(text, localTime);
    return Response.json({ source: "ai", spec });
  } catch (e) {
    const message = (e as Error).message || "unknown error";
    console.error("AI parse failed:", message);
    // The gateway's message says why (no credits, model not on the free tier, not signed in). It holds no secrets.
    return Response.json({ source: "rules", reason: "ai unavailable", detail: message.split("\n")[0].slice(0, 240) });
  }
}
