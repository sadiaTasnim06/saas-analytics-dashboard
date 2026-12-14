import type {
  MetricEvent,
  MetricHistory,
  MetricScope,
  MetricTransaction,
  OverviewMetrics,
  Plan,
  PlanFilter,
} from "./types"

type SubscriptionState = {
  subscriptionId: string
  customerId: string
  plan: Plan
  mrrCents: number
  active: boolean
}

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

function netCollected(
  transactions: MetricTransaction[],
  eventsBySubscription: Map<string, MetricEvent[]>,
  from: number,
  to: number,
  includeEnd: boolean,
  plan: PlanFilter,
) {
  let net = 0

  for (const transaction of transactions) {
    const time = transaction.occurredAt.getTime()
    const inside =
      time >= from && (includeEnd ? time <= to : time < to)
    if (!inside || transaction.status === "FAILED") {
      continue
    }

    const latest = latestEvent(eventsBySubscription.get(transaction.subscriptionId) ?? [], time)
    if (!latest || !planMatches(latest.plan, plan)) {
      continue
    }

    net += transaction.status === "SUCCEEDED" ? transaction.amountCents : -transaction.amountCents
  }

  return net
}

function groupEvents(events: MetricEvent[]) {
  const grouped = new Map<string, MetricEvent[]>()

  for (const event of events) {
    const list = grouped.get(event.subscriptionId)
    if (list) {
      list.push(event)
    } else {
      grouped.set(event.subscriptionId, [event])
    }
  }

  for (const list of grouped.values()) {
    list.sort((left, right) => left.occurredAt.getTime() - right.occurredAt.getTime())
  }

  return grouped
}

function snapshot(grouped: Map<string, MetricEvent[]>, at: number) {
  const states: SubscriptionState[] = []

  for (const events of grouped.values()) {
    const latest = latestEvent(events, at)
    if (!latest) {
      continue
    }
    states.push({
      subscriptionId: latest.subscriptionId,
      customerId: latest.customerId,
      plan: latest.plan,
      mrrCents: latest.mrrCents,
      active: latest.mrrCents > 0,
    })
  }

  return states
}

function latestEvent(events: MetricEvent[], at: number) {
  let latest: MetricEvent | null = null

  for (const event of events) {
    if (event.occurredAt.getTime() > at) {
      break
    }
    latest = event
  }

  return latest
}

function planMatches(plan: Plan, filter: PlanFilter) {
  return filter === "ALL" || plan === filter
}
