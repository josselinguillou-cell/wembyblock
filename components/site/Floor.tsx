"use client";
import { useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";
import { createFloor } from "@/lib/floor";

/** Parquet animé, fixe derrière toutes les pages. Image arrêtée si le visiteur a demandé moins d'animations. */
export function Floor() {
  const ref = useRef<HTMLCanvasElement>(null), still = useReducedMotion();
  useEffect(() => {
    const canvas = ref.current!, context = canvas.getContext("2d");
    if (!context) return;
    const floor = createFloor(context);
    let raf = 0, last = 0, scroll = scrollY;
    // Rien à dessiner sous la grande image de l'accueil, ni derrière une vidéo ouverte.
    const hidden = () => !!document.querySelector("dialog[open]") || (document.querySelector(".scene")?.getBoundingClientRect().bottom ?? 0) >= innerHeight;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const gap = now - last;
      // Téléphone : 30 images par seconde suffisent et ménagent la batterie.
      if ((innerWidth < 700 && gap < 30) || hidden()) return;
      last = now; scroll += (scrollY - scroll) * 0.12;
      floor.draw(Math.min(gap / 1000, 0.05), scroll);
    };
    const run = () => { cancelAnimationFrame(raf); if (!still && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const size = new ResizeObserver(() => { floor.resize(canvas.clientWidth, canvas.clientHeight, Math.min(devicePixelRatio, 1.5)); floor.draw(0, scroll); });
    size.observe(canvas); run();
    document.addEventListener("visibilitychange", run);
    return () => { cancelAnimationFrame(raf); size.disconnect(); document.removeEventListener("visibilitychange", run); };
  }, [still]);
  return <canvas ref={ref} aria-hidden="true" className="parquet" />;
}
