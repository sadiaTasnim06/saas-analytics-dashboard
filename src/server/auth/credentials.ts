import bcrypt from "bcrypt"
import type { CurrentUser, Role } from "@/features/auth/types"
import { getDb } from "@/server/db"

export async function authenticate(email: string, password: string): Promise<CurrentUser | null> {
  const user = await getDb().user.findUnique({
    where: { email },
  })
  if (!user) {
    return null
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash)
  if (!passwordMatches) {
    return null
  }

  const role = toRole(user.role)
  if (!role) {
    return null
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role,
  }
}

function toRole(role: string): Role | null {
  if (role === "ADMIN" || role === "ANALYST") {
    return role
  }
  return null
}
