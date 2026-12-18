import { describe, expect, it } from "vitest"
import {
  parseCustomerQuery,
  parseMetricScope,
  parseSubscriptionQuery,
  parseTransactionQuery,
} from "./params"

const range = "from=2026-01-01&to=2026-06-01"

describe("parseMetricScope", () => {
  it("uses month and all plans when those filters are omitted", () => {
    const result = parseMetricScope(new URLSearchParams(range))

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.value.period).toBe("month")
      expect(result.value.plan).toBe("ALL")
      expect(result.value.from.toISOString()).toBe("2026-01-01T00:00:00.000Z")
      expect(result.value.to.toISOString()).toBe("2026-06-01T00:00:00.000Z")
    }
  })

  it("keeps an explicit period and plan", () => {
    const result = parseMetricScope(new URLSearchParams(`${range}&period=week&plan=GROWTH`))

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.value.period).toBe("week")
      expect(result.value.plan).toBe("GROWTH")
    }
  })

  it("asks for a start date", () => {
    const result = parseMetricScope(new URLSearchParams("to=2026-06-01"))

    expect(result).toEqual({ ok: false, error: "Enter a start date." })
  })

  it("rejects a start date after the end date", () => {
    const result = parseMetricScope(new URLSearchParams("from=2026-06-01&to=2026-01-01"))

    expect(result).toEqual({
      ok: false,
      error: "The start date must be on or before the end date.",
    })
  })

  it("rejects an unknown plan", () => {
    const result = parseMetricScope(new URLSearchParams(`${range}&plan=enterprise`))

    expect(result).toEqual({ ok: false, error: "Choose a valid plan." })
  })
})

describe("list queries", () => {
  it("pages customers from the first page and can mark at-risk", () => {
    const result = parseCustomerQuery(
      new URLSearchParams(`${range}&search=%20acme%20&status=ACTIVE&atRisk=true`),
    )

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.value.search).toBe("acme")
      expect(result.value.status).toBe("ACTIVE")
      expect(result.value.atRisk).toBe(true)
      expect(result.value.sort).toBe("name")
      expect(result.value.direction).toBe("asc")
      expect(result.value.page).toBe(1)
      expect(result.value.pageSize).toBe(20)
    }
  })

  it("rejects a page size above 100", () => {
    const result = parseCustomerQuery(new URLSearchParams(`${range}&pageSize=101`))

    expect(result).toEqual({ ok: false, error: "Enter a valid page size." })
  })

  it("sorts subscriptions by renewal date unless another field is chosen", () => {
    const result = parseSubscriptionQuery(new URLSearchParams(range))

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.value.sort).toBe("currentPeriodEnd")
      expect(result.value.direction).toBe("asc")
    }
  })

  it("sorts transactions newest first", () => {
    const result = parseTransactionQuery(new URLSearchParams(`${range}&page=2&direction=asc`))

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.value.sort).toBe("occurredAt")
      expect(result.value.direction).toBe("asc")
      expect(result.value.page).toBe(2)
    }
  })

  it("rejects an unknown transaction status", () => {
    const result = parseTransactionQuery(new URLSearchParams(`${range}&status=PENDING`))

    expect(result).toEqual({ ok: false, error: "Choose a valid status." })
  })
})
