"use client"

import { Heading, SimpleGrid, Stack } from "@chakra-ui/react"
import type { ScopeParams } from "@/features/filters/scope"
import type { OperationalMetrics } from "@/server/metrics/types"
import { formatCents, formatCount, formatRatio } from "./format"
import { MetricCard } from "./metric-card"
import { useOperations } from "./use-operations"

export function OperationsGrid({ scope }: { scope: ScopeParams }) {
  const query = useOperations(scope)
  const error = query.error instanceof Error ? query.error.message : undefined

  return (
    <Stack gap="3">
      <Heading size="md">Operations</Heading>
      <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} gap="4">
        {operationCards(query.data).map((card) => (
          <MetricCard
            key={card.label}
            label={card.label}
            value={card.value}
            detail={card.detail}
            empty={card.empty}
            error={query.isError ? (error ?? "Could not load this view. Try again.") : undefined}
            loading={query.isPending}
            onRetry={() => {
              void query.refetch()
            }}
          />
        ))}
      </SimpleGrid>
    </Stack>
  )
}

type OperationCard = {
  label: string
  value?: string
  detail?: string
  empty?: string
}

function operationCards(metrics: OperationalMetrics | undefined): OperationCard[] {
  return [
    {
      label: "Failed payments",
      value: metrics ? formatCount(metrics.failedPayments.count) : undefined,
      detail: metrics ? `${formatCents(metrics.failedPayments.amountCents)} failed` : undefined,
    },
    {
      label: "Payment success rate",
      value:
        metrics?.paymentSuccessRate == null
          ? undefined
          : formatRatio(metrics.paymentSuccessRate),
      empty:
        metrics && metrics.paymentSuccessRate === null
          ? "No payment attempts in this range."
          : undefined,
    },
    {
      label: "Upcoming renewals",
      value: metrics ? formatCount(metrics.upcomingRenewals) : undefined,
    },
    {
      label: "At-risk customers",
      value: metrics ? formatCount(metrics.atRiskCustomers) : undefined,
    },
    {
      label: "Refund rate",
      value: metrics?.refundRate == null ? undefined : formatRatio(metrics.refundRate),
      empty:
        metrics && metrics.refundRate === null
          ? "No successful charges in this range."
          : undefined,
    },
  ]
}
