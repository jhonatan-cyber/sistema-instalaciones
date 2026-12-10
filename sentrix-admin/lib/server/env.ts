import { z } from "zod"

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().url("DATABASE_URL must be a valid PostgreSQL URL"),
  NEXTAUTH_SECRET: z.string().min(24).optional(),
  NEXTAUTH_URL: z.string().url().optional(),
  AI_BASE_URL: z.string().url().optional(),
  AI_API_KEY: z.string().optional(),
  AI_MODEL: z.string().optional(),
})

let cachedEnv: z.infer<typeof serverEnvSchema> | null = null

export function getServerEnv() {
  if (cachedEnv) return cachedEnv

  const parsed = serverEnvSchema.safeParse(process.env)

  if (!parsed.success) {
    const message = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ")

    throw new Error(`Invalid server environment: ${message}`)
  }

  if (parsed.data.NODE_ENV === "production" && !parsed.data.NEXTAUTH_SECRET) {
    throw new Error("Invalid server environment: NEXTAUTH_SECRET is required in production")
  }

  cachedEnv = parsed.data
  return cachedEnv
}
