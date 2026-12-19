"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { readScope, scopeHref, type ScopeParams } from "./scope"

export function useMetricScope() {
  const params = useSearchParams()
  const pathname = usePathname()
  const router = useRouter()
  const scope = readScope(params)

  function setScope(next: ScopeParams) {
    const href = scopeHref(pathname, next)
    if (`${pathname}?${params.toString()}` === href) {
      return
    }
    router.push(href)
  }

  return { scope, setScope }
}
