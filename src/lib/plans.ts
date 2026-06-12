export type PlanKey = "starter" | "pro" | "business";

export type FeatureKey =
  | "dashboard"
  | "inbox"
  | "reservations"
  | "calendar"
  | "rooms"
  | "guests"
  | "reports"
  | "settings"
  | "subscription"
  | "marketing"
  | "micro_page"
  | "advanced_reports"
  | "api_access";

export interface PlanConfig {
  key: PlanKey;
  name: string;
  price: number | null; // null = custom pricing
  priceLabel: string;
  description: string;
  roomLimit: number; // Infinity for unlimited
  roomLimitLabel: string;
  features: FeatureKey[];
  /** Human-friendly bullet list shown on cards */
  bullets: string[];
  highlighted?: boolean;
}

const STARTER_FEATURES: FeatureKey[] = [
  "dashboard", "calendar", "reports", "rooms", "inbox", "reservations", "guests", "settings", "subscription",
];

const PRO_FEATURES: FeatureKey[] = [
  ...STARTER_FEATURES, "marketing", "micro_page", "advanced_reports",
];

const BUSINESS_FEATURES: FeatureKey[] = [
  ...PRO_FEATURES, "api_access",
];

export const PLANS: Record<PlanKey, PlanConfig> = {
  starter: {
    key: "starter",
    name: "Starter",
    price: 149,
    priceLabel: "€149",
    description: "For small properties getting started.",
    roomLimit: 10,
    roomLimitLabel: "Up to 10 rooms",
    features: STARTER_FEATURES,
    bullets: [
      "Up to 10 rooms",
      "Dashboard & calendar",
      "Reservations & guests",
      "Room management",
      "Inbox (WhatsApp / email)",
      "Basic reports",
      "Settings & email support",
    ],
  },
  pro: {
    key: "pro",
    name: "Pro",
    price: 249,
    priceLabel: "€249",
    description: "For growing hotels that need more.",
    roomLimit: 25,
    roomLimitLabel: "Up to 25 rooms",
    features: PRO_FEATURES,
    highlighted: true,
    bullets: [
      "Everything in Starter",
      "Up to 25 rooms",
      "Marketing campaigns",
      "Public micro-page",
      "Priority reports",
      "Advanced reports & analytics",
    ],
  },
  business: {
    key: "business",
    name: "Business",
    price: null,
    priceLabel: "Custom",
    description: "For established properties at scale.",
    roomLimit: Infinity,
    roomLimitLabel: "Unlimited rooms",
    features: BUSINESS_FEATURES,
    bullets: [
      "Everything in Pro",
      "Unlimited rooms",
      "API access",
      "Dedicated account manager",
      "Custom pricing & SLAs",
    ],
  },
};

export const PLAN_ORDER: PlanKey[] = ["starter", "pro", "business"];

export function planRank(p: PlanKey): number {
  return PLAN_ORDER.indexOf(p);
}

export function planHasFeature(plan: PlanKey, feature: FeatureKey): boolean {
  return PLANS[plan].features.includes(feature);
}

export function minPlanForFeature(feature: FeatureKey): PlanKey {
  return PLAN_ORDER.find(p => planHasFeature(p, feature)) ?? "business";
}
