/** Central metadata and contact addresses for the legal pages. */
export const legalConfig = {
  productName: "HEYLO",
  legalName: "HEYLO (Pvt) Ltd",
  country: "Pakistan",
  supportEmail: "support.heylo@gmail.com",
  privacyEmail: "privacy@heylo.pk",
  lastUpdated: "3 December 2026",
} as const;

export const legalLinks = [
  {
    href: "/terms",
    label: "Terms & Conditions",
    blurb: "Using HEYLO, booking a star and receiving your video.",
  },
  {
    href: "/privacy",
    label: "Privacy Policy",
    blurb: "What we collect, why we collect it and the choices you have.",
  },
  {
    href: "/refunds",
    label: "Refund Policy",
    blurb: "Cancellations, late deliveries and how refunds are handled.",
  },
] as const;
