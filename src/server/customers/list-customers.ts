import type { CustomerList, CustomerQuery, CustomerSort, SortDirection } from "@/server/api/types"
import { getDb } from "@/server/db"
import { loadMetricHistory } from "@/server/metrics/history"
import { atRiskCustomerIds } from "@/server/metrics/operations"

export async function listCustomers(input: CustomerQuery): Promise<CustomerList> {
  const history = await loadMetricHistory()
  const atRisk = new Set(atRiskCustomerIds(history, input.scope))
  const where = customerWhere(input, atRisk)
  const db = getDb()
  const [total, rows] = await Promise.all([
    db.customer.count({ where }),
    db.customer.findMany({
      where,
      orderBy: customerOrder(input.sort, input.direction),
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize,
      select: {
        id: true,
        name: true,
        email: true,
        company: true,
        country: true,
        status: true,
        signedUpAt: true,
        subscriptions: {
          orderBy: { startedAt: "desc" },
          take: 1,
          select: { plan: true },
        },
      },
    }),
  ])

  return {
    customers: rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      company: row.company,
      country: row.country,
      status: row.status,
      plan: row.subscriptions[0]?.plan ?? null,
      signedUpAt: row.signedUpAt.toISOString(),
      atRisk: atRisk.has(row.id),
    })),
    page: input.page,
    pageSize: input.pageSize,
    total,
  }
}

function customerWhere(input: CustomerQuery, atRisk: Set<string>) {
  return {
    status: input.status,
    subscriptions: input.scope.plan === "ALL" ? undefined : { some: { plan: input.scope.plan } },
    OR: input.search
      ? [
          { name: { contains: input.search, mode: "insensitive" as const } },
          { email: { contains: input.search, mode: "insensitive" as const } },
          { company: { contains: input.search, mode: "insensitive" as const } },
        ]
      : undefined,
    id: idFilter(input.atRisk, [...atRisk]),
  }
}

function idFilter(atRisk: boolean | undefined, ids: string[]) {
  if (atRisk === true) {
    return { in: ids }
  }
  if (atRisk === false) {
    return { notIn: ids }
  }
  return undefined
}

function customerOrder(sort: CustomerSort, direction: SortDirection) {
  const id = "asc" as const
  if (sort === "email") {
    return [{ email: direction }, { id }]
  }
  if (sort === "company") {
    return [{ company: direction }, { id }]
  }
  if (sort === "status") {
    return [{ status: direction }, { id }]
  }
  if (sort === "signedUpAt") {
    return [{ signedUpAt: direction }, { id }]
  }
  return [{ name: direction }, { id }]
}
