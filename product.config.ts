/** Everything a product changes first. Safe to import anywhere: no secrets here. */
export type Limits = { members: number; storageMb: number } & Record<string, number>;
export type Plan = {
  id: string;
  name: string;
  /** Shown to buyers. The amount charged is set in Stripe under the price id. */
  monthly: number;
  currency: string;
  /** Name of the environment variable that holds the Stripe price id. */
  stripePriceEnv?: string;
  limits: Limits;
};

export const product = {
  name: "Chairhold",
  /** Short, lower case. Used for cookies and file names. */
  slug: "chairhold",
  port: 5214,
  trialDays: 30,
  /** What a new workspace gets during its trial, and what a sample workspace gets. Chairs are counted by the month. */
  trial: { id: "trial", name: "Free trial", monthly: 0, currency: "USD", limits: { members: 5, storageMb: 200, chairs: 40 } } as Plan,
  plans: [
    { id: "station", name: "One station", monthly: 390, currency: "USD", stripePriceEnv: "STRIPE_PRICE_STATION", limits: { members: 25, storageMb: 5000, chairs: 250 } },
    { id: "network", name: "Several stations", monthly: 1250, currency: "USD", stripePriceEnv: "STRIPE_PRICE_NETWORK", limits: { members: 150, storageMb: 40000, chairs: 1500 } },
  ] as Plan[],
  uploads: {
    maxMb: 20,
    /** Checked against the bytes of the file, not its name. */
    types: ["application/pdf", "image/png", "image/jpeg", "image/webp", "text/csv", "text/plain",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
  },
};
