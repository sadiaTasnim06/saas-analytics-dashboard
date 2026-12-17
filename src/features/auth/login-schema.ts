import { z } from "zod"

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .superRefine((value, ctx) => {
      if (value.length === 0) {
        ctx.addIssue({ code: "custom", message: "Enter an email." })
        return
      }
      if (!z.email().safeParse(value).success) {
        ctx.addIssue({ code: "custom", message: "Enter a valid email." })
      }
    }),
  password: z.string().min(1, "Enter a password."),
})

export type LoginInput = z.infer<typeof loginSchema>

export const INVALID_CREDENTIALS = "Email or password is incorrect."
