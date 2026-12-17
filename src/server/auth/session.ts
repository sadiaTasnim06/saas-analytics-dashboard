import { createHash, randomBytes } from "node:crypto"
import { cookies } from "next/headers"
import type { CurrentUser, Role } from "@/features/auth/types"
import { getDb } from "@/server/db"
import { SESSION_COOKIE } from "./cookie"

const SESSION_DAYS = 14

export async function createSession(user: CurrentUser) {
  const token = randomBytes(32).toString("hex")
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000)

  await getDb().session.create({
    data: {
      id: `ses_${randomBytes(12).toString("hex")}`,
      userId: user.id,
      tokenHash: hashToken(token),
      role: user.role,
      expiresAt,
    },
  })

  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  })
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE)?.value
  if (!token) {
    return null
  }

  const session = await getDb().session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  })
  const role = session ? toRole(session.role) : null
  if (!session || !role || session.expiresAt.getTime() <= Date.now()) {
    if (session) {
      await getDb().session.delete({ where: { id: session.id } })
    }
    cookieStore.delete(SESSION_COOKIE)
    return null
  }

  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    role,
  }
}

export async function destroySession() {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE)?.value
  if (token) {
    await getDb().session.deleteMany({
      where: { tokenHash: hashToken(token) },
    })
  }
  cookieStore.delete(SESSION_COOKIE)
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex")
}

function toRole(role: string): Role | null {
  if (role === "ADMIN" || role === "ANALYST") {
    return role
  }
  return null
}
