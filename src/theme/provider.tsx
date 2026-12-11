"use client"

import { ChakraProvider } from "@chakra-ui/react"
import type { ReactNode } from "react"
import { ColorModeProvider } from "@/theme/color-mode"
import { system } from "@/theme/system"
import { Toaster } from "@/theme/toaster"

export function Provider({ children }: { children: ReactNode }) {
  return (
    <ChakraProvider value={system}>
      <ColorModeProvider>
        {children}
        <Toaster />
      </ColorModeProvider>
    </ChakraProvider>
  )
}
