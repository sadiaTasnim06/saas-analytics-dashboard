import { NextResponse } from "next/server"
import { INVALID_CREDENTIALS, loginSchema } from "@/features/auth/login-schema"
import { authenticate } from "@/server/auth/credentials"
import { createSession } from "@/server/auth/session"

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null)
  const parsed = loginSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Enter a valid email and password." },
      { status: 400 },
    )
  }

  const user = await authenticate(parsed.data.email, parsed.data.password)
  if (!user) {
    return NextResponse.json({ error: INVALID_CREDENTIALS }, { status: 401 })
  }

  await createSession(user)
  return NextResponse.json({ ok: true })
}
