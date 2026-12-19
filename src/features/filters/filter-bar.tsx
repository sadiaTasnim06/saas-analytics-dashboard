import { Button, Field, Flex, Input, NativeSelect, Text } from "@chakra-ui/react"
import type { MetricPeriod, PlanFilter } from "@/server/metrics/types"
import { defaultScope, type ScopeParams } from "./scope"

const PERIODS: Array<{ value: MetricPeriod; label: string }> = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
]

const PLANS: Array<{ value: PlanFilter; label: string }> = [
  { value: "ALL", label: "All plans" },
  { value: "STARTER", label: "Starter" },
  { value: "GROWTH", label: "Growth" },
  { value: "SCALE", label: "Scale" },
]

export function FilterBar({
  scope,
  error,
  onChange,
}: {
  scope: ScopeParams
  error?: string
  onChange: (scope: ScopeParams) => void
}) {
  return (
    <Flex gap="3" wrap="wrap" align="end">
      <Field.Root maxW="44">
        <Field.Label>From</Field.Label>
        <Input
          type="date"
          value={isDayValue(scope.from) ? scope.from : ""}
          onChange={(event) => onChange({ ...scope, from: event.target.value })}
        />
      </Field.Root>
      <Field.Root maxW="44">
        <Field.Label>To</Field.Label>
        <Input
          type="date"
          value={isDayValue(scope.to) ? scope.to : ""}
          onChange={(event) => onChange({ ...scope, to: event.target.value })}
        />
      </Field.Root>
      <Field.Root maxW="36">
        <Field.Label>Period</Field.Label>
        <NativeSelect.Root>
          <NativeSelect.Field
            value={scope.period}
            onChange={(event) => {
              const period = PERIODS.find((item) => item.value === event.target.value)?.value
              if (period) {
                onChange({ ...scope, period })
              }
            }}
          >
            {PERIODS.map((period) => (
              <option key={period.value} value={period.value}>
                {period.label}
              </option>
            ))}
          </NativeSelect.Field>
          <NativeSelect.Indicator />
        </NativeSelect.Root>
      </Field.Root>
      <Field.Root maxW="40">
        <Field.Label>Plan</Field.Label>
        <NativeSelect.Root>
          <NativeSelect.Field
            value={scope.plan}
            onChange={(event) => {
              const plan = PLANS.find((item) => item.value === event.target.value)?.value
              if (plan) {
                onChange({ ...scope, plan })
              }
            }}
          >
            {PLANS.map((plan) => (
              <option key={plan.value} value={plan.value}>
                {plan.label}
              </option>
            ))}
          </NativeSelect.Field>
          <NativeSelect.Indicator />
        </NativeSelect.Root>
      </Field.Root>
      {error ? (
        <Flex direction="column" gap="2" pb="1">
          <Text role="alert" color="fg.error" fontSize="sm">
            {error}
          </Text>
          <Button size="sm" variant="outline" onClick={() => onChange(defaultScope())}>
            Use the default range
          </Button>
        </Flex>
      ) : null}
    </Flex>
  )
}

function isDayValue(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
}
