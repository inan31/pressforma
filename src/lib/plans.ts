/** International subscription plans. Prices are placeholders until the owner sets real ones. */
export type PlanId = "monthly" | "yearly";
export const PLANS: { id: PlanId; name: string; price: number; per: string; note: string; badge?: string; features: string[] }[] = [
  {
    id: "monthly", name: "Monthly", price: 9, per: "/ month", note: "Billed every month. Cancel any time.",
    features: ["All costing tools (offset, gang, magazine, diary, box)", "Paper cutting & sheet layouts", "Quotation & cash memo PDFs", "Saved work, notes and orders", "Email & WhatsApp support"],
  },
  {
    id: "yearly", name: "Yearly", price: 90, per: "/ year", note: "Two months free compared to monthly.", badge: "Best value",
    features: ["Everything in Monthly", "2 months free", "Priority support", "Full ZIP backup of your data", "Early access to new tools"],
  },
];
export const planById = (id: string | null | undefined) => PLANS.find(p => p.id === id) ?? PLANS[0];
