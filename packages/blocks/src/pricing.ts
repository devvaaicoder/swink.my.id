export const PLAN_PRICES = { xrv: 29000, xlv: 59000 } as const;
export type PaidPlan = keyof typeof PLAN_PRICES;
