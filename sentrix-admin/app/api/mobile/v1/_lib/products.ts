const SENSITIVE_COST_FIELDS = new Set([
  "purchasePrice",
  "unitCost",
  "costPrice",
  "profit",
  "margin",
  "grossProfit",
  "netProfit",
  "password",
  "ci",
  "userCi",
  "phone",
  "userPhone",
  "email",
  "userEmail",
  "address",
  "userAddress",
  "accessToken",
  "refreshToken",
])

export function omitProductCost<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => omitProductCost(item)) as T
  }
  if (!value || typeof value !== "object" || value instanceof Date) return value

  return Object.fromEntries(
    Object.entries(value).flatMap(([key, nestedValue]) =>
      SENSITIVE_COST_FIELDS.has(key) ? [] : [[key, omitProductCost(nestedValue)]],
    ),
  ) as T
}