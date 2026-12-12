import { Suspense } from "react"
import { PlaceholderPage } from "@/components/layout/placeholder-page"

export const metadata = {
  title: "Customer",
}

export default function CustomerPage({
  params,
}: PageProps<"/customers/[id]">) {
  return (
    <Suspense
      fallback={
        <PlaceholderPage
          title="Customer"
          description="Profile, subscription, and payments will appear here."
        />
      }
    >
      <CustomerPlaceholder params={params} />
    </Suspense>
  )
}

async function CustomerPlaceholder({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  return (
    <PlaceholderPage
      title="Customer"
      description={`Profile, subscription, and payments for ${id} will appear here.`}
    />
  )
}
