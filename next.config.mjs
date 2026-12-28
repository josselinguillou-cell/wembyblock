const dev = process.env.NODE_ENV === "development";

// Même valeur par défaut que dans lib/site.ts
const portraits = process.env.NEXT_PUBLIC_PORTRAITS || "https://cdn.nba.com/";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${/^https:\/\//.test(portraits) ? ` ${new URL(portraits).origin}` : ""}`,
  "font-src 'self'",
  `connect-src 'self'${dev ? " ws:" : ""}`,
  process.env.NEXT_PUBLIC_YOUTUBE === "0" ? "frame-src 'none'" : "frame-src https://www.youtube-nocookie.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/** @type {import('next').NextConfig} */
const config = {
  poweredByHeader: false,
  // Une seule adresse publique : www renvoie vers le domaine nu.
  async redirects() {
    return [{ source: "/:path*", has: [{ type: "host", value: "www.wembyblock.com" }], destination: "https://wembyblock.com/:path*", permanent: true }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "Strict-Transport-Security", value: "max-age=63072000" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      { source: "/data/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=300, stale-while-revalidate=86400" }] },
    ];
  },
};

export default config;
