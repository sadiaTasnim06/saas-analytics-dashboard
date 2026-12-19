const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
})

const percent = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 1,
})

const count = new Intl.NumberFormat("en-US")

export function formatCents(cents: number) {
  return money.format(cents / 100)
}

export function formatRatio(ratio: number) {
  return percent.format(ratio)
}

export function formatCount(value: number) {
  return count.format(value)
}
