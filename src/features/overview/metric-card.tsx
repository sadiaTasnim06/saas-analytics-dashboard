import { Button, Card, Skeleton, Stack, Text } from "@chakra-ui/react"

export function MetricCard({
  label,
  value,
  detail,
  empty,
  error,
  loading,
  onRetry,
}: {
  label: string
  value?: string
  detail?: string
  empty?: string
  error?: string
  loading: boolean
  onRetry: () => void
}) {
  return (
    <Card.Root>
      <Card.Body>
        <Stack gap="2">
          <Text color="fg.muted" fontSize="sm">
            {label}
          </Text>
          {loading ? <Skeleton height="8" width="28" /> : null}
          {!loading && error ? (
            <Stack gap="2">
              <Text role="alert" color="fg.error" fontSize="sm">
                {error}
              </Text>
              <Button size="sm" variant="outline" onClick={onRetry} alignSelf="start">
                Retry
              </Button>
            </Stack>
          ) : null}
          {!loading && !error && empty ? (
            <Text color="fg.muted" fontSize="sm">
              {empty}
            </Text>
          ) : null}
          {!loading && !error && !empty && value ? (
            <Text fontSize="2xl" fontWeight="semibold">
              {value}
            </Text>
          ) : null}
          {!loading && !error && !empty && detail ? (
            <Text color="fg.muted" fontSize="sm">
              {detail}
            </Text>
          ) : null}
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}
