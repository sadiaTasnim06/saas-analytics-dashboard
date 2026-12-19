import { Text } from "@chakra-ui/react"
import { Suspense } from "react"
import { OverviewScreen } from "@/features/overview/overview-screen"

export const metadata = {
  title: "Overview",
}

export default function OverviewPage() {
  return (
    <Suspense fallback={<Text color="fg.muted">Loading overview</Text>}>
      <OverviewScreen />
    </Suspense>
  )
}
