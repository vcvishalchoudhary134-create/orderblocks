import type { NextRequest } from "next/server";
import { adminSession } from "@/lib/admin-auth";
import { databaseMb, LIMIT_MB } from "@/lib/housekeeping";
import { usageReport } from "@/lib/usage-limits";

// Free-plan usage for the bars at the top of the admin panel. ?fresh=1 skips the 10-minute cache.
export async function GET(request: NextRequest) {
  if (!(await adminSession())) return Response.json({ error: "Admins only." }, { status: 401 });
  const report = await usageReport(databaseMb, LIMIT_MB, request.nextUrl.searchParams.get("fresh") === "1");
  return Response.json(report, { headers: { "cache-control": "no-store" } });
}
