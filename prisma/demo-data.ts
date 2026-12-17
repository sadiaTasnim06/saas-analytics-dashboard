export const DEMO_AS_OF = new Date("2026-12-01T00:00:00.000Z")
export const DEMO_CUSTOMER_COUNT = 80
export const DEMO_PASSWORD = "wealthflow-demo"

const DAY_MS = 24 * 60 * 60 * 1000

const PLAN_MRR = {
  STARTER: 2900,
  GROWTH: 7900,
  SCALE: 19900,
} as const

type PlanName = keyof typeof PLAN_MRR
type Kind =
  | "signed-up"
  | "trial"
  | "activated"
  | "active"
  | "upgraded"
  | "downgraded"
  | "canceled"
  | "reactivated"
  | "failed-payment"
  | "refund"

const PLAN_ORDER: PlanName[] = ["STARTER", "GROWTH", "SCALE"]
const KINDS: Kind[] = [
  "signed-up",
  "trial",
  "activated",
  "active",
  "upgraded",
  "downgraded",
  "canceled",
  "reactivated",
  "failed-payment",
  "refund",
]
const FIRST_NAMES = [
  "Ava",
  "Noah",
  "Mia",
  "Leo",
  "Emma",
  "Owen",
  "Ivy",
  "Luca",
  "Nora",
  "Eli",
  "Aria",
  "Kai",
  "Zoe",
  "Finn",
  "Lila",
  "Hugo",
]
const LAST_NAMES = ["Adler", "Berg", "Costa", "Diaz", "Engel"]
const COUNTRIES = ["US", "DE", "GB", "FR", "CA", "NL", "SE", "AU"]
const COMPANY_SUFFIXES = ["Labs", "Systems", "Works", "Studio", "Group"]
const PAYING_KINDS = new Set<Kind>([
  "active",
  "upgraded",
  "downgraded",
  "canceled",
  "reactivated",
  "failed-payment",
  "refund",
])

export type DemoCustomer = {
  id: string
  name: string
  email: string
  company: string
  country: string
  status: "SIGNED_UP" | "TRIALING" | "ACTIVATED" | "ACTIVE" | "PAST_DUE" | "CANCELED"
  signedUpAt: Date
  trialStartedAt: Date | null
  activatedAt: Date | null
}

export type DemoSubscription = {
  id: string
  customerId: string
  plan: PlanName
  status: "ACTIVE" | "PAST_DUE" | "CANCELED"
  interval: "MONTH" | "YEAR"
  mrrCents: number
  startedAt: Date
  canceledAt: Date | null
  currentPeriodEnd: Date
  cancelAtPeriodEnd: boolean
}

export type DemoEvent = {
  id: string
  subscriptionId: string
  customerId: string
  type: "STARTED" | "UPGRADED" | "DOWNGRADED" | "REACTIVATED" | "CANCELED"
  plan: PlanName
  mrrCents: number
  mrrDeltaCents: number
  occurredAt: Date
}

export type DemoTransaction = {
  id: string
  customerId: string
  subscriptionId: string
  amountCents: number
  status: "SUCCEEDED" | "FAILED" | "REFUNDED"
  occurredAt: Date
}

export type DemoData = {
  customers: DemoCustomer[]
  subscriptions: DemoSubscription[]
  events: DemoEvent[]
  transactions: DemoTransaction[]
}

export function buildDemoData(): DemoData {
  const customers: DemoCustomer[] = []
  const subscriptions: DemoSubscription[] = []
  const events: DemoEvent[] = []
  const transactions: DemoTransaction[] = []
  let eventNumber = 1
  let transactionNumber = 1

  for (let index = 0; index < DEMO_CUSTOMER_COUNT; index += 1) {
    const kind = KINDS[index % KINDS.length]
    const identity = identityFor(index)
    const signedUpAt = signupDate(index)
    const trialStartedAt =
      kind === "signed-up" ? null : dateIfOccurred(addDays(signedUpAt, 2))
    const activatedAt =
      kind === "signed-up" || kind === "trial"
        ? null
        : dateIfOccurred(addDays(signedUpAt, 6))
    const startedAt = dateIfOccurred(addDays(signedUpAt, 10))
    const customerId = sequenceId("cus", index + 1)

    if (!PAYING_KINDS.has(kind) || !startedAt) {
      customers.push({
        id: customerId,
        ...identity,
        status: statusWithoutSubscription(trialStartedAt, activatedAt),
        signedUpAt,
        trialStartedAt,
        activatedAt,
      })
      continue
    }

    const story = buildSubscriptionStory({
      index,
      kind,
      customerId,
      startedAt,
      nextEventNumber: () => eventNumber++,
      nextTransactionNumber: () => transactionNumber++,
    })

    customers.push({
      id: customerId,
      ...identity,
      status: customerStatus(story.subscription.status),
      signedUpAt,
      trialStartedAt,
      activatedAt,
    })
    subscriptions.push(story.subscription)
    events.push(...story.events)
    transactions.push(...story.transactions)
  }

  return { customers, subscriptions, events, transactions }
}

function buildSubscriptionStory({
  index,
  kind,
  customerId,
  startedAt,
  nextEventNumber,
  nextTransactionNumber,
}: {
  index: number
  kind: Kind
  customerId: string
  startedAt: Date
  nextEventNumber: () => number
  nextTransactionNumber: () => number
}) {
  const subscriptionId = sequenceId("sub", index + 1)
  const interval = kind === "active" && index % 11 === 0 ? "YEAR" : "MONTH"
  const startingPlan = startingPlanFor(index, kind)
  let plan = startingPlan
  let mrrCents = 0
  const events: DemoEvent[] = []

  function pushEvent(
    type: DemoEvent["type"],
    occurredAt: Date,
    nextPlan: PlanName,
    nextMrr: number,
  ) {
    events.push({
      id: sequenceId("evt", nextEventNumber()),
      subscriptionId,
      customerId,
      type,
      plan: nextPlan,
      mrrCents: nextMrr,
      mrrDeltaCents: nextMrr - mrrCents,
      occurredAt,
    })
    plan = nextPlan
    mrrCents = nextMrr
  }

  pushEvent("STARTED", startedAt, startingPlan, PLAN_MRR[startingPlan])

  const cancelAt =
    kind === "canceled"
      ? dateIfOccurred(addDays(startedAt, 80))
      : kind === "reactivated"
        ? dateIfOccurred(addDays(startedAt, 50))
        : null
  const changeAt = dateIfOccurred(addDays(startedAt, 40))
  const changeIsInForce =
    changeAt !== null && (cancelAt === null || changeAt.getTime() < cancelAt.getTime())

  if (changeIsInForce && changeAt && kind === "upgraded") {
    const upgradedPlan = nextPlan(plan)
    if (upgradedPlan !== plan) {
      pushEvent("UPGRADED", changeAt, upgradedPlan, PLAN_MRR[upgradedPlan])
    }
  }
  if (changeIsInForce && changeAt && kind === "downgraded") {
    const downgradedPlan = previousPlan(plan)
    if (downgradedPlan !== plan) {
      pushEvent("DOWNGRADED", changeAt, downgradedPlan, PLAN_MRR[downgradedPlan])
    }
  }
  if (cancelAt) {
    pushEvent("CANCELED", cancelAt, plan, 0)
  }

  const reactivateAt =
    kind === "reactivated" && cancelAt
      ? dateIfOccurred(addDays(startedAt, 90))
      : null
  if (reactivateAt && cancelAt && reactivateAt.getTime() > cancelAt.getTime()) {
    const returnPlan = plan
    pushEvent("REACTIVATED", reactivateAt, returnPlan, PLAN_MRR[returnPlan])
  }

  const canceledForGood = events.at(-1)?.type === "CANCELED"
  const windows = activeWindows(startedAt, cancelAt, reactivateAt, canceledForGood)
  const chargeDates = chargeDatesWithin(startedAt, interval, windows)
  const transactions: DemoTransaction[] = []
  const failedIndex =
    kind === "failed-payment" && chargeDates.length > 0
      ? Math.min(2, chargeDates.length - 1)
      : -1

  chargeDates.forEach((occurredAt, chargeIndex) => {
    const amountCents =
      mrrAt(events, occurredAt) * (interval === "YEAR" ? 12 : 1)
    transactions.push({
      id: sequenceId("txn", nextTransactionNumber()),
      customerId,
      subscriptionId,
      amountCents,
      status: chargeIndex === failedIndex ? "FAILED" : "SUCCEEDED",
      occurredAt,
    })
  })

  if (kind === "refund") {
    const refundSource = transactions.filter((transaction) => transaction.status === "SUCCEEDED")[1]
      ?? transactions.find((transaction) => transaction.status === "SUCCEEDED")
    const refundAt = refundSource ? dateIfOccurred(addDays(refundSource.occurredAt, 4)) : null
    if (refundSource && refundAt) {
      transactions.push({
        id: sequenceId("txn", nextTransactionNumber()),
        customerId,
        subscriptionId,
        amountCents: refundSource.amountCents,
        status: "REFUNDED",
        occurredAt: refundAt,
      })
    }
  }

  const lastCharge = [...transactions]
    .reverse()
    .find((transaction) => transaction.status !== "REFUNDED")
  const status = canceledForGood
    ? "CANCELED"
    : lastCharge?.status === "FAILED"
      ? "PAST_DUE"
      : "ACTIVE"
  const stepMonths = interval === "YEAR" ? 12 : 1

  return {
    subscription: {
      id: subscriptionId,
      customerId,
      plan,
      status,
      interval,
      mrrCents,
      startedAt,
      canceledAt: canceledForGood ? (cancelAt ?? null) : null,
      currentPeriodEnd: canceledForGood
        ? (cancelAt ?? startedAt)
        : nextBoundary(startedAt, stepMonths),
      cancelAtPeriodEnd: kind === "refund" && status === "ACTIVE",
    } satisfies DemoSubscription,
    events,
    transactions,
  }
}

function activeWindows(
  startedAt: Date,
  cancelAt: Date | null,
  reactivateAt: Date | null,
  canceledForGood: boolean,
) {
  if (!cancelAt) {
    return [{ from: startedAt, until: null }]
  }
  if (!canceledForGood && reactivateAt) {
    return [
      { from: startedAt, until: cancelAt },
      { from: reactivateAt, until: null },
    ]
  }
  return [{ from: startedAt, until: cancelAt }]
}

function chargeDatesWithin(
  startedAt: Date,
  interval: "MONTH" | "YEAR",
  windows: { from: Date; until: Date | null }[],
) {
  const step = interval === "YEAR" ? 12 : 1
  const dates: Date[] = []

  for (
    let cursor = startedAt;
    cursor.getTime() <= DEMO_AS_OF.getTime();
    cursor = addMonths(cursor, step)
  ) {
    const covered = windows.some((window) => {
      if (cursor.getTime() < window.from.getTime()) {
        return false
      }
      return window.until === null || cursor.getTime() < window.until.getTime()
    })
    if (covered) {
      dates.push(cursor)
    }
  }

  return dates
}

function mrrAt(events: DemoEvent[], at: Date) {
  let mrrCents = 0
  for (const event of events) {
    if (event.occurredAt.getTime() <= at.getTime()) {
      mrrCents = event.mrrCents
    }
  }
  return mrrCents
}

function nextBoundary(anchor: Date, stepMonths: number) {
  let cursor = anchor
  while (cursor.getTime() <= DEMO_AS_OF.getTime()) {
    cursor = addMonths(cursor, stepMonths)
  }
  return cursor
}

function startingPlanFor(index: number, kind: Kind): PlanName {
  if (kind === "upgraded") {
    return index % 2 === 0 ? "STARTER" : "GROWTH"
  }
  if (kind === "downgraded") {
    return index % 2 === 0 ? "GROWTH" : "SCALE"
  }
  return PLAN_ORDER[index % PLAN_ORDER.length]
}

function nextPlan(plan: PlanName) {
  return PLAN_ORDER[Math.min(PLAN_ORDER.indexOf(plan) + 1, PLAN_ORDER.length - 1)]
}

function previousPlan(plan: PlanName) {
  return PLAN_ORDER[Math.max(PLAN_ORDER.indexOf(plan) - 1, 0)]
}

function customerStatus(status: DemoSubscription["status"]): DemoCustomer["status"] {
  if (status === "CANCELED") {
    return "CANCELED"
  }
  if (status === "PAST_DUE") {
    return "PAST_DUE"
  }
  return "ACTIVE"
}

function statusWithoutSubscription(
  trialStartedAt: Date | null,
  activatedAt: Date | null,
): DemoCustomer["status"] {
  if (activatedAt) {
    return "ACTIVATED"
  }
  if (trialStartedAt) {
    return "TRIALING"
  }
  return "SIGNED_UP"
}

function identityFor(index: number) {
  const firstName = FIRST_NAMES[index % FIRST_NAMES.length]
  const lastName = LAST_NAMES[Math.floor(index / FIRST_NAMES.length)]
  const name = `${firstName} ${lastName}`

  return {
    name,
    email: `${firstName}.${lastName}.${index}@wealthflow.test`.toLowerCase(),
    company: `${lastName} ${COMPANY_SUFFIXES[index % COMPANY_SUFFIXES.length]}`,
    country: COUNTRIES[index % COUNTRIES.length],
  }
}

function signupDate(index: number) {
  const start = Date.UTC(2025, 5, 1)
  const end = Date.UTC(2026, 10, 15)
  return new Date(start + Math.floor((index * (end - start)) / (DEMO_CUSTOMER_COUNT - 1)))
}

function dateIfOccurred(date: Date) {
  return date.getTime() <= DEMO_AS_OF.getTime() ? date : null
}

function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * DAY_MS)
}

function addMonths(date: Date, months: number) {
  const year = date.getUTCFullYear()
  const monthIndex = date.getUTCMonth() + months
  const day = date.getUTCDate()
  const lastDay = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate()
  return new Date(Date.UTC(year, monthIndex, Math.min(day, lastDay)))
}

function sequenceId(prefix: string, number: number) {
  return `${prefix}_${String(number).padStart(4, "0")}`
}
