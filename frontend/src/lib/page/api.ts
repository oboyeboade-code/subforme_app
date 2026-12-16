import { LANDING_FAQS, LANDING_NAV, LANDING_STEPS } from "@/data/landing/editorial";
import { MODERN_FAQS, MODERN_NAV, MODERN_STEPS } from "@/data/landing/modern";

export type {
  Offer,
  Voucher,
  Sub,
  BookedService,
  LandingNavLink,
  LandingStep,
  Step,
  Faq,
  ProviderCategoryCard,
  VendorCard,
  AppCategory,
  TopProvider,
  V3TopProvider,
  DashboardCartItem,
  WishlistItem,
  Provider,
  ProviderCategory,
  Service,
  CodeRow,
  Customer,
  AdminAccount,
  VendorProfile,
  VendorService,
} from "@/data/types";

const tick = <T>(value: T, ms = 0): Promise<T> =>
  ms > 0 ? new Promise((r) => setTimeout(() => r(value), ms)) : Promise.resolve(value);

/** Static landing content served through a promise API (swap for HTTP later). */
export const api = {
  getLandingNav: () => tick(LANDING_NAV),
  getLandingSteps: () => tick(LANDING_STEPS),
  getLandingFaqs: () => tick(LANDING_FAQS),

  getV3Nav: () => tick(MODERN_NAV),
  getV3Steps: () => tick(MODERN_STEPS),
  getV3Faqs: () => tick(MODERN_FAQS),
};
