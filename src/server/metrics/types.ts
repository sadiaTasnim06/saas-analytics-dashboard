export const PLANS = ["STARTER", "GROWTH", "SCALE"] as const

export type Plan = (typeof PLANS)[number]

export type PlanFilter = Plan | "ALL"

export type MetricPeriod = "day" | "week" | "month"

export type MetricScope = {
  from: Date
  to: Date
  period: MetricPeriod
  plan: PlanFilter
}

export type SubscriptionEventType =
  | "STARTED"
  | "UPGRADED"
  | "DOWNGRADED"
  | "REACTIVATED"
  | "CANCELED"

export type TransactionStatus = "SUCCEEDED" | "FAILED" | "REFUNDED"

export type MetricEvent = {
  subscriptionId: string
  customerId: string
  type: SubscriptionEventType
  plan: Plan
  mrrCents: number
  occurredAt: Date
}

export type MetricTransaction = {
  subscriptionId: string
  customerId: string
  amountCents: number
  status: TransactionStatus
  occurredAt: Date
}

export type MetricHistory = {
  events: MetricEvent[]
  transactions: MetricTransaction[]
}

/** A ratio where 1 means 100%. Null means the denominator was zero. */
export type Ratio = number | null

export type OverviewMetrics = {
  mrrCents: number
  arrCents: number
  activeUsers: number
  subscriptions: number
  /** Starting subscriptions canceled in the window and still inactive at `to`. */
  churnRate: Ratio
  /** Change in net collected revenue versus the previous window of the same length. */
  revenueGrowth: Ratio
  /** MRR at `to` divided by active users at `to`. Null when there are no active users. */
  arpuCents: number | null
  /** Ending MRR of customers who already had MRR at `from`, divided by that starting MRR. */
  nrr: Ratio
}
