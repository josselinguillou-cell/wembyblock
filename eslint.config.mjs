import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";

const config = [
  ...next,
  ...ts,
  { ignores: [".next/**", "next-env.d.ts"] },
  // L'heure, l'ancre de l'adresse et le stockage local n'existent que dans le navigateur : on les lit après le montage.
  { rules: { "react-hooks/set-state-in-effect": "off", "@typescript-eslint/no-unused-vars": ["warn", { ignoreRestSiblings: true }] } },
];
export default config;
