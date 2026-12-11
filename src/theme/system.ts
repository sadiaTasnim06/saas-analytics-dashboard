import { createSystem, defaultConfig, defineConfig } from "@chakra-ui/react"

const config = defineConfig({
  globalCss: {
    body: {
      bg: "bg",
      color: "fg",
      fontFamily: "var(--font-body), sans-serif",
    },
  },
  theme: {
    tokens: {
      colors: {
        brand: {
          50: { value: "#f3f7fb" },
          100: { value: "#e4eef6" },
          200: { value: "#c5d9eb" },
          300: { value: "#96bad8" },
          400: { value: "#5d93bf" },
          500: { value: "#3b76a6" },
          600: { value: "#2c5d86" },
          700: { value: "#244b6c" },
          800: { value: "#1d3c56" },
          900: { value: "#152c40" },
          950: { value: "#0d1c2a" },
        },
      },
      fonts: {
        body: { value: "var(--font-body), sans-serif" },
        heading: { value: "var(--font-body), sans-serif" },
      },
      radii: {
        l1: { value: "0.375rem" },
        l2: { value: "0.5rem" },
        l3: { value: "0.75rem" },
      },
    },
    semanticTokens: {
      colors: {
        brand: {
          solid: {
            value: { base: "{colors.brand.600}", _dark: "{colors.brand.400}" },
          },
          contrast: { value: "{colors.white}" },
          fg: {
            value: { base: "{colors.brand.700}", _dark: "{colors.brand.200}" },
          },
          muted: {
            value: { base: "{colors.brand.200}", _dark: "{colors.brand.800}" },
          },
          subtle: {
            value: { base: "{colors.brand.100}", _dark: "{colors.brand.900}" },
          },
          emphasized: {
            value: { base: "{colors.brand.300}", _dark: "{colors.brand.700}" },
          },
          focusRing: { value: "{colors.brand.500}" },
        },
      },
    },
  },
})

export const system = createSystem(defaultConfig, config)
