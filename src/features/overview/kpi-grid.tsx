"use client"

import { Heading, SimpleGrid, Stack } from "@chakra-ui/react"
import type { ScopeParams } from "@/features/filters/scope"
import type { OverviewMetrics } from "@/server/metrics/types"
import { formatCents, formatCount, formatRatio } from "./format"
import { MetricCard } from "./metric-card"
import { useOverview } from "./use-overview"

export function KpiGrid({ scope }: { scope: ScopeParams }) {
  const query = useOverview(scope)
  const error = query.error instanceof Error ? query.error.message : undefined

  return (
    <Stack gap="3">
      <Heading size="md">Revenue and customers</Heading>
      <SimpleGrid columns={{ base: 1, md: 2, xl: 4 }} gap="4">
        {kpiCards(query.data).map((card) => (
          <MetricCard
            key={card.label}
            label={card.label}
            value={card.value}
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

type KpiCard = {
  label: string
  value?: string
  empty?: string
}

function kpiCards(metrics: OverviewMetrics | undefined): KpiCard[] {
  return [
    { label: "MRR", value: metrics ? formatCents(metrics.mrrCents) : undefined },
    { label: "ARR", value: metrics ? formatCents(metrics.arrCents) : undefined },
    {
      label: "Active users",
      value: metrics ? formatCount(metrics.activeUsers) : undefined,
    },
    {
      label: "Subscriptions",
      value: metrics ? formatCount(metrics.subscriptions) : undefined,
    },
    ratioCard("Churn rate", metrics?.churnRate, "No subscriptions were active at the start."),
    ratioCard(
      "Revenue growth",
      metrics?.revenueGrowth,
      "No collected revenue in the previous range.",
    ),
    {
      label: "ARPU",
      value: metrics?.arpuCents == null ? undefined : formatCents(metrics.arpuCents),
      empty:
        metrics && metrics.arpuCents === null ? "No active users in this range." : undefined,
    },
    ratioCard("NRR", metrics?.nrr, "No paying customers at the start."),
  ]
}

function ratioCard(label: string, ratio: number | null | undefined, empty: string): KpiCard {
  return {
    label,
    value: ratio == null ? undefined : formatRatio(ratio),
    empty: ratio === null ? empty : undefined,
  }
}
