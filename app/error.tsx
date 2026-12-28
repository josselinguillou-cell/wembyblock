"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="wrap doc">
      <h1>La page n’a pas pu s’afficher</h1>
      <p>Réessayez. Si le problème continue, revenez dans quelques minutes.</p>
      <button className="btn" onClick={reset}>
        Réessayer
      </button>
    </main>
  );
}
