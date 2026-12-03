import type { NextConfig } from "next";

// Public bucket images (creator avatars/covers) are served from the project's Supabase host.
const supabaseHost = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").hostname;
  } catch {
    return null;
  }
})();

const nextConfig: NextConfig = {
  // Avatar/cover uploads go through a server action; the default limit is 1 MB.
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Placeholder portraits for demo talent. Replace with Supabase Storage host later.
    remotePatterns: [
      { protocol: "https", hostname: "i.pravatar.cc" },
      // Google account profile photos (copied into profiles.avatar_url on Google sign-in).
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      ...(supabaseHost ? [{ protocol: "https" as const, hostname: supabaseHost, pathname: "/storage/v1/object/public/**" }] : []),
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
