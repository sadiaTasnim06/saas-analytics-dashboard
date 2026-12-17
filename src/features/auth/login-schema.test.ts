import { describe, expect, it } from "vitest"
import { loginSchema } from "./login-schema"

describe("loginSchema", () => {
  it("asks for an email and a password", () => {
    const result = loginSchema.safeParse({ email: "  ", password: "" })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.message)).toEqual([
        "Enter an email.",
        "Enter a password.",
      ])
    }
  })

  it("rejects an email that is not an address", () => {
    const result = loginSchema.safeParse({ email: "avery", password: "wealthflow-demo" })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("Enter a valid email.")
    }
  })

  it("accepts a trimmed email and a password", () => {
    const result = loginSchema.safeParse({
      email: "  admin@wealthflow.dev  ",
      password: "wealthflow-demo",
    })

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.email).toBe("admin@wealthflow.dev")
    }
  })
})
