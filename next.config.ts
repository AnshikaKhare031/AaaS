import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "seyqdbdvcofdvgjxsvbt.supabase.co",
      },
      {
        protocol: "https",
        hostname: "buswdznodxyugbipflnc.supabase.co",
      },
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
      {
        protocol: "https",
        hostname: "*.googleusercontent.com",
      },
    ],
  },
  async redirects() {
    // Preserve links to retired collections.
    return [
      { source: "/crochet", destination: "/products", permanent: false },
      { source: "/mdf", destination: "/products", permanent: false },
      { source: "/magnets", destination: "/category/keychains", permanent: false },
      { source: "/pouches", destination: "/category/accessories", permanent: false },
      { source: "/rakhis", destination: "/category/accessories", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/:section(admin|profile|my-orders|login|signup|forgot-password|reset-password|cart|auth)/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Cache-Control", value: "private, no-store" }],
      },
      {
        source: "/api/:section(customer|auth|admin)/:path*",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
