import { NextResponse } from "next/server"
import { queryError, requireAdmin, requireUser } from "@/server/api/guard"
import { parseTransactionQuery } from "@/server/api/params"
import { listTransactions } from "@/server/billing/list-transactions"

export async function GET(request: Request) {
  const user = await requireUser()
  if (user instanceof NextResponse) {
    return user
  }

  const denied = requireAdmin(user)
  if (denied) {
    return denied
  }

  const query = parseTransactionQuery(new URL(request.url).searchParams)
  if (!query.ok) {
    return queryError(query.error)
  }

  return NextResponse.json(await listTransactions(query.value))
}
