import type {
  MetricEvent,
  MetricTransaction,
  Plan,
  PlanFilter,
} from "./types"

export type SubscriptionState = {
  subscriptionId: string
  customerId: string
  plan: Plan
  mrrCents: number
  active: boolean
}

export function groupEvents(events: MetricEvent[]) {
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

export function snapshot(grouped: Map<string, MetricEvent[]>, at: number) {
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

export function netCollected(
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
    const inside = time >= from && (includeEnd ? time <= to : time < to)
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

export function planMatches(plan: Plan, filter: PlanFilter) {
  return filter === "ALL" || plan === filter
}

export function planAtTime(events: MetricEvent[], at: number): Plan | null {
  return latestEvent(events, at)?.plan ?? null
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
