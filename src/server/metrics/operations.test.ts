import { describe, expect, it } from "vitest"
import { atRiskCustomerIds, calculateOperations } from "./operations"
import type {
  MetricEvent,
  MetricHistory,
  MetricScope,
  MetricSubscription,
  MetricTransaction,
  Plan,
  PlanFilter,
  SubscriptionEventType,
  TransactionStatus,
} from "./types"

const history = fixture()
const february = scope("2026-02-01", "2026-02-28")

describe("calculateOperations", () => {
  it("counts one failed payment in failures, the success rate, and at-risk customers", () => {
    const withFailure = calculateOperations(history, february)
    const withoutFailure = calculateOperations(
      {
        ...history,
        transactions: history.transactions.filter((transaction) => transaction.status !== "FAILED"),
      },
      february,
    )

    expect(withFailure.failedPayments).toEqual({ count: 1, amountCents: 400 })
    expect(withFailure.paymentSuccessRate).toBe(3 / 4)
    expect(atRiskCustomerIds(history, february)).toEqual(["cus_a", "cus_d", "cus_e"])

    expect(withoutFailure.failedPayments).toEqual({ count: 0, amountCents: 0 })
    expect(withoutFailure.paymentSuccessRate).toBe(1)
    expect(atRiskCustomerIds(withoutFailureHistory(history), february)).toEqual(["cus_d", "cus_e"])
    expect(withoutFailure.atRiskCustomers).toBe(2)
  })

  it("counts renewals in the range, refunds, downgrades, and scheduled cancellations", () => {
    expect(calculateOperations(history, february)).toEqual({
      failedPayments: { count: 1, amountCents: 400 },
      paymentSuccessRate: 3 / 4,
      upcomingRenewals: 3,
      atRiskCustomers: 3,
      refundRate: 0.1,
    })
  })

  it("limits payments, renewals, and at-risk customers to the selected plan", () => {
    expect(calculateOperations(history, scope("2026-02-01", "2026-02-28", "GROWTH"))).toEqual({
      failedPayments: { count: 0, amountCents: 0 },
      paymentSuccessRate: 1,
      upcomingRenewals: 1,
      atRiskCustomers: 1,
      refundRate: 0,
    })
    expect(atRiskCustomerIds(history, scope("2026-02-01", "2026-02-28", "STARTER"))).toEqual([
      "cus_a",
      "cus_d",
    ])
  })

  it("leaves the rates empty when the range has no charges", () => {
    const result = calculateOperations(history, scope("2026-05-01", "2026-05-31"))

    expect(result.failedPayments).toEqual({ count: 0, amountCents: 0 })
    expect(result.paymentSuccessRate).toBeNull()
    expect(result.refundRate).toBeNull()
    expect(result.upcomingRenewals).toBe(0)
    expect(result.atRiskCustomers).toBe(0)
  })
})

function withoutFailureHistory(source: MetricHistory): MetricHistory {
  return {
    ...source,
    transactions: source.transactions.filter((transaction) => transaction.status !== "FAILED"),
  }
}

function fixture(): MetricHistory {
  return {
    customers: [],
    subscriptions: [
      subscription("sub_a", "cus_a", "2026-02-15", false),
      subscription("sub_b", "cus_b", "2026-02-22", false),
      subscription("sub_c", "cus_c", "2026-02-20", false),
      subscription("sub_d", "cus_d", "2026-04-01", false),
      subscription("sub_e", "cus_e", "2026-02-28", true),
    ],
    events: [
      subscriptionEvent("sub_a", "cus_a", "STARTED", "STARTER", 1000, "2026-01-01"),
      subscriptionEvent("sub_b", "cus_b", "STARTED", "GROWTH", 2000, "2026-01-01"),
      subscriptionEvent("sub_c", "cus_c", "STARTED", "STARTER", 500, "2026-01-01"),
      subscriptionEvent("sub_c", "cus_c", "CANCELED", "STARTER", 0, "2026-02-05"),
      subscriptionEvent("sub_d", "cus_d", "STARTED", "GROWTH", 2000, "2026-01-01"),
      subscriptionEvent("sub_d", "cus_d", "DOWNGRADED", "STARTER", 800, "2026-02-12"),
      subscriptionEvent("sub_e", "cus_e", "STARTED", "SCALE", 3000, "2026-01-01"),
    ],
    transactions: [
      payment("sub_a", "cus_a", 1000, "SUCCEEDED", "2026-02-01"),
      payment("sub_b", "cus_b", 500, "SUCCEEDED", "2026-02-08"),
      payment("sub_a", "cus_a", 400, "FAILED", "2026-02-10"),
      payment("sub_a", "cus_a", 250, "REFUNDED", "2026-02-15"),
      payment("sub_a", "cus_a", 1000, "SUCCEEDED", "2026-02-20"),
    ],
  }
}

function scope(from: string, to: string, plan: PlanFilter = "ALL"): MetricScope {
  return {
    from: utc(from),
    to: utc(to),
    period: "month",
    plan,
  }
}

function utc(day: string) {
  return new Date(`${day}T00:00:00.000Z`)
}

function subscription(
  id: string,
  customerId: string,
  currentPeriodEnd: string,
  cancelAtPeriodEnd: boolean,
): MetricSubscription {
  return { id, customerId, currentPeriodEnd: utc(currentPeriodEnd), cancelAtPeriodEnd }
}

function subscriptionEvent(
  subscriptionId: string,
  customerId: string,
  type: SubscriptionEventType,
  plan: Plan,
  mrrCents: number,
  occurredAt: string,
): MetricEvent {
  return { subscriptionId, customerId, type, plan, mrrCents, occurredAt: utc(occurredAt) }
}

function payment(
  subscriptionId: string,
  customerId: string,
  amountCents: number,
  status: TransactionStatus,
  occurredAt: string,
): MetricTransaction {
  return { subscriptionId, customerId, amountCents, status, occurredAt: utc(occurredAt) }
}
