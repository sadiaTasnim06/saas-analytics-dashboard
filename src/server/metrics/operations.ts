import { groupEvents, planMatches, snapshot } from "./replay"
import type { MetricEvent, MetricHistory, MetricScope, OperationalMetrics } from "./types"

export function calculateOperations(
  history: MetricHistory,
  scope: MetricScope,
): OperationalMetrics {
  const eventsBySubscription = groupEvents(history.events)
  const charges = history.transactions.filter((transaction) => {
    if (!inRange(transaction.occurredAt.getTime(), scope)) {
      return false
    }
    const plan = planAt(eventsBySubscription, transaction.subscriptionId, transaction.occurredAt.getTime())
    return plan !== null && planMatches(plan, scope.plan)
  })
  const succeeded = charges.filter((transaction) => transaction.status === "SUCCEEDED")
  const failed = charges.filter((transaction) => transaction.status === "FAILED")
  const succeededAmount = totalAmount(succeeded)
  const refundedAmount = totalAmount(charges.filter((transaction) => transaction.status === "REFUNDED"))
  const attempted = succeeded.length + failed.length

  return {
    failedPayments: {
      count: failed.length,
      amountCents: totalAmount(failed),
    },
    paymentSuccessRate: attempted === 0 ? null : succeeded.length / attempted,
    upcomingRenewals: upcomingRenewals(history, eventsBySubscription, scope),
    atRiskCustomers: atRiskCustomerIds(history, scope).length,
    refundRate: succeededAmount === 0 ? null : refundedAmount / succeededAmount,
  }
}

export function atRiskCustomerIds(history: MetricHistory, scope: MetricScope) {
  const eventsBySubscription = groupEvents(history.events)
  const ids = new Set<string>()

  for (const transaction of history.transactions) {
    if (transaction.status !== "FAILED" || !inRange(transaction.occurredAt.getTime(), scope)) {
      continue
    }
    const plan = planAt(eventsBySubscription, transaction.subscriptionId, transaction.occurredAt.getTime())
    if (plan && planMatches(plan, scope.plan)) {
      ids.add(transaction.customerId)
    }
  }

  for (const events of eventsBySubscription.values()) {
    let previous: MetricEvent | null = null
    for (const event of events) {
      const leftThisPlan = previous !== null && planMatches(previous.plan, scope.plan)
      const movedToThisPlan = planMatches(event.plan, scope.plan)
      if (
        event.type === "DOWNGRADED" &&
        inRange(event.occurredAt.getTime(), scope) &&
        (leftThisPlan || movedToThisPlan)
      ) {
        ids.add(event.customerId)
      }
      previous = event
    }
  }

  const activeAtTo = new Map(
    snapshot(eventsBySubscription, scope.to.getTime())
      .filter((state) => state.active)
      .map((state) => [state.subscriptionId, state]),
  )
  for (const subscription of history.subscriptions) {
    const state = activeAtTo.get(subscription.id)
    if (
      subscription.cancelAtPeriodEnd &&
      state &&
      planMatches(state.plan, scope.plan) &&
      inRange(subscription.currentPeriodEnd.getTime(), scope)
    ) {
      ids.add(subscription.customerId)
    }
  }

  return [...ids].sort()
}

function upcomingRenewals(
  history: MetricHistory,
  eventsBySubscription: Map<string, MetricEvent[]>,
  scope: MetricScope,
) {
  const activeAtTo = new Map(
    snapshot(eventsBySubscription, scope.to.getTime())
      .filter((state) => state.active)
      .map((state) => [state.subscriptionId, state]),
  )

  return history.subscriptions.filter((subscription) => {
    const state = activeAtTo.get(subscription.id)
    return (
      state !== undefined &&
      planMatches(state.plan, scope.plan) &&
      inRange(subscription.currentPeriodEnd.getTime(), scope)
    )
  }).length
}

function planAt(
  eventsBySubscription: Map<string, MetricEvent[]>,
  subscriptionId: string,
  at: number,
) {
  const state = snapshot(eventsBySubscription, at).find(
    (item) => item.subscriptionId === subscriptionId,
  )
  return state?.plan ?? null
}

function totalAmount(transactions: { amountCents: number }[]) {
  return transactions.reduce((total, transaction) => total + transaction.amountCents, 0)
}

function inRange(time: number, scope: MetricScope) {
  return time >= scope.from.getTime() && time <= scope.to.getTime()
}
