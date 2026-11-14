import Link from "next/link";

export default function NotFound() {
  return (
    <section className="section not-found-main" aria-labelledby="not-found-title">
      <div className="not-found-card">
        <p className="eyebrow">404 · Route not found</p>
        <h1 id="not-found-title">This marketplace path is not active.</h1>
        <p>
          Return to the DAAM demo to generate a fresh session, view the marketplace map, and activate the live layer.
        </p>
        <Link className="button button-primary" href="/">
          Return to the demo
        </Link>
      </div>
    </section>
  );
}
