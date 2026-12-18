import { NextResponse } from "next/server"
import { queryError, requireAdmin, requireUser } from "@/server/api/guard"
import { parseMetricScope } from "@/server/api/params"
import { getCustomer } from "@/server/customers/get-customer"

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser()
  if (user instanceof NextResponse) {
    return user
  }

  const denied = requireAdmin(user)
  if (denied) {
    return denied
  }

  const scope = parseMetricScope(new URL(request.url).searchParams)
  if (!scope.ok) {
    return queryError(scope.error)
  }

  const { id } = await context.params
  const customer = await getCustomer(id, scope.value)
  if (!customer) {
    return NextResponse.json({ error: "Customer not found." }, { status: 404 })
  }

  return NextResponse.json(customer)
}
