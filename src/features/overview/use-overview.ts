"use client"

import { useQuery } from "@tanstack/react-query"
import type { ScopeParams } from "@/features/filters/scope"
import { scopeQuery } from "@/features/filters/scope"
import { getOverview } from "@/lib/api-client"

export function useOverview(scope: ScopeParams) {
  return useQuery({
    queryKey: ["metrics", "overview", scopeQuery(scope)],
    queryFn: () => getOverview(scope),
  })
}
