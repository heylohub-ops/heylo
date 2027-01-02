export const siteConfig = {
  name: "HEYLO",
  tagline: "Make it personal.",
  description:
    "Personalised video messages from the stars you love. Birthdays, celebrations, pep talks and more.",
  currency: "PKR",
  nav: [
    { label: "Categories", href: "/categories" },
    { label: "Explore stars", href: "/browse" },
    { label: "How it works", href: "/how-it-works" },
    { label: "For business", href: "/business" },
  ],
  paymentMethods: ["Bank Card"],
  localPaymentMethods: ["JazzCash", "Easypaisa"],
} as const;
