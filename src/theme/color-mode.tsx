"use client"

import { Button, ClientOnly, Skeleton } from "@chakra-ui/react"
import { ThemeProvider, useTheme, type ThemeProviderProps } from "next-themes"

const COLOR_MODE_STORAGE_KEY = "wealthflow-color-mode"

export function ColorModeProvider(props: ThemeProviderProps) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      disableTransitionOnChange
      storageKey={COLOR_MODE_STORAGE_KEY}
      {...props}
    />
  )
}

export function useColorMode() {
  const { resolvedTheme, setTheme } = useTheme()
  const colorMode = resolvedTheme === "dark" ? "dark" : "light"

  function toggleColorMode() {
    setTheme(colorMode === "dark" ? "light" : "dark")
  }

  return { colorMode, setColorMode: setTheme, toggleColorMode }
}

export function ColorModeButton() {
  const { colorMode, toggleColorMode } = useColorMode()
  const isDark = colorMode === "dark"

  return (
    <ClientOnly fallback={<Skeleton height="10" width="32" />}>
      <Button
        variant="outline"
        onClick={toggleColorMode}
        aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      >
        {isDark ? "Light mode" : "Dark mode"}
      </Button>
    </ClientOnly>
  )
}
