import Link from "next/link";

export default function NotFound() {
  return (
    <main className="wrap doc">
      <h1>Tir contré</h1>
      <p>Cette page n’existe pas ou a changé d’adresse.</p>
      <p>
        <Link href="/">Retour aux statistiques</Link>
      </p>
    </main>
  );
}
