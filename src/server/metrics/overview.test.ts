import { describe, expect, it } from "vitest"
import { calculateOverview } from "./overview"
import type {
  MetricEvent,
  MetricHistory,
  MetricScope,
  MetricTransaction,
  Plan,
  PlanFilter,
  SubscriptionEventType,
  TransactionStatus,
} from "./types"

const history = fixture()

describe("calculateOverview", () => {
  it("calculates expansion, churn, a new customer, a refund, and ignores a failed charge", () => {
    const result = calculateOverview(history, scope("2026-02-01", "2026-03-01"))

    expect(result).toEqual({
      mrrCents: 6000,
      arrCents: 72000,
      activeUsers: 2,
      subscriptions: 2,
      churnRate: 0.5,
      revenueGrowth: 10,
      arpuCents: 3000,
      nrr: 4 / 3,
    })
  })

  it("changes every overview result for an earlier window", () => {
    const march = calculateOverview(history, scope("2026-02-01", "2026-03-01"))
    const january = calculateOverview(history, scope("2026-01-01", "2026-01-10"))

    expect(january).toEqual({
      mrrCents: 1000,
      arrCents: 12000,
      activeUsers: 1,
      subscriptions: 1,
      churnRate: 0,
      revenueGrowth: null,
      arpuCents: 1000,
      nrr: 1,
    })
    expect(january.mrrCents).not.toBe(march.mrrCents)
    expect(january.arrCents).not.toBe(march.arrCents)
    expect(january.activeUsers).not.toBe(march.activeUsers)
    expect(january.subscriptions).not.toBe(march.subscriptions)
    expect(january.churnRate).not.toBe(march.churnRate)
    expect(january.revenueGrowth).not.toBe(march.revenueGrowth)
    expect(january.arpuCents).not.toBe(march.arpuCents)
    expect(january.nrr).not.toBe(march.nrr)
  })

  it("returns an empty ARPU when no subscription is active", () => {
    const result = calculateOverview(history, scope("2025-12-01", "2025-12-15"))

    expect(result.mrrCents).toBe(0)
    expect(result.activeUsers).toBe(0)
    expect(result.arpuCents).toBeNull()
  })

  it("uses the plan in force at each measurement", () => {
    const result = calculateOverview(history, scope("2026-02-01", "2026-03-01", "GROWTH"))

    expect(result).toEqual({
      mrrCents: 2000,
      arrCents: 24000,
      activeUsers: 1,
      subscriptions: 1,
      churnRate: null,
      revenueGrowth: 15,
      arpuCents: 2000,
      nrr: null,
    })
  })

  it("counts one customer once when two subscriptions are active", () => {
    const day = "2026-04-01T00:00:00.000Z"
    const result = calculateOverview(
      {
        customers: [],
        subscriptions: [],
        events: [
          subscriptionEvent("sub_1", "cus_1", "STARTED", "STARTER", 1000, day),
          subscriptionEvent("sub_2", "cus_1", "STARTED", "GROWTH", 250, day),
        ],
        transactions: [],
      },
      scope("2026-04-01", "2026-04-01"),
    )

    expect(result.activeUsers).toBe(1)
    expect(result.subscriptions).toBe(2)
    expect(result.mrrCents).toBe(1250)
    expect(result.arpuCents).toBe(1250)
  })

  it("does not count a cancellation as churn when the subscription is active again", () => {
    const result = calculateOverview(
      {
        customers: [],
        subscriptions: [],
        events: [
          subscriptionEvent("sub_1", "cus_1", "STARTED", "STARTER", 1000, "2026-01-01"),
          subscriptionEvent("sub_1", "cus_1", "CANCELED", "STARTER", 0, "2026-02-01"),
          subscriptionEvent("sub_1", "cus_1", "REACTIVATED", "STARTER", 1000, "2026-02-10"),
        ],
        transactions: [],
      },
      scope("2026-01-15", "2026-02-20"),
    )

    expect(result.churnRate).toBe(0)
    expect(result.mrrCents).toBe(1000)
    expect(result.nrr).toBe(1)
  })
})

function fixture(): MetricHistory {
  return {
    customers: [],
    subscriptions: [],
    events: [
      subscriptionEvent("sub_a", "cus_a", "STARTED", "STARTER", 1000, "2026-01-01"),
      subscriptionEvent("sub_a", "cus_a", "UPGRADED", "GROWTH", 2000, "2026-02-15"),
      subscriptionEvent("sub_b", "cus_b", "STARTED", "STARTER", 500, "2026-01-15"),
      subscriptionEvent("sub_b", "cus_b", "CANCELED", "STARTER", 0, "2026-02-15"),
      subscriptionEvent("sub_c", "cus_c", "STARTED", "SCALE", 4000, "2026-03-01"),
      subscriptionEvent("sub_d", "cus_d", "STARTED", "GROWTH", 100, "2026-01-20"),
      subscriptionEvent("sub_d", "cus_d", "CANCELED", "GROWTH", 0, "2026-01-25"),
    ],
    transactions: [
      payment("sub_a", "cus_a", 1000, "SUCCEEDED", "2026-01-01"),
      payment("sub_b", "cus_b", 500, "SUCCEEDED", "2026-01-15"),
      payment("sub_d", "cus_d", 100, "SUCCEEDED", "2026-01-20"),
      payment("sub_a", "cus_a", 1000, "SUCCEEDED", "2026-02-01"),
      payment("sub_a", "cus_a", 9999, "FAILED", "2026-02-10"),
      payment("sub_a", "cus_a", 400, "REFUNDED", "2026-02-20"),
      payment("sub_a", "cus_a", 2000, "SUCCEEDED", "2026-03-01"),
      payment("sub_c", "cus_c", 4000, "SUCCEEDED", "2026-03-01"),
    ],
  }
}

function scope(from: string, to: string, plan: PlanFilter = "ALL"): MetricScope {
  return {
    from: new Date(`${from}T00:00:00.000Z`),
    to: new Date(`${to}T00:00:00.000Z`),
    period: "month",
    plan,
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
    occurredAt: new Date(occurredAt.includes("T") ? occurredAt : `${occurredAt}T00:00:00.000Z`),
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
    occurredAt: new Date(`${occurredAt}T00:00:00.000Z`),
  }
}
