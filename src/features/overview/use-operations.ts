"use client"

import { useQuery } from "@tanstack/react-query"
import type { ScopeParams } from "@/features/filters/scope"
import { scopeQuery } from "@/features/filters/scope"
import { getOperations } from "@/lib/api-client"

export function useOperations(scope: ScopeParams) {
  return useQuery({
    queryKey: ["metrics", "operations", scopeQuery(scope)],
    queryFn: () => getOperations(scope),
  })
}
