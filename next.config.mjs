const dev = process.env.NODE_ENV === "development";

// Même valeur par défaut que dans lib/site.ts
const portraits = process.env.NEXT_PUBLIC_PORTRAITS || "https://cdn.nba.com/";

const csp = (images = "") => [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${/^https:\/\//.test(portraits) ? ` ${new URL(portraits).origin}` : ""}${images}`,
  "font-src 'self'",
  `connect-src 'self'${dev ? " ws:" : ""}`,
  process.env.NEXT_PUBLIC_YOUTUBE === "0" ? "frame-src 'none'" : "frame-src https://www.youtube-nocookie.com https://player.bilibili.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");
const cspHeader = (images) => ({ key: "Content-Security-Policy", value: csp(images) });

/** @type {import('next').NextConfig} */
const config = {
  // Le classement est ouvert sur les aperçus, et en ligne seulement avec CLASSEMENT=1.
  env: { NEXT_PUBLIC_RANKING: process.env.VERCEL_ENV === "preview" || process.env.CLASSEMENT === "1" ? "1" : "" },
  poweredByHeader: false,
  // Une seule adresse publique : www renvoie vers le domaine nu.
  async redirects() {
    return [
      { source: "/:path*", has: [{ type: "host", value: "www.wembyblock.com" }], destination: "https://wembyblock.com/:path*", permanent: true },
      { source: "/essai/classement.html", destination: "/jeux/classement.html", permanent: false },
      ...Object.entries({ jeu: "videur", caisse: "caissier", stock: "magasinier", depannage: "depanneur", livraison: "livreur", espace: "astronaute", atelier: "menuisier" }).map(([avant, id]) => ({ source: `/essai/${avant}.html`, destination: `/jeux/${id}.html`, permanent: false })),
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          cspHeader(),
          { key: "Strict-Transport-Security", value: "max-age=63072000" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      // Page privée : miniatures YouTube et Bilibili autorisées, jamais référencée. robots.txt en interdit aussi l'exploration.
      { source: "/admin-classement", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }] },
      { source: "/admin-videos", headers: [cspHeader(" https://i.ytimg.com https://*.hdslb.com"), { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }] },
      { source: "/data/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=300, stale-while-revalidate=86400" }] },
      // Une vidéo publiée depuis /admin-videos est visible dès la fin du déploiement.
      { source: "/data/video_overrides.json", headers: [{ key: "Cache-Control", value: "public, max-age=0, must-revalidate" }] },
    ];
  },
};

export default config;
