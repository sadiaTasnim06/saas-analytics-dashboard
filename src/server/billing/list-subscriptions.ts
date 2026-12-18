import type { SortDirection, SubscriptionList, SubscriptionQuery, SubscriptionSort } from "@/server/api/types"
import { getDb } from "@/server/db"

export async function listSubscriptions(input: SubscriptionQuery): Promise<SubscriptionList> {
  const where = subscriptionWhere(input)
  const db = getDb()
  const [total, rows] = await Promise.all([
    db.subscription.count({ where }),
    db.subscription.findMany({
      where,
      orderBy: subscriptionOrder(input.sort, input.direction),
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize,
      select: {
        id: true,
        customerId: true,
        plan: true,
        status: true,
        interval: true,
        mrrCents: true,
        startedAt: true,
        canceledAt: true,
        currentPeriodEnd: true,
        cancelAtPeriodEnd: true,
        customer: { select: { name: true } },
      },
    }),
  ])

  return {
    subscriptions: rows.map((row) => ({
      id: row.id,
      customerId: row.customerId,
      customerName: row.customer.name,
      plan: row.plan,
      status: row.status,
      interval: row.interval,
      mrrCents: row.mrrCents,
      startedAt: row.startedAt.toISOString(),
      canceledAt: row.canceledAt?.toISOString() ?? null,
      currentPeriodEnd: row.currentPeriodEnd.toISOString(),
      cancelAtPeriodEnd: row.cancelAtPeriodEnd,
    })),
    page: input.page,
    pageSize: input.pageSize,
    total,
  }
}

function subscriptionWhere(input: SubscriptionQuery) {
  return {
    startedAt: { lte: input.scope.to },
    plan: input.scope.plan === "ALL" ? undefined : input.scope.plan,
    status: input.status,
    AND: [{ OR: [{ canceledAt: null }, { canceledAt: { gte: input.scope.from } }] }],
    customer: input.search
      ? {
          OR: [
            { name: { contains: input.search, mode: "insensitive" as const } },
            { email: { contains: input.search, mode: "insensitive" as const } },
          ],
        }
      : undefined,
  }
}

function subscriptionOrder(sort: SubscriptionSort, direction: SortDirection) {
  const id = "asc" as const
  if (sort === "customer") {
    return [{ customer: { name: direction } }, { id }]
  }
  if (sort === "plan") {
    return [{ plan: direction }, { id }]
  }
  if (sort === "status") {
    return [{ status: direction }, { id }]
  }
  if (sort === "mrrCents") {
    return [{ mrrCents: direction }, { id }]
  }
  if (sort === "startedAt") {
    return [{ startedAt: direction }, { id }]
  }
  return [{ currentPeriodEnd: direction }, { id }]
}
