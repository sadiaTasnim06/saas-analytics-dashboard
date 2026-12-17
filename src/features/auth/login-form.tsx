"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Button, Field, Input, Stack, Text } from "@chakra-ui/react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { INVALID_CREDENTIALS, loginSchema, type LoginInput } from "./login-schema"

export function LoginForm() {
  const router = useRouter()
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  })
  const { errors, isSubmitting } = form.formState

  async function onSubmit(values: LoginInput) {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    })
    if (response.ok) {
      router.push("/")
      router.refresh()
      return
    }

    const message = await readError(response)
    form.setError("root", {
      message: response.status === 401 ? INVALID_CREDENTIALS : message,
    })
  }

  return (
    <Stack asChild gap="4">
      <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
        <Field.Root invalid={Boolean(errors.email)}>
          <Field.Label>Email</Field.Label>
          <Input type="email" autoComplete="email" {...form.register("email")} />
          <Field.ErrorText>{errors.email?.message}</Field.ErrorText>
        </Field.Root>
        <Field.Root invalid={Boolean(errors.password)}>
          <Field.Label>Password</Field.Label>
          <Input type="password" autoComplete="current-password" {...form.register("password")} />
          <Field.ErrorText>{errors.password?.message}</Field.ErrorText>
        </Field.Root>
        {errors.root?.message ? (
          <Text role="alert" color="fg.error" fontSize="sm">
            {errors.root.message}
          </Text>
        ) : null}
        <Button type="submit" loading={isSubmitting}>
          Sign in
        </Button>
      </form>
    </Stack>
  )
}

async function readError(response: Response) {
  const body: unknown = await response.json().catch(() => null)
  if (
    typeof body === "object" &&
    body !== null &&
    "error" in body &&
    typeof body.error === "string"
  ) {
    return body.error
  }
  return "Something went wrong. Try again."
}
