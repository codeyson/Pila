import Link from "next/link";
import { Brand } from "@/components/icons";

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
          Sign in to see today&apos;s line, print your QR poster, and open the Staff screen, the TV display and the
          customer page.
        </p>
        <Link className="button" href="/owner">
          Owner sign in
        </Link>
      </section>
    </div>
  );
}
