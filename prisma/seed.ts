import "dotenv/config"
import bcrypt from "bcrypt"
import { createDb } from "../src/server/db"
import {
  DEMO_CUSTOMER_COUNT,
  DEMO_PASSWORD,
  buildDemoData,
  type DemoData,
} from "./demo-data"

const demoUsers = [
  {
    id: "usr_admin",
    email: "admin@wealthflow.dev",
    name: "Avery Chen",
    role: "ADMIN" as const,
  },
  {
    id: "usr_analyst",
    email: "analyst@wealthflow.dev",
    name: "Jordan Patel",
    role: "ANALYST" as const,
  },
]

async function main() {
  const db = createDb()

  try {
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10)
    await replaceDemo(db, passwordHash)
    const firstCounts = await counts(db)
    await replaceDemo(db, passwordHash)
    const secondCounts = await counts(db)

    if (JSON.stringify(firstCounts) !== JSON.stringify(secondCounts)) {
      throw new Error("Seeding twice changed the row counts")
    }

    await assertDemo(db, passwordHash)
    console.log("Seeded Wealthflow demo data", firstCounts)
  } finally {
    await db.$disconnect()
  }
}

async function replaceDemo(
  db: ReturnType<typeof createDb>,
  passwordHash: string,
) {
  const demo = buildDemoData()

  await db.$transaction(async (tx) => {
    await tx.transaction.deleteMany()
    await tx.subscriptionEvent.deleteMany()
    await tx.subscription.deleteMany()
    await tx.session.deleteMany()
    await tx.customer.deleteMany()
    await tx.user.deleteMany()

    await tx.user.createMany({
      data: demoUsers.map((user) => ({ ...user, passwordHash })),
    })
    await tx.customer.createMany({ data: demo.customers })
    await tx.subscription.createMany({ data: demo.subscriptions })
    await tx.subscriptionEvent.createMany({ data: demo.events })
    await tx.transaction.createMany({ data: demo.transactions })
  })
}

async function counts(db: ReturnType<typeof createDb>) {
  const [users, customers, subscriptions, events, transactions] = await Promise.all([
    db.user.count(),
    db.customer.count(),
    db.subscription.count(),
    db.subscriptionEvent.count(),
    db.transaction.count(),
  ])

  return { users, customers, subscriptions, events, transactions }
}

async function assertDemo(db: ReturnType<typeof createDb>, passwordHash: string) {
  const demo = buildDemoData()
  expectStory(demo)

  const customerCount = await db.customer.count()
  if (customerCount !== DEMO_CUSTOMER_COUNT) {
    throw new Error(`Expected ${DEMO_CUSTOMER_COUNT} customers, found ${customerCount}`)
  }

  const admin = await db.user.findUniqueOrThrow({
    where: { email: "admin@wealthflow.dev" },
  })
  const analyst = await db.user.findUniqueOrThrow({
    where: { email: "analyst@wealthflow.dev" },
  })
  if (admin.role !== "ADMIN" || analyst.role !== "ANALYST") {
    throw new Error("Demo users have the wrong roles")
  }
  if (!(await bcrypt.compare(DEMO_PASSWORD, passwordHash))) {
    throw new Error("Demo password does not match the stored hash")
  }

  const eventTypes = new Set(
    (await db.subscriptionEvent.groupBy({ by: ["type"] })).map((row) => row.type),
  )
  for (const type of ["STARTED", "UPGRADED", "DOWNGRADED", "REACTIVATED", "CANCELED"]) {
    if (!eventTypes.has(type as never)) {
      throw new Error(`Seed is missing ${type} subscription events`)
    }
  }

  const transactionStatuses = new Set(
    (await db.transaction.groupBy({ by: ["status"] })).map((row) => row.status),
  )
  for (const status of ["SUCCEEDED", "FAILED", "REFUNDED"]) {
    if (!transactionStatuses.has(status as never)) {
      throw new Error(`Seed is missing ${status} transactions`)
    }
  }

  const scheduledToCancel = await db.subscription.count({
    where: { cancelAtPeriodEnd: true },
  })
  if (scheduledToCancel === 0) {
    throw new Error("Seed is missing subscriptions set to cancel")
  }
}

function expectStory(demo: DemoData) {
  const withoutTrial = demo.customers.filter((customer) => customer.trialStartedAt === null)
  const trialOnly = demo.customers.filter(
    (customer) => customer.trialStartedAt !== null && customer.activatedAt === null,
  )
  const activatedIds = new Set(
    demo.customers
      .filter((customer) => customer.activatedAt !== null)
      .map((customer) => customer.id),
  )
  const subscribedIds = new Set(demo.subscriptions.map((subscription) => subscription.customerId))
  const activatedWithoutPayment = [...activatedIds].filter((id) => !subscribedIds.has(id))

  if (withoutTrial.length === 0 || trialOnly.length === 0 || activatedWithoutPayment.length === 0) {
    throw new Error("Seed is missing an unpaid stage of the signup funnel")
  }
}

main().catch((error: unknown) => {
  console.error(error)
  process.exit(1)
})
