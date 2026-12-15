import { groupEvents, netCollected, planMatches, snapshot, type SubscriptionState } from "./replay"
import type { MetricEvent, MetricHistory, MetricScope, OverviewMetrics, PlanFilter } from "./types"

export function calculateOverview(
  history: MetricHistory,
  scope: MetricScope,
): OverviewMetrics {
  const eventsBySubscription = groupEvents(history.events)
  const atTo = snapshot(eventsBySubscription, scope.to.getTime())
  const atFrom = snapshot(eventsBySubscription, scope.from.getTime())
  const activeAtTo = atTo.filter(
    (state) => state.active && planMatches(state.plan, scope.plan),
  )
  const activeAtFrom = atFrom.filter(
    (state) => state.active && planMatches(state.plan, scope.plan),
  )

  const mrrCents = activeAtTo.reduce((total, state) => total + state.mrrCents, 0)
  const activeUsers = new Set(activeAtTo.map((state) => state.customerId)).size
  const churnRate = churnRateFor(history.events, activeAtFrom, atTo, scope)
  const currentNet = netCollected(
    history.transactions,
    eventsBySubscription,
    scope.from.getTime(),
    scope.to.getTime(),
    true,
    scope.plan,
  )
  // Same length as the current window, and it ends at `from`, so a payment at `from` is counted once.
  const previousFrom = scope.from.getTime() - (scope.to.getTime() - scope.from.getTime())
  const previousNet = netCollected(
    history.transactions,
    eventsBySubscription,
    previousFrom,
    scope.from.getTime(),
    false,
    scope.plan,
  )

  return {
    mrrCents,
    arrCents: mrrCents * 12,
    activeUsers,
    subscriptions: activeAtTo.length,
    churnRate,
    revenueGrowth: previousNet === 0 ? null : (currentNet - previousNet) / previousNet,
    arpuCents: activeUsers === 0 ? null : mrrCents / activeUsers,
    nrr: netRevenueRetention(atFrom, atTo, scope.plan),
  }
}

function churnRateFor(
  events: MetricEvent[],
  activeAtFrom: SubscriptionState[],
  atTo: SubscriptionState[],
  scope: MetricScope,
) {
  if (activeAtFrom.length === 0) {
    return null
  }

  const canceledInWindow = new Set(
    events
      .filter(
        (event) =>
          event.type === "CANCELED" &&
          event.occurredAt.getTime() >= scope.from.getTime() &&
          event.occurredAt.getTime() <= scope.to.getTime(),
      )
      .map((event) => event.subscriptionId),
  )
  const inactiveAtTo = new Set(
    atTo.filter((state) => !state.active).map((state) => state.subscriptionId),
  )
  const churned = activeAtFrom.filter(
    (state) =>
      canceledInWindow.has(state.subscriptionId) &&
      inactiveAtTo.has(state.subscriptionId),
  ).length

  return churned / activeAtFrom.length
}

function netRevenueRetention(
  atFrom: SubscriptionState[],
  atTo: SubscriptionState[],
  plan: PlanFilter,
) {
  const startingMrr = new Map<string, number>()

  for (const state of atFrom) {
    if (!state.active || !planMatches(state.plan, plan)) {
      continue
    }
    startingMrr.set(
      state.customerId,
      (startingMrr.get(state.customerId) ?? 0) + state.mrrCents,
    )
  }

  const startingTotal = [...startingMrr.values()].reduce((total, mrr) => total + mrr, 0)
  if (startingTotal === 0) {
    return null
  }

  const endingMrr = new Map<string, number>()
  for (const state of atTo) {
    if (!state.active || !planMatches(state.plan, plan) || !startingMrr.has(state.customerId)) {
      continue
    }
    endingMrr.set(state.customerId, (endingMrr.get(state.customerId) ?? 0) + state.mrrCents)
  }

  const endingTotal = [...endingMrr.values()].reduce((total, mrr) => total + mrr, 0)
  return endingTotal / startingTotal
}
