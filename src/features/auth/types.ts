export const ROLES = ["ADMIN", "ANALYST"] as const

export type Role = (typeof ROLES)[number]

export type CurrentUser = {
  id: string
  name: string
  email: string
  role: Role
}

export function roleLabel(role: Role) {
  if (role === "ADMIN") {
    return "Admin"
  }
  return "Analyst"
}
