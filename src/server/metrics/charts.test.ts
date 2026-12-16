import { describe, expect, it } from "vitest"
import { calculateCharts } from "./charts"
import type {
  MetricCustomer,
  MetricEvent,
  MetricHistory,
  MetricPeriod,
  MetricScope,
  MetricTransaction,
  Plan,
  PlanFilter,
  SubscriptionEventType,
  TransactionStatus,
} from "./types"

const history = fixture()

describe("calculateCharts", () => {
  it("calculates every series for a two-month window", () => {
    const result = calculateCharts(history, scope("2026-01-01", "2026-02-15", "month"))

    expect(result.revenueTrend).toEqual([
      { start: utc("2026-01-01"), netCents: 11400 },
      { start: utc("2026-02-01"), netCents: 10100 },
    ])
    expect(result.userGrowth).toEqual([
      { start: utc("2026-01-01"), newCustomers: 3, activeCustomers: 4 },
      { start: utc("2026-02-01"), newCustomers: 3, activeCustomers: 4 },
    ])
    expect(result.subscriptionDistribution).toEqual([
      { plan: "STARTER", subscriptions: 2 },
      { plan: "GROWTH", subscriptions: 1 },
      { plan: "SCALE", subscriptions: 1 },
    ])
    expect(result.acquisition).toEqual([
      { start: utc("2026-01-01"), customers: 3 },
      { start: utc("2026-02-01"), customers: 1 },
    ])
    expect(result.cohorts).toEqual([
      { month: utc("2026-01-01"), retention: [1, 2 / 3] },
      { month: utc("2026-02-01"), retention: [1] },
    ])
    expect(result.mrrMovement).toEqual({
      newCents: 3500,
      expansionCents: 1500,
      reactivationCents: 500,
      contractionCents: 1500,
      churnedCents: 900,
    })
    expect(result.revenueByPlan).toEqual([
      { plan: "STARTER", netCents: 1500 },
      { plan: "GROWTH", netCents: 4000 },
      { plan: "SCALE", netCents: 16000 },
    ])
    expect(result.funnel).toEqual({
      signedUp: 6,
      trial: 3,
      activated: 2,
      paying: 4,
      retained: 3,
    })
  })

  it("limits subscriptions and payments to the selected plan", () => {
    const result = calculateCharts(history, scope("2026-01-01", "2026-02-15", "month", "GROWTH"))

    expect(result.revenueTrend).toEqual([
      { start: utc("2026-01-01"), netCents: 2000 },
      { start: utc("2026-02-01"), netCents: 2000 },
    ])
    expect(result.userGrowth).toEqual([
      { start: utc("2026-01-01"), newCustomers: 3, activeCustomers: 1 },
      { start: utc("2026-02-01"), newCustomers: 3, activeCustomers: 1 },
    ])
    expect(result.subscriptionDistribution).toEqual([
      { plan: "STARTER", subscriptions: 0 },
      { plan: "GROWTH", subscriptions: 1 },
      { plan: "SCALE", subscriptions: 0 },
    ])
    expect(result.acquisition).toEqual([
      { start: utc("2026-01-01"), customers: 1 },
      { start: utc("2026-02-01"), customers: 0 },
    ])
    expect(result.cohorts).toEqual([{ month: utc("2026-01-01"), retention: [0, 0] }])
    expect(result.mrrMovement).toEqual({
      newCents: 2000,
      expansionCents: 1500,
      reactivationCents: 0,
      contractionCents: 1500,
      churnedCents: 0,
    })
    expect(result.revenueByPlan).toEqual([
      { plan: "STARTER", netCents: 0 },
      { plan: "GROWTH", netCents: 4000 },
      { plan: "SCALE", netCents: 0 },
    ])
    expect(result.funnel).toEqual({
      signedUp: 6,
      trial: 3,
      activated: 2,
      paying: 2,
      retained: 1,
    })
  })

  it("buckets revenue by day and by week, and keeps days with no payments", () => {
    const payments: MetricHistory = {
      customers: [],
      subscriptions: [],
      events: [subscriptionEvent("sub_w", "cus_w", "STARTED", "STARTER", 100, "2026-01-01")],
      transactions: [
        payment("sub_w", "cus_w", 100, "SUCCEEDED", "2026-01-07"),
        payment("sub_w", "cus_w", 50, "SUCCEEDED", "2026-01-12"),
      ],
    }

    const daily = calculateCharts(payments, scope("2026-01-07", "2026-01-12", "day"))
    const weekly = calculateCharts(payments, scope("2026-01-07", "2026-01-12", "week"))

    expect(daily.revenueTrend).toEqual([
      { start: utc("2026-01-07"), netCents: 100 },
      { start: utc("2026-01-08"), netCents: 0 },
      { start: utc("2026-01-09"), netCents: 0 },
      { start: utc("2026-01-10"), netCents: 0 },
      { start: utc("2026-01-11"), netCents: 0 },
      { start: utc("2026-01-12"), netCents: 50 },
    ])
    expect(weekly.revenueTrend).toEqual([
      { start: utc("2026-01-05"), netCents: 100 },
      { start: utc("2026-01-12"), netCents: 50 },
    ])
  })

  it("keeps retention cohorts monthly when the period is a day", () => {
    const byDay = calculateCharts(history, scope("2026-01-01", "2026-02-15", "day"))
    const byMonth = calculateCharts(history, scope("2026-01-01", "2026-02-15", "month"))

    expect(byDay.cohorts).toEqual(byMonth.cohorts)
    expect(byDay.revenueTrend.length).toBeGreaterThan(byMonth.revenueTrend.length)
  })
})

function fixture(): MetricHistory {
  return {
    customers: [
      customer("cus_a", "2026-01-01", "2026-01-02", "2026-01-05"),
      customer("cus_b", "2026-01-20", "2026-01-21", null),
      customer("cus_c", "2026-02-01", null, null),
      customer("cus_d", "2025-12-01", "2025-12-02", "2025-12-05"),
      customer("cus_e", "2026-01-04", "2026-01-04", "2026-01-04"),
      customer("cus_f", "2026-02-02", null, null),
      customer("cus_g", "2026-02-10", "2026-03-01", null),
    ],
    subscriptions: [],
    events: [
      subscriptionEvent("sub_a", "cus_a", "STARTED", "STARTER", 1000, "2026-01-10"),
      subscriptionEvent("sub_a", "cus_a", "UPGRADED", "GROWTH", 2500, "2026-01-20"),
      subscriptionEvent("sub_b", "cus_b", "STARTED", "STARTER", 400, "2026-01-25"),
      subscriptionEvent("sub_b", "cus_b", "CANCELED", "STARTER", 0, "2026-02-05"),
      subscriptionEvent("sub_d", "cus_d", "STARTED", "SCALE", 8000, "2025-12-15"),
      subscriptionEvent("sub_e", "cus_e", "STARTED", "GROWTH", 2000, "2026-01-05"),
      subscriptionEvent("sub_e", "cus_e", "DOWNGRADED", "STARTER", 500, "2026-01-18"),
      subscriptionEvent("sub_e", "cus_e", "CANCELED", "STARTER", 0, "2026-02-01"),
      subscriptionEvent("sub_e", "cus_e", "REACTIVATED", "STARTER", 500, "2026-02-08"),
      subscriptionEvent("sub_f", "cus_f", "STARTED", "STARTER", 100, "2026-02-02"),
    ],
    transactions: [
      payment("sub_e", "cus_e", 2000, "SUCCEEDED", "2026-01-05"),
      payment("sub_a", "cus_a", 1000, "SUCCEEDED", "2026-01-10"),
      payment("sub_d", "cus_d", 8000, "SUCCEEDED", "2026-01-15"),
      payment("sub_b", "cus_b", 400, "SUCCEEDED", "2026-01-25"),
      payment("sub_f", "cus_f", 100, "SUCCEEDED", "2026-02-02"),
      payment("sub_a", "cus_a", 2500, "SUCCEEDED", "2026-02-10"),
      payment("sub_a", "cus_a", 9999, "FAILED", "2026-02-11"),
      payment("sub_a", "cus_a", 500, "REFUNDED", "2026-02-12"),
      payment("sub_d", "cus_d", 8000, "SUCCEEDED", "2026-02-15"),
    ],
  }
}

function scope(
  from: string,
  to: string,
  period: MetricPeriod,
  plan: PlanFilter = "ALL",
): MetricScope {
  return { from: utc(from), to: utc(to), period, plan }
}

function utc(day: string) {
  return new Date(`${day}T00:00:00.000Z`)
}

function customer(
  id: string,
  signedUpAt: string,
  trialStartedAt: string | null,
  activatedAt: string | null,
): MetricCustomer {
  return {
    id,
    signedUpAt: utc(signedUpAt),
    trialStartedAt: trialStartedAt ? utc(trialStartedAt) : null,
    activatedAt: activatedAt ? utc(activatedAt) : null,
  }
}

function subscriptionEvent(
  subscriptionId: string,
  customerId: string,
  type: SubscriptionEventType,
  plan: Plan,
  mrrCents: number,
  occurredAt: string,
): MetricEvent {
  return {
    subscriptionId,
    customerId,
    type,
    plan,
    mrrCents,
    occurredAt: utc(occurredAt),
  }
}

function payment(
  subscriptionId: string,
  customerId: string,
  amountCents: number,
  status: TransactionStatus,
  occurredAt: string,
): MetricTransaction {
  return {
    subscriptionId,
    customerId,
    amountCents,
    status,
    occurredAt: utc(occurredAt),
  }
}
