import { providers } from "@/lib/data";
import { providerStats } from "@/lib/db";

// GET /api/v1/providers
export async function GET() {
  const stats = await providerStats().catch(() => ({}) as Awaited<ReturnType<typeof providerStats>>);
  return Response.json(
    { providers: providers.map((p) => ({ ...p, runReports: stats[p.id] ?? null })) },
    { headers: { "cache-control": "public, s-maxage=300, stale-while-revalidate=600" } },
  );
}
