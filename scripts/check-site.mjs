#!/usr/bin/env node
// Signale ce qui reste à compléter avant la mise en ligne.
import { existsSync, readFileSync } from "node:fs";
import { site } from "../lib/site.ts";

if (existsSync(".env.local"))
  for (const l of readFileSync(".env.local", "utf8").split("\n")) {
    const m = /^([A-Z_]+)=(.*)$/.exec(l.trim());
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
const todo = [];
if (!process.env.BDL_API_KEY) todo.push("BDL_API_KEY : clé BALLDONTLIE (sans elle, le bandeau suit le calendrier local)");
if (!site.host.name || !site.host.address) todo.push("lib/site.ts : nom et adresse de l'hébergeur (obligatoires)");
if (!site.editor.email) todo.push("lib/site.ts : adresse de contact");
if (!site.editor.nonProfessional)
  for (const k of ["name", "address", "phone", "registration", "publicationDirector"]) if (!site.editor[k]) todo.push(`lib/site.ts : editor.${k}`);
if (todo.length) {
  console.log(`À compléter avant la mise en ligne :\n- ${todo.join("\n- ")}`);
  process.exitCode = 1;
} else console.log("Rien à compléter.");
