import { describe, expect, it } from "vitest"
import { defaultScope, readScope, scopeQuery } from "./scope"

describe("readScope", () => {
  it("uses the demo year when the URL has no filters", () => {
    expect(readScope(new URLSearchParams())).toEqual({ ok: true, value: defaultScope() })
  })

  it("keeps a valid range, period, and plan", () => {
    const result = readScope(
      new URLSearchParams("from=2026-01-01&to=2026-03-31&period=week&plan=GROWTH"),
    )

    expect(result).toEqual({
      ok: true,
      value: { from: "2026-01-01", to: "2026-03-31", period: "week", plan: "GROWTH" },
    })
  })

  it("rejects a start date after the end date", () => {
    const result = readScope(new URLSearchParams("from=2026-06-01&to=2026-01-01"))

    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error).toBe("The start date must be on or before the end date.")
    }
  })

  it("rejects an unknown plan", () => {
    const result = readScope(new URLSearchParams("plan=enterprise"))

    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error).toBe("Choose a valid plan.")
    }
  })
})

describe("scopeQuery", () => {
  it("sends the start of the first day and the end of the last day", () => {
    const query = new URLSearchParams(
      scopeQuery({ from: "2026-01-01", to: "2026-01-31", period: "month", plan: "ALL" }),
    )

    expect(query.get("from")).toBe("2026-01-01T00:00:00.000Z")
    expect(query.get("to")).toBe("2026-01-31T23:59:59.999Z")
  })
})
