import type { Metadata } from "next"
import { Source_Sans_3 } from "next/font/google"
import { EmotionRegistry } from "@/theme/emotion-registry"
import { Provider } from "@/theme/provider"

const bodyFont = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-body",
})

export const metadata: Metadata = {
  title: {
    default: "Wealthflow Analytics",
    template: "%s · Wealthflow Analytics",
  },
  description: "Monitor revenue, customers, subscriptions, and product usage.",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={bodyFont.variable} suppressHydrationWarning>
      <body>
        <EmotionRegistry>
          <Provider>{children}</Provider>
        </EmotionRegistry>
      </body>
    </html>
  )
}
