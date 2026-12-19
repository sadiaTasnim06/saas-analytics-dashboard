import { describe, expect, it } from "vitest"
import { formatCents, formatCount, formatRatio } from "./format"

describe("overview formatters", () => {
  it("shows cents as dollars", () => {
    expect(formatCents(2900)).toBe("$29.00")
    expect(formatCents(0)).toBe("$0.00")
  })

  it("shows a ratio as a percent", () => {
    expect(formatRatio(0.5)).toBe("50%")
    expect(formatRatio(0)).toBe("0%")
  })

  it("shows a count with grouping", () => {
    expect(formatCount(1200)).toBe("1,200")
  })
})
