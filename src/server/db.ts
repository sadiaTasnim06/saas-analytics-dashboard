import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "@/generated/prisma/client"

export function createDb(connectionString = process.env.DATABASE_URL) {
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set")
  }

  return new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  })
}

const globalForDb = globalThis as unknown as { db?: ReturnType<typeof createDb> }

export function getDb() {
  globalForDb.db ??= createDb()
  return globalForDb.db
}
