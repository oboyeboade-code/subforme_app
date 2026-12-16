import type { Faq, LandingNavLink, LandingStep } from "@/data/types/landing";

export const LANDING_NAV: LandingNavLink[] = [
  { label: "FAQs", href: "#faqs" },
  { label: "Vendor Login", href: "/editorial/vendor-login" },
  { label: "Providers", href: "#providers" },
  { label: "Register", href: "/editorial/register" },
];

export const LANDING_STEPS: LandingStep[] = [
  {
    no: "01",
    title: "Buy a bundle",
    body: "Pick a vendor you visit often. Pay once for N uses — lunches, washes, coffees, groceries.",
    accent: "text-print-red",
    rule: "bg-print-red",
  },
  {
    no: "02",
    title: "Codes by email",
    body: "We email you N single-use codes within two minutes. One code equals one service unit.",
    accent: "text-print-orange",
    rule: "bg-print-orange",
  },
  {
    no: "03",
    title: "Show & redeem",
    body: "At the counter, read out a code. The vendor redeems it in seconds. No network. No cash. No struggle.",
    accent: "text-print-green",
    rule: "bg-print-green",
  },
];

export const LANDING_FAQS: Faq[] = [
  {
    q: "What happens if my network fails at the counter?",
    a: "Nothing. Your codes are already in your inbox from the moment you bought the bundle. Read one out and you're done — no transfer required at point of sale.",
  },
  {
    q: "Can I get a cash refund on unused codes?",
    a: "Not in v1. We don't issue cash refunds. If a provider exits the platform, your unused value converts to Subforme coins you can spend with another provider.",
  },
  {
    q: "What if I lose the email with my codes?",
    a: "Contact support and we'll resend it. A future release will let you reveal codes inside the app for extra convenience.",
  },
  {
    q: "Can a code be used twice or at the wrong vendor?",
    a: "No. Every code is single-use and locked to the issuing provider. Once redeemed, it flips from unused to used and can never be reused.",
  },
  {
    q: "How do I become a provider on Subforme?",
    a: "Subforme is invite-only in v1. Our admin team onboards each provider and sets up their services. Reach out via the Vendor Login link to start a conversation.",
  },
];
