import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Placeholder portraits for demo talent. Replace with Supabase Storage host later.
    remotePatterns: [
      { protocol: "https", hostname: "i.pravatar.cc" },
      // Google account profile photos (copied into profiles.avatar_url on Google sign-in).
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [
      { source: "/c", destination: "/categories", permanent: false },
      { source: "/favourites", destination: "/saved", permanent: false },
      { source: "/favorites", destination: "/saved", permanent: false },
    ];
  },
};

export default nextConfig;
