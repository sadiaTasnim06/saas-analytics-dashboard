import type { MetricPeriod, PlanFilter } from "@/server/metrics/types"

export const DEFAULT_FROM = "2025-12-01"
export const DEFAULT_TO = "2026-12-01"

export type ScopeParams = {
  from: string
  to: string
  period: MetricPeriod
  plan: PlanFilter
}

export type ScopeRead =
  | { ok: true; value: ScopeParams }
  | { ok: false; error: string; value: ScopeParams }

const PERIODS: MetricPeriod[] = ["day", "week", "month"]
const PLANS: PlanFilter[] = ["ALL", "STARTER", "GROWTH", "SCALE"]

export function defaultScope(): ScopeParams {
  return {
    from: DEFAULT_FROM,
    to: DEFAULT_TO,
    period: "month",
    plan: "ALL",
  }
}

export function readScope(params: URLSearchParams): ScopeRead {
  const fallback = defaultScope()
  const from = params.get("from") ?? fallback.from
  const to = params.get("to") ?? fallback.to
  const periodValue = params.get("period") ?? fallback.period
  const planValue = params.get("plan") ?? fallback.plan
  const period = isPeriod(periodValue) ? periodValue : fallback.period
  const plan = isPlan(planValue) ? planValue : fallback.plan
  const value = { from, to, period, plan }

  if (!isDay(from)) {
    return { ok: false, error: "Enter a valid start date.", value }
  }
  if (!isDay(to)) {
    return { ok: false, error: "Enter a valid end date.", value }
  }
  if (!isPeriod(periodValue)) {
    return { ok: false, error: "Choose day, week, or month.", value }
  }
  if (!isPlan(planValue)) {
    return { ok: false, error: "Choose a valid plan.", value }
  }
  if (from > to) {
    return {
      ok: false,
      error: "The start date must be on or before the end date.",
      value,
    }
  }

  return { ok: true, value }
}

export function scopeQuery(scope: ScopeParams) {
  return new URLSearchParams({
    from: `${scope.from}T00:00:00.000Z`,
    to: `${scope.to}T23:59:59.999Z`,
    period: scope.period,
    plan: scope.plan,
  }).toString()
}

export function scopeHref(pathname: string, scope: ScopeParams) {
  const params = new URLSearchParams({
    from: scope.from,
    to: scope.to,
    period: scope.period,
    plan: scope.plan,
  })
  return `${pathname}?${params.toString()}`
}

function isDay(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }
  const parsed = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value)
}

function isPeriod(value: string): value is MetricPeriod {
  return PERIODS.some((period) => period === value)
}

function isPlan(value: string): value is PlanFilter {
  return PLANS.some((plan) => plan === value)
}
