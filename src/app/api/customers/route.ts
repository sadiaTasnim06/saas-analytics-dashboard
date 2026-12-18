import { NextResponse } from "next/server"
import { queryError, requireAdmin, requireUser } from "@/server/api/guard"
import { parseCustomerQuery } from "@/server/api/params"
import { listCustomers } from "@/server/customers/list-customers"

export async function GET(request: Request) {
  const user = await requireUser()
  if (user instanceof NextResponse) {
    return user
  }

  const denied = requireAdmin(user)
  if (denied) {
    return denied
  }

  const query = parseCustomerQuery(new URL(request.url).searchParams)
  if (!query.ok) {
    return queryError(query.error)
  }

  return NextResponse.json(await listCustomers(query.value))
}
