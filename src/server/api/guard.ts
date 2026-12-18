import { NextResponse } from "next/server"
import type { CurrentUser } from "@/features/auth/types"
import { getCurrentUser } from "@/server/auth/session"

export async function requireUser(): Promise<CurrentUser | NextResponse> {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 })
  }
  return user
}

export function requireAdmin(user: CurrentUser): NextResponse | null {
  if (user.role !== "ADMIN") {
    return NextResponse.json({ error: "You do not have access to this." }, { status: 403 })
  }
  return null
}

export function queryError(message: string) {
  return NextResponse.json({ error: message }, { status: 400 })
}
