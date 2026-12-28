import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { HeroImage } from "./types";

/**
 * Photo de l'accueil, lue à la compilation : public/images/wemby-hero.png.
 * Sans ce fichier, l'accueil s'affiche sans joueur. Une image détourée (transparente) est posée telle quelle ;
 * une image à fond sombre est fondue dans la page.
 */
export function heroImage(): HeroImage | null {
  let b: Buffer;
  try { b = readFileSync(join(process.cwd(), "public/images/wemby-hero.png")); } catch { return null; }
  if (b.toString("latin1", 1, 4) !== "PNG") throw new Error("public/images/wemby-hero.png n'est pas un fichier PNG");
  // En-tête PNG : largeur, hauteur, puis type de couleur (4 et 6 : canal alpha ; tRNS : palette transparente)
  return { src: "/images/wemby-hero.png", width: b.readUInt32BE(16), height: b.readUInt32BE(20), cutout: [4, 6].includes(b[25]) || b.includes("tRNS") };
}
