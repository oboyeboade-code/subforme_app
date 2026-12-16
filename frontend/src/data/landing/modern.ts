import type { Faq, LandingNavLink, Step } from "@/data/types/landing";

export const MODERN_NAV: LandingNavLink[] = [
  { label: "How it works", href: "#how" },
  { label: "Vendors", href: "#vendors" },
  { label: "FAQ", href: "#faq" },
  { label: "For vendors", href: "/vendor-login" },
];

export const MODERN_STEPS: Step[] = [
  {
    iconName: "Wallet",
    title: "Buy a bundle",
    body: "Pick a vendor you visit often. Pay once for N uses — coffee, lunch, washes, anything.",
  },
  {
    iconName: "Mail",
    title: "Codes by email",
    body: "We send N single-use codes to your inbox in under 2 minutes. One code = one service.",
  },
  {
    iconName: "Zap",
    title: "Read & redeem",
    body: "At the counter, read out a code. Done in under 10 seconds. No network, no cash.",
  },
];

export const MODERN_FAQS: Faq[] = [
  {
    q: "What if my network fails?",
    a: "Your codes are already in your inbox. Read one out — no transfer needed.",
  },
  {
    q: "Can a code be used twice?",
    a: "No. Every code is single-use and locked to the issuing vendor.",
  },
  {
    q: "Can I refund unused codes?",
    a: "Not for cash. Unused value converts to Subforme coins, spendable elsewhere.",
  },
  {
    q: "How do I become a vendor?",
    a: "Vendors are invite-only. Reach out via the vendor portal and our team will onboard you.",
  },
];
