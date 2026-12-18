import type { ChartMetrics, MetricScope, Plan } from "@/server/metrics/types"

export const CUSTOMER_STATUSES = [
  "SIGNED_UP",
  "TRIALING",
  "ACTIVATED",
  "ACTIVE",
  "PAST_DUE",
  "CANCELED",
] as const

export type CustomerStatus = (typeof CUSTOMER_STATUSES)[number]

export const SUBSCRIPTION_STATUSES = ["ACTIVE", "PAST_DUE", "CANCELED"] as const

export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number]

export const TRANSACTION_STATUSES = ["SUCCEEDED", "FAILED", "REFUNDED"] as const

export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number]

export const BILLING_INTERVALS = ["MONTH", "YEAR"] as const

export type BillingInterval = (typeof BILLING_INTERVALS)[number]

export type SortDirection = "asc" | "desc"

export type CustomerSort = "name" | "email" | "company" | "status" | "signedUpAt"

export type SubscriptionSort =
  | "customer"
  | "plan"
  | "status"
  | "mrrCents"
  | "startedAt"
  | "currentPeriodEnd"

export type TransactionSort = "customer" | "amountCents" | "status" | "occurredAt"

export type CustomerQuery = {
  scope: MetricScope
  search: string
  status?: CustomerStatus
  atRisk?: boolean
  sort: CustomerSort
  direction: SortDirection
  page: number
  pageSize: number
}

export type SubscriptionQuery = {
  scope: MetricScope
  search: string
  status?: SubscriptionStatus
  sort: SubscriptionSort
  direction: SortDirection
  page: number
  pageSize: number
}

export type TransactionQuery = {
  scope: MetricScope
  search: string
  status?: TransactionStatus
  sort: TransactionSort
  direction: SortDirection
  page: number
  pageSize: number
}

export type CustomerListItem = {
  id: string
  name: string
  email: string
  company: string
  country: string
  status: CustomerStatus
  plan: Plan | null
  signedUpAt: string
  atRisk: boolean
}

export type CustomerList = {
  customers: CustomerListItem[]
  page: number
  pageSize: number
  total: number
}

export type SubscriptionListItem = {
  id: string
  customerId: string
  customerName: string
  plan: Plan
  status: SubscriptionStatus
  interval: BillingInterval
  mrrCents: number
  startedAt: string
  canceledAt: string | null
  currentPeriodEnd: string
  cancelAtPeriodEnd: boolean
}

export type SubscriptionList = {
  subscriptions: SubscriptionListItem[]
  page: number
  pageSize: number
  total: number
}

export type TransactionListItem = {
  id: string
  customerId: string
  customerName: string
  subscriptionId: string
  plan: Plan | null
  amountCents: number
  status: TransactionStatus
  occurredAt: string
}

export type TransactionList = {
  transactions: TransactionListItem[]
  page: number
  pageSize: number
  total: number
}

export type CustomerProfile = CustomerListItem & {
  trialStartedAt: string | null
  activatedAt: string | null
  subscriptions: SubscriptionListItem[]
  transactions: TransactionListItem[]
}

export type ChartsResponse = {
  revenueTrend: Array<{ start: string; netCents: number }>
  userGrowth: Array<{ start: string; newCustomers: number; activeCustomers: number }>
  subscriptionDistribution: ChartMetrics["subscriptionDistribution"]
  acquisition: Array<{ start: string; customers: number }>
  cohorts: Array<{ month: string; retention: number[] }>
  mrrMovement: ChartMetrics["mrrMovement"]
  revenueByPlan: ChartMetrics["revenueByPlan"]
  funnel: ChartMetrics["funnel"]
}

export function toChartsResponse(charts: ChartMetrics): ChartsResponse {
  return {
    revenueTrend: charts.revenueTrend.map((point) => ({
      start: point.start.toISOString(),
      netCents: point.netCents,
    })),
    userGrowth: charts.userGrowth.map((point) => ({
      start: point.start.toISOString(),
      newCustomers: point.newCustomers,
      activeCustomers: point.activeCustomers,
    })),
    subscriptionDistribution: charts.subscriptionDistribution,
    acquisition: charts.acquisition.map((point) => ({
      start: point.start.toISOString(),
      customers: point.customers,
    })),
    cohorts: charts.cohorts.map((row) => ({
      month: row.month.toISOString(),
      retention: row.retention,
    })),
    mrrMovement: charts.mrrMovement,
    revenueByPlan: charts.revenueByPlan,
    funnel: charts.funnel,
  }
}
