import { NextResponse } from "next/server"
import { queryError, requireUser } from "@/server/api/guard"
import { parseMetricScope } from "@/server/api/params"
import { toChartsResponse } from "@/server/api/types"
import { calculateCharts } from "@/server/metrics/charts"
import { loadMetricHistory } from "@/server/metrics/history"

export async function GET(request: Request) {
  const user = await requireUser()
  if (user instanceof NextResponse) {
    return user
  }

  const scope = parseMetricScope(new URL(request.url).searchParams)
  if (!scope.ok) {
    return queryError(scope.error)
  }

  const history = await loadMetricHistory()
  return NextResponse.json(toChartsResponse(calculateCharts(history, scope.value)))
}
