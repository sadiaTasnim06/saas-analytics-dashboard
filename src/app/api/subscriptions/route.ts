import { NextResponse } from "next/server"
import { queryError, requireAdmin, requireUser } from "@/server/api/guard"
import { parseSubscriptionQuery } from "@/server/api/params"
import { listSubscriptions } from "@/server/billing/list-subscriptions"

export async function GET(request: Request) {
  const user = await requireUser()
  if (user instanceof NextResponse) {
    return user
  }

  const denied = requireAdmin(user)
  if (denied) {
    return denied
  }

  const query = parseSubscriptionQuery(new URL(request.url).searchParams)
  if (!query.ok) {
    return queryError(query.error)
  }

  return NextResponse.json(await listSubscriptions(query.value))
}
