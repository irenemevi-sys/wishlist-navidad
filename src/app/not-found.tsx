import Link from "next/link";

export default function NotFound() {
  return (
    <main className="gate">
      <section className="gate-card">
        <p className="mark" aria-hidden="true">
          ✦
        </p>
        <h1>
          Esta página <span>no está</span>
        </h1>
        <p className="lede">La lista de regalos sigue en la página principal.</p>
        <Link className="primary link-button" href="/">
          Volver a la wishlist
        </Link>
      </section>
    </main>
  );
}
