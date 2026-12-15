import { groupEvents, netCollected, planMatches, snapshot } from "./replay"
import {
  PLANS,
  type ChartMetrics,
  type MetricEvent,
  type MetricHistory,
  type MetricPeriod,
  type MetricScope,
  type PlanFilter,
} from "./types"

type Bucket = {
  start: Date
  from: number
  to: number
}

export function calculateCharts(history: MetricHistory, scope: MetricScope): ChartMetrics {
  const eventsBySubscription = groupEvents(history.events)
  const buckets = periodBuckets(scope)
  const acquisitions = firstSubscriptions(history.events, scope.plan).filter((event) =>
    inRange(event.occurredAt.getTime(), scope.from.getTime(), scope.to.getTime()),
  )

  return {
    revenueTrend: revenueTrend(history, eventsBySubscription, buckets, scope.plan),
    userGrowth: userGrowth(history, eventsBySubscription, buckets, scope.plan),
    subscriptionDistribution: subscriptionDistribution(eventsBySubscription, scope),
    acquisition: acquisition(acquisitions, buckets),
    cohorts: cohorts(acquisitions, eventsBySubscription, scope),
    mrrMovement: mrrMovement(eventsBySubscription, scope),
    revenueByPlan: revenueByPlan(history, eventsBySubscription, scope),
    funnel: funnel(history, eventsBySubscription, scope),
  }
}

function revenueTrend(
  history: MetricHistory,
  eventsBySubscription: Map<string, MetricEvent[]>,
  buckets: Bucket[],
  plan: PlanFilter,
) {
  return buckets.map((bucket) => ({
    start: bucket.start,
    netCents: netCollected(
      history.transactions,
      eventsBySubscription,
      bucket.from,
      bucket.to,
      true,
      plan,
    ),
  }))
}

function userGrowth(
  history: MetricHistory,
  eventsBySubscription: Map<string, MetricEvent[]>,
  buckets: Bucket[],
  plan: PlanFilter,
) {
  return buckets.map((bucket) => ({
    start: bucket.start,
    // Signups are not on a plan yet. The selected plan narrows active customers only.
    newCustomers: history.customers.filter((customer) =>
      inRange(customer.signedUpAt.getTime(), bucket.from, bucket.to),
    ).length,
    activeCustomers: new Set(
      snapshot(eventsBySubscription, bucket.to)
        .filter((state) => state.active && planMatches(state.plan, plan))
        .map((state) => state.customerId),
    ).size,
  }))
}

function subscriptionDistribution(
  eventsBySubscription: Map<string, MetricEvent[]>,
  scope: MetricScope,
) {
  const active = snapshot(eventsBySubscription, scope.to.getTime()).filter((state) => state.active)

  return PLANS.map((plan) => ({
    plan,
    subscriptions: active.filter(
      (state) => planMatches(state.plan, scope.plan) && state.plan === plan,
    ).length,
  }))
}

function acquisition(acquisitions: MetricEvent[], buckets: Bucket[]) {
  return buckets.map((bucket) => ({
    start: bucket.start,
    customers: acquisitions.filter((event) =>
      inRange(event.occurredAt.getTime(), bucket.from, bucket.to),
    ).length,
  }))
}

// Rows are acquisition months inside the range. Columns stay monthly when the scope period is a day or week.
function cohorts(
  acquisitions: MetricEvent[],
  eventsBySubscription: Map<string, MetricEvent[]>,
  scope: MetricScope,
) {
  const members = new Map<number, string[]>()

  for (const event of acquisitions) {
    const month = monthStart(event.occurredAt).getTime()
    const list = members.get(month)
    if (list) {
      list.push(event.customerId)
    } else {
      members.set(month, [event.customerId])
    }
  }

  const lastMonth = monthStart(scope.to).getTime()

  return [...members.entries()]
    .sort((left, right) => left[0] - right[0])
    .map(([month, customerIds]) => {
      const retention: number[] = []
      for (let cursor = month; cursor <= lastMonth; cursor = addMonths(new Date(cursor), 1).getTime()) {
        const measuredAt = Math.min(addMonths(new Date(cursor), 1).getTime() - 1, scope.to.getTime())
        const activeCustomers = new Set(
          snapshot(eventsBySubscription, measuredAt)
            .filter((state) => state.active && planMatches(state.plan, scope.plan))
            .map((state) => state.customerId),
        )
        const retained = customerIds.filter((customerId) => activeCustomers.has(customerId)).length
        retention.push(retained / customerIds.length)
      }

      return { month: new Date(month), retention }
    })
}

function mrrMovement(eventsBySubscription: Map<string, MetricEvent[]>, scope: MetricScope) {
  const movement = {
    newCents: 0,
    expansionCents: 0,
    reactivationCents: 0,
    contractionCents: 0,
    churnedCents: 0,
  }

  for (const events of eventsBySubscription.values()) {
    let previous: MetricEvent | null = null
    for (const event of events) {
      if (inRange(event.occurredAt.getTime(), scope.from.getTime(), scope.to.getTime())) {
        const before = previous?.mrrCents ?? 0
        if (event.type === "STARTED" && planMatches(event.plan, scope.plan)) {
          movement.newCents += event.mrrCents
        }
        if (event.type === "UPGRADED" && planMatches(event.plan, scope.plan)) {
          movement.expansionCents += Math.max(0, event.mrrCents - before)
        }
        // Contraction is MRR that left the previous plan. The other movements use the plan after the event.
        if (event.type === "DOWNGRADED" && previous && planMatches(previous.plan, scope.plan)) {
          movement.contractionCents += Math.max(0, before - event.mrrCents)
        }
        if (event.type === "REACTIVATED" && planMatches(event.plan, scope.plan)) {
          movement.reactivationCents += event.mrrCents
        }
        if (event.type === "CANCELED" && planMatches(event.plan, scope.plan)) {
          movement.churnedCents += before
        }
      }
      previous = event
    }
  }

  return movement
}

function revenueByPlan(
  history: MetricHistory,
  eventsBySubscription: Map<string, MetricEvent[]>,
  scope: MetricScope,
) {
  return PLANS.map((plan) => ({
    plan,
    netCents:
      scope.plan !== "ALL" && scope.plan !== plan
        ? 0
        : netCollected(
            history.transactions,
            eventsBySubscription,
            scope.from.getTime(),
            scope.to.getTime(),
            true,
            plan,
          ),
  }))
}

function funnel(
  history: MetricHistory,
  eventsBySubscription: Map<string, MetricEvent[]>,
  scope: MetricScope,
) {
  const signedUp = history.customers.filter((customer) =>
    inRange(customer.signedUpAt.getTime(), scope.from.getTime(), scope.to.getTime()),
  )
  const payingCustomers = new Set(
    history.events
      .filter(
        (event) =>
          event.mrrCents > 0 &&
          event.occurredAt.getTime() <= scope.to.getTime() &&
          planMatches(event.plan, scope.plan),
      )
      .map((event) => event.customerId),
  )
  const retainedCustomers = new Set(
    snapshot(eventsBySubscription, scope.to.getTime())
      .filter((state) => state.active && planMatches(state.plan, scope.plan))
      .map((state) => state.customerId),
  )

  return {
    signedUp: signedUp.length,
    trial: signedUp.filter((customer) => happenedBy(customer.trialStartedAt, scope.to)).length,
    activated: signedUp.filter((customer) => happenedBy(customer.activatedAt, scope.to)).length,
    paying: signedUp.filter((customer) => payingCustomers.has(customer.id)).length,
    retained: signedUp.filter((customer) => retainedCustomers.has(customer.id)).length,
  }
}

function firstSubscriptions(events: MetricEvent[], plan: PlanFilter) {
  const earliest = new Map<string, MetricEvent>()

  for (const event of events) {
    if (event.type !== "STARTED") {
      continue
    }
    const current = earliest.get(event.customerId)
    if (!current || event.occurredAt.getTime() < current.occurredAt.getTime()) {
      earliest.set(event.customerId, event)
    }
  }

  return [...earliest.values()].filter((event) => planMatches(event.plan, plan))
}

function periodBuckets(scope: MetricScope): Bucket[] {
  const rangeFrom = scope.from.getTime()
  const rangeTo = scope.to.getTime()
  const buckets: Bucket[] = []
  let cursor = periodStart(scope.from, scope.period)

  while (cursor.getTime() <= rangeTo) {
    const next = addPeriod(cursor, scope.period).getTime()
    const from = Math.max(cursor.getTime(), rangeFrom)
    const to = Math.min(next - 1, rangeTo)
    if (from <= to) {
      buckets.push({ start: cursor, from, to })
    }
    cursor = new Date(next)
  }

  return buckets
}

function periodStart(date: Date, period: MetricPeriod) {
  const year = date.getUTCFullYear()
  const month = date.getUTCMonth()
  const day = date.getUTCDate()
  if (period === "month") {
    return new Date(Date.UTC(year, month, 1))
  }
  if (period === "day") {
    return new Date(Date.UTC(year, month, day))
  }

  const start = new Date(Date.UTC(year, month, day))
  const daysFromMonday = (start.getUTCDay() + 6) % 7
  start.setUTCDate(start.getUTCDate() - daysFromMonday)
  return start
}

function addPeriod(date: Date, period: MetricPeriod) {
  if (period === "month") {
    return addMonths(date, 1)
  }
  const next = new Date(date)
  next.setUTCDate(next.getUTCDate() + (period === "week" ? 7 : 1))
  return next
}

function monthStart(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1))
}

function addMonths(date: Date, count: number) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + count, 1))
}

function happenedBy(date: Date | null, to: Date) {
  return date !== null && date.getTime() <= to.getTime()
}

function inRange(time: number, from: number, to: number) {
  return time >= from && time <= to
}
