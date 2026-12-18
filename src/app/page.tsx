import Link from "next/link";
import { Brand } from "@/components/icons";
import { PRICE_LINE } from "@/lib/pricing";

export default function Home() {
  return (
    <div className="stack">
      <Brand />
      <h1 className="business">Skip the line.</h1>
      <p className="lead">
        Customers: scan the Pila QR code at the shop to get your number. You can leave and we&apos;ll tell you when
        it&apos;s almost your turn.
      </p>
      <section className="panel stack" aria-labelledby="for-shops">
        <h2 id="for-shops" className="panel-title">For shops</h2>
        <p className="lead">
          Give your customers a number by QR code and text them when it&apos;s almost their turn. Any shop can start
          in 2 minutes.
        </p>
        <p className="price">
          <strong>Free for 14 days</strong>, then {PRICE_LINE}.
        </p>
        <Link className="button" href="/signup">
          Start free 14-day trial
        </Link>
        <Link className="button button-secondary" href="/owner">
          Owner sign in
        </Link>
      </section>
    </div>
  );
}
