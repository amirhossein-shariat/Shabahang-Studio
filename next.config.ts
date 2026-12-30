import type { NextConfig } from "next";

/** Security and caching headers (also good for SEO: HTTPS-only, no sniffing, safe referrers). */
const CSP = [
  "default-src 'self'", "script-src 'self' 'unsafe-inline'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self' data:",
  "connect-src 'self'", "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'", "object-src 'none'",
].join("; ");

const SECURITY = [
  ...(process.env.NODE_ENV === "production" ? [{ key: "Content-Security-Policy", value: CSP }] : []),
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  // the server builds while it is serving the site: one worker there, so the running site keeps CPU and memory
  ...(process.env.BUILD_CPUS ? { experimental: { cpus: Number(process.env.BUILD_CPUS) } } : {}),
  serverExternalPackages: ["pg", "nodemailer"],
  poweredByHeader: false,
  compress: false, // Caddy compresses (zstd/gzip) in front of the app
  async redirects() {
    return [{ source: "/:lang(fa|en)/services/web", destination: "/:lang/services/website", permanent: true }];
  },
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY },
      { source: "/clients/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }] },
      { source: "/logo.png", headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }] },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
