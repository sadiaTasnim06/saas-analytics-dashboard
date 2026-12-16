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

export type MetricCustomer = {
  id: string
  signedUpAt: Date
  trialStartedAt: Date | null
  activatedAt: Date | null
}

export type MetricSubscription = {
  id: string
  customerId: string
  currentPeriodEnd: Date
  cancelAtPeriodEnd: boolean
}

export type MetricHistory = {
  customers: MetricCustomer[]
  subscriptions: MetricSubscription[]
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

export type RevenueTrendPoint = {
  start: Date
  netCents: number
}

export type UserGrowthPoint = {
  start: Date
  newCustomers: number
  activeCustomers: number
}

export type PlanCount = {
  plan: Plan
  subscriptions: number
}

export type AcquisitionPoint = {
  start: Date
  customers: number
}

export type CohortRow = {
  month: Date
  /** Share still active at the end of each month, starting with the acquisition month. */
  retention: number[]
}

export type MrrMovement = {
  newCents: number
  expansionCents: number
  reactivationCents: number
  contractionCents: number
  churnedCents: number
}

export type PlanRevenue = {
  plan: Plan
  netCents: number
}

export type ConversionFunnel = {
  signedUp: number
  trial: number
  activated: number
  paying: number
  retained: number
}

export type FailedPayments = {
  count: number
  amountCents: number
}

export type OperationalMetrics = {
  failedPayments: FailedPayments
  /** Succeeded charges divided by succeeded plus failed charges. Refunds are excluded. */
  paymentSuccessRate: Ratio
  upcomingRenewals: number
  atRiskCustomers: number
  /** Refund amount divided by succeeded charge amount. */
  refundRate: Ratio
}

export type ChartMetrics = {
  revenueTrend: RevenueTrendPoint[]
  userGrowth: UserGrowthPoint[]
  subscriptionDistribution: PlanCount[]
  acquisition: AcquisitionPoint[]
  cohorts: CohortRow[]
  mrrMovement: MrrMovement
  revenueByPlan: PlanRevenue[]
  funnel: ConversionFunnel
}
