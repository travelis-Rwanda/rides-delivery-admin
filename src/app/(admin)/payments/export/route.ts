import type { NextRequest } from "next/server";

import { getAdmin } from "@/lib/auth";
import { exportPayments } from "@/lib/data/api";
import { parsePaymentFilter } from "@/lib/payments";

// Downloads the payments the list is showing, as a CSV file. Signed-out visitors
// and roles without permission get a plain refusal, never any data.
export async function GET(request: NextRequest) {
  if (!(await getAdmin()))
    return new Response("Sign in first.", { status: 401 });

  const filter = parsePaymentFilter(
    Object.fromEntries(request.nextUrl.searchParams.entries()),
  );
  const result = await exportPayments(filter);
  if (!result.ok) return new Response(result.error, { status: 403 });

  const day = new Date().toISOString().slice(0, 10);
  return new Response(result.csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="rides-payments-${day}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
