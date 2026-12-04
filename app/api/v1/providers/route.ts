import { providers } from "@/lib/data";

// GET /api/v1/providers
export async function GET() {
  return Response.json({ sample: true, providers });
}
