import type { CustomerProfile } from "@/server/api/types"
import { getDb } from "@/server/db"
import { loadMetricHistory } from "@/server/metrics/history"
import { atRiskCustomerIds } from "@/server/metrics/operations"
import { groupEvents, planAtTime } from "@/server/metrics/replay"
import type { MetricScope } from "@/server/metrics/types"

export async function getCustomer(id: string, scope: MetricScope): Promise<CustomerProfile | null> {
  const db = getDb()
  const [customer, history] = await Promise.all([
    db.customer.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        company: true,
        country: true,
        status: true,
        signedUpAt: true,
        trialStartedAt: true,
        activatedAt: true,
        subscriptions: {
          orderBy: { startedAt: "desc" },
          select: {
            id: true,
            plan: true,
            status: true,
            interval: true,
            mrrCents: true,
            startedAt: true,
            canceledAt: true,
            currentPeriodEnd: true,
            cancelAtPeriodEnd: true,
          },
        },
        transactions: {
          orderBy: { occurredAt: "desc" },
          select: {
            id: true,
            subscriptionId: true,
            amountCents: true,
            status: true,
            occurredAt: true,
          },
        },
      },
    }),
    loadMetricHistory(),
  ])

  if (!customer) {
    return null
  }

  const grouped = groupEvents(history.events)
  const atRisk = new Set(atRiskCustomerIds(history, scope))

  return {
    id: customer.id,
    name: customer.name,
    email: customer.email,
    company: customer.company,
    country: customer.country,
    status: customer.status,
    plan: customer.subscriptions[0]?.plan ?? null,
    signedUpAt: customer.signedUpAt.toISOString(),
    trialStartedAt: customer.trialStartedAt?.toISOString() ?? null,
    activatedAt: customer.activatedAt?.toISOString() ?? null,
    atRisk: atRisk.has(customer.id),
    subscriptions: customer.subscriptions.map((subscription) => ({
      id: subscription.id,
      customerId: customer.id,
      customerName: customer.name,
      plan: subscription.plan,
      status: subscription.status,
      interval: subscription.interval,
      mrrCents: subscription.mrrCents,
      startedAt: subscription.startedAt.toISOString(),
      canceledAt: subscription.canceledAt?.toISOString() ?? null,
      currentPeriodEnd: subscription.currentPeriodEnd.toISOString(),
      cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
    })),
    transactions: customer.transactions.map((transaction) => ({
      id: transaction.id,
      customerId: customer.id,
      customerName: customer.name,
      subscriptionId: transaction.subscriptionId,
      plan: planAtTime(grouped.get(transaction.subscriptionId) ?? [], transaction.occurredAt.getTime()),
      amountCents: transaction.amountCents,
      status: transaction.status,
      occurredAt: transaction.occurredAt.toISOString(),
    })),
  }
}
