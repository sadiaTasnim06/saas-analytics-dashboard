import { getDb } from "@/server/db"
import type { MetricHistory } from "./types"

export async function loadMetricHistory(): Promise<MetricHistory> {
  const db = getDb()
  const [customers, subscriptions, events, transactions] = await Promise.all([
    db.customer.findMany({
      select: {
        id: true,
        signedUpAt: true,
        trialStartedAt: true,
        activatedAt: true,
      },
    }),
    db.subscription.findMany({
      select: {
        id: true,
        customerId: true,
        currentPeriodEnd: true,
        cancelAtPeriodEnd: true,
      },
    }),
    db.subscriptionEvent.findMany({
      select: {
        subscriptionId: true,
        customerId: true,
        type: true,
        plan: true,
        mrrCents: true,
        occurredAt: true,
      },
    }),
    db.transaction.findMany({
      select: {
        subscriptionId: true,
        customerId: true,
        amountCents: true,
        status: true,
        occurredAt: true,
      },
    }),
  ])

  return { customers, subscriptions, events, transactions }
}
