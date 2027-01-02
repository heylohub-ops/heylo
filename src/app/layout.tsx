import type { Metadata } from "next";
import Script from "next/script";
import { siteConfig } from "@/config/site";
import "./globals.css";

const themeScript = `
(function () {
  try {
    var stored = localStorage.getItem('heylo-theme');
    var theme = stored === 'light' || stored === 'dark' ? stored : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
  } catch (_) {}
})();
`;

export const metadata: Metadata = {
  title: `${siteConfig.name} | ${siteConfig.tagline}`,
  description: siteConfig.description,
  icons: {
    icon: [
      { url: "/heylo-favicon-2027.ico", sizes: "48x48", type: "image/x-icon" },
      { url: "/heylo-icon-2027.png", sizes: "192x192", type: "image/png" },
    ],
    shortcut: [{ url: "/heylo-favicon-2027.ico", type: "image/x-icon" }],
    apple: [{ url: "/heylo-apple-icon-2027.png", sizes: "180x180", type: "image/png" }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="dark" className="h-full antialiased" suppressHydrationWarning>
      <body className="flex min-h-full flex-col bg-bg font-sans text-fg">
        <Script id="heylo-theme" strategy="beforeInteractive">
          {themeScript}
        </Script>
        {children}
      </body>
    </html>
  );
}
