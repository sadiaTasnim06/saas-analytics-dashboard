import { z } from "zod"
import type { MetricPeriod, MetricScope, PlanFilter } from "@/server/metrics/types"
import {
  CUSTOMER_STATUSES,
  SUBSCRIPTION_STATUSES,
  TRANSACTION_STATUSES,
  type CustomerQuery,
  type SortDirection,
  type SubscriptionQuery,
  type TransactionQuery,
} from "./types"

const PERIODS = ["day", "week", "month"] as const
const PLANS = ["STARTER", "GROWTH", "SCALE", "ALL"] as const
const DIRECTIONS = ["asc", "desc"] as const
const CUSTOMER_SORTS = ["name", "email", "company", "status", "signedUpAt"] as const
const SUBSCRIPTION_SORTS = [
  "customer",
  "plan",
  "status",
  "mrrCents",
  "startedAt",
  "currentPeriodEnd",
] as const
const TRANSACTION_SORTS = ["customer", "amountCents", "status", "occurredAt"] as const

export type ParseResult<T> = { ok: true; value: T } | { ok: false; error: string }

export function parseMetricScope(params: URLSearchParams): ParseResult<MetricScope> {
  const parsed = scopeSchema.safeParse(readScope(params))
  if (!parsed.success) {
    return { ok: false, error: firstError(parsed.error) }
  }

  return { ok: true, value: toScope(parsed.data) }
}

export function parseCustomerQuery(params: URLSearchParams): ParseResult<CustomerQuery> {
  const parsed = customerQuerySchema.safeParse(readCustomer(params))
  if (!parsed.success) {
    return { ok: false, error: firstError(parsed.error) }
  }

  const data = parsed.data
  return {
    ok: true,
    value: {
      scope: toScope(data),
      search: data.search,
      status: data.status,
      atRisk: data.atRisk === undefined ? undefined : data.atRisk === "true",
      sort: data.sort,
      direction: data.direction,
      page: data.page,
      pageSize: data.pageSize,
    },
  }
}

export function parseSubscriptionQuery(params: URLSearchParams): ParseResult<SubscriptionQuery> {
  const parsed = subscriptionQuerySchema.safeParse(readSubscription(params))
  if (!parsed.success) {
    return { ok: false, error: firstError(parsed.error) }
  }

  const data = parsed.data
  return {
    ok: true,
    value: {
      scope: toScope(data),
      search: data.search,
      status: data.status,
      sort: data.sort,
      direction: data.direction,
      page: data.page,
      pageSize: data.pageSize,
    },
  }
}

export function parseTransactionQuery(params: URLSearchParams): ParseResult<TransactionQuery> {
  const parsed = transactionQuerySchema.safeParse(readTransaction(params))
  if (!parsed.success) {
    return { ok: false, error: firstError(parsed.error) }
  }

  const data = parsed.data
  return {
    ok: true,
    value: {
      scope: toScope(data),
      search: data.search,
      status: data.status,
      sort: data.sort,
      direction: data.direction,
      page: data.page,
      pageSize: data.pageSize,
    },
  }
}

const dateText = (missing: string, invalid: string) =>
  z.string().trim().min(1, missing).refine(isDate, invalid)

const scopeFields = {
  from: dateText("Enter a start date.", "Enter a valid start date."),
  to: dateText("Enter an end date.", "Enter a valid end date."),
  period: z.enum(PERIODS, { error: "Choose day, week, or month." }).default("month"),
  plan: z.enum(PLANS, { error: "Choose a valid plan." }).default("ALL"),
}

const scopeSchema = z.object(scopeFields).superRefine(rangeInOrder)

const customerQuerySchema = z
  .object({
    ...scopeFields,
    ...pageFields("asc"),
    sort: z.enum(CUSTOMER_SORTS, { error: "Choose a valid sort field." }).default("name"),
    status: z.enum(CUSTOMER_STATUSES, { error: "Choose a valid status." }).optional(),
    atRisk: z.enum(["true", "false"], { error: "Choose true or false for at-risk." }).optional(),
  })
  .superRefine(rangeInOrder)

const subscriptionQuerySchema = z
  .object({
    ...scopeFields,
    ...pageFields("asc"),
    sort: z.enum(SUBSCRIPTION_SORTS, { error: "Choose a valid sort field." }).default("currentPeriodEnd"),
    status: z.enum(SUBSCRIPTION_STATUSES, { error: "Choose a valid status." }).optional(),
  })
  .superRefine(rangeInOrder)

const transactionQuerySchema = z
  .object({
    ...scopeFields,
    ...pageFields("desc"),
    sort: z.enum(TRANSACTION_SORTS, { error: "Choose a valid sort field." }).default("occurredAt"),
    status: z.enum(TRANSACTION_STATUSES, { error: "Choose a valid status." }).optional(),
  })
  .superRefine(rangeInOrder)

function pageFields(direction: SortDirection) {
  return {
    search: z.string().trim().default(""),
    page: z.coerce
      .number({ error: "Enter a valid page." })
      .int("Enter a valid page.")
      .min(1, "Enter a valid page.")
      .max(10000, "Enter a valid page.")
      .default(1),
    pageSize: z.coerce
      .number({ error: "Enter a valid page size." })
      .int("Enter a valid page size.")
      .min(1, "Enter a valid page size.")
      .max(100, "Enter a valid page size.")
      .default(20),
    direction: z.enum(DIRECTIONS, { error: "Choose ascending or descending." }).default(direction),
  }
}

function rangeInOrder(
  value: { from: string; to: string },
  ctx: z.RefinementCtx,
) {
  if (!isDate(value.from) || !isDate(value.to)) {
    return
  }
  if (Date.parse(value.from) > Date.parse(value.to)) {
    ctx.addIssue({
      code: "custom",
      message: "The start date must be on or before the end date.",
      path: ["from"],
    })
  }
}

function readScope(params: URLSearchParams) {
  return {
    from: params.get("from") ?? "",
    to: params.get("to") ?? "",
    period: optional(params, "period"),
    plan: optional(params, "plan"),
  }
}

function readCustomer(params: URLSearchParams) {
  return {
    ...readScope(params),
    ...readPage(params),
    sort: optional(params, "sort"),
    status: optional(params, "status"),
    atRisk: optional(params, "atRisk"),
  }
}

function readSubscription(params: URLSearchParams) {
  return {
    ...readScope(params),
    ...readPage(params),
    sort: optional(params, "sort"),
    status: optional(params, "status"),
  }
}

function readTransaction(params: URLSearchParams) {
  return {
    ...readScope(params),
    ...readPage(params),
    sort: optional(params, "sort"),
    status: optional(params, "status"),
  }
}

function readPage(params: URLSearchParams) {
  return {
    search: optional(params, "search"),
    page: optional(params, "page"),
    pageSize: optional(params, "pageSize"),
    direction: optional(params, "direction"),
  }
}

function optional(params: URLSearchParams, key: string) {
  const value = params.get(key)
  return value === null ? undefined : value
}

function toScope(value: {
  from: string
  to: string
  period: MetricPeriod
  plan: PlanFilter
}): MetricScope {
  return {
    from: new Date(value.from),
    to: new Date(value.to),
    period: value.period,
    plan: value.plan,
  }
}

function isDate(value: string) {
  return value.trim() !== "" && !Number.isNaN(Date.parse(value))
}

function firstError(error: z.ZodError) {
  return error.issues[0]?.message ?? "Check the query parameters."
}
