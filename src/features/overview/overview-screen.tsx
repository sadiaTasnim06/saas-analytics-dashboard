"use client"

import { Heading, Stack, Text } from "@chakra-ui/react"
import { FilterBar } from "@/features/filters/filter-bar"
import { useMetricScope } from "@/features/filters/use-metric-scope"
import { KpiGrid } from "./kpi-grid"
import { OperationsGrid } from "./operations-grid"

export function OverviewScreen() {
  const { scope, setScope } = useMetricScope()

  return (
    <Stack gap="6">
      <Stack gap="1">
        <Heading size="lg">Overview</Heading>
        <Text color="fg.muted">
          Revenue, customers, and billing health for the selected range and plan.
        </Text>
      </Stack>
      <FilterBar
        scope={scope.value}
        error={scope.ok ? undefined : scope.error}
        onChange={setScope}
      />
      {scope.ok ? (
        <>
          <KpiGrid scope={scope.value} />
          <OperationsGrid scope={scope.value} />
        </>
      ) : null}
    </Stack>
  )
}
