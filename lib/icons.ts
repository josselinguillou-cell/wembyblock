import type { Metadata } from "next";

/** Toutes les icônes : cette liste remplace celle que Next.js tire du dossier app. scripts/generate_icons.py les produit depuis app/icon.svg. */
export const icons: Metadata["icons"] = {
  icon: [
    { url: "/favicon.ico", sizes: "16x16 32x32 48x48", type: "image/x-icon" },
    { url: "/icon.svg", sizes: "any", type: "image/svg+xml" },
    { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
  ],
  apple: { url: "/apple-icon.png", sizes: "180x180", type: "image/png" },
};
