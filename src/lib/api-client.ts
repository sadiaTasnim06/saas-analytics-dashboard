import { z } from "zod"
import type { ScopeParams } from "@/features/filters/scope"
import { scopeQuery } from "@/features/filters/scope"
import type { OperationalMetrics, OverviewMetrics } from "@/server/metrics/types"

const ratioSchema = z.number().nullable()

const overviewSchema = z.object({
  mrrCents: z.number(),
  arrCents: z.number(),
  activeUsers: z.number(),
  subscriptions: z.number(),
  churnRate: ratioSchema,
  revenueGrowth: ratioSchema,
  arpuCents: z.number().nullable(),
  nrr: ratioSchema,
})

const operationsSchema = z.object({
  failedPayments: z.object({
    count: z.number(),
    amountCents: z.number(),
  }),
  paymentSuccessRate: ratioSchema,
  upcomingRenewals: z.number(),
  atRiskCustomers: z.number(),
  refundRate: ratioSchema,
})

export async function getOverview(scope: ScopeParams): Promise<OverviewMetrics> {
  return parseBody(await getJson(`/api/metrics/overview?${scopeQuery(scope)}`), overviewSchema, "overview")
}

export async function getOperations(scope: ScopeParams): Promise<OperationalMetrics> {
  return parseBody(
    await getJson(`/api/metrics/operations?${scopeQuery(scope)}`),
    operationsSchema,
    "operations",
  )
}

async function getJson(path: string): Promise<unknown> {
  let response: Response
  try {
    response = await fetch(path, { credentials: "same-origin" })
  } catch {
    throw new Error("Could not load this view. Try again.")
  }
  const body: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(readError(body, response.status))
  }
  return body
}

function parseBody<T>(body: unknown, schema: z.ZodType<T>, label: string): T {
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    throw new Error(`The ${label} response was not valid.`)
  }
  return parsed.data
}

function readError(body: unknown, status: number) {
  if (
    typeof body === "object" &&
    body !== null &&
    "error" in body &&
    typeof body.error === "string"
  ) {
    return body.error
  }
  if (status === 401) {
    return "Sign in required."
  }
  return "Could not load this view. Try again."
}
