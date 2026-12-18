import type { SortDirection, TransactionList, TransactionListItem, TransactionQuery, TransactionSort } from "@/server/api/types"
import { getDb } from "@/server/db"
import { loadMetricHistory } from "@/server/metrics/history"
import { groupEvents, planAtTime } from "@/server/metrics/replay"

export async function listTransactions(input: TransactionQuery): Promise<TransactionList> {
  const db = getDb()
  const [rows, history] = await Promise.all([
    db.transaction.findMany({
      where: {
        occurredAt: { gte: input.scope.from, lte: input.scope.to },
        status: input.status,
        customer: input.search
          ? {
              OR: [
                { name: { contains: input.search, mode: "insensitive" as const } },
                { email: { contains: input.search, mode: "insensitive" as const } },
              ],
            }
          : undefined,
      },
      select: {
        id: true,
        customerId: true,
        subscriptionId: true,
        amountCents: true,
        status: true,
        occurredAt: true,
        customer: { select: { name: true } },
      },
    }),
    loadMetricHistory(),
  ])

  const grouped = groupEvents(history.events)
  const matched = rows.flatMap((row) => {
    const plan = planAtTime(grouped.get(row.subscriptionId) ?? [], row.occurredAt.getTime())
    if (input.scope.plan !== "ALL" && plan !== input.scope.plan) {
      return []
    }
    return [
      {
        id: row.id,
        customerId: row.customerId,
        customerName: row.customer.name,
        subscriptionId: row.subscriptionId,
        plan,
        amountCents: row.amountCents,
        status: row.status,
        occurredAt: row.occurredAt.toISOString(),
        occurredAtTime: row.occurredAt.getTime(),
      },
    ]
  })

  matched.sort((left, right) => compareTransactions(left, right, input.sort, input.direction))
  const start = (input.page - 1) * input.pageSize

  return {
    transactions: matched.slice(start, start + input.pageSize).map((row) => ({
      id: row.id,
      customerId: row.customerId,
      customerName: row.customerName,
      subscriptionId: row.subscriptionId,
      plan: row.plan,
      amountCents: row.amountCents,
      status: row.status,
      occurredAt: row.occurredAt,
    })),
    page: input.page,
    pageSize: input.pageSize,
    total: matched.length,
  }
}

type SortableTransaction = TransactionListItem & { occurredAtTime: number }

function compareTransactions(
  left: SortableTransaction,
  right: SortableTransaction,
  sort: TransactionSort,
  direction: SortDirection,
) {
  const sign = direction === "asc" ? 1 : -1
  const compared = primaryCompare(left, right, sort) * sign
  return compared || left.id.localeCompare(right.id)
}

function primaryCompare(left: SortableTransaction, right: SortableTransaction, sort: TransactionSort) {
  if (sort === "amountCents") {
    return left.amountCents - right.amountCents
  }
  if (sort === "status") {
    return left.status.localeCompare(right.status)
  }
  if (sort === "customer") {
    return left.customerName.localeCompare(right.customerName)
  }
  return left.occurredAtTime - right.occurredAtTime
}
