import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource-variable/oswald";
import "../globals.css";
import { icons } from "@/lib/icons";

export const metadata: Metadata = { title: "Vidéos", icons, robots: { index: false, follow: false, noarchive: true }, referrer: "same-origin" };
export const viewport: Viewport = { themeColor: "#07090C", colorScheme: "dark" };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <html lang="fr"><body>{children}</body></html>;
}
