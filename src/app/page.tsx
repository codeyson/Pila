import type { Metadata } from "next";
import Link from "next/link";
import { Brand, QrIcon } from "@/components/icons";
import { KapilaFigure } from "@/kapila/figure";
import { CAST } from "@/kapila/kapila";
import { PRICE_PESOS, TRIAL_DAYS } from "@/lib/pricing";
import { DemoShop } from "./demo-shop";

// What a shop owner sees when the link is shared in Messenger.
export const metadata: Metadata = {
  title: "Pila: let your customers wait anywhere",
  description: "A virtual queue for clinics, barbers and small shops in the Philippines. Set up in 2 minutes.",
};

// The sales page for shop owners. Customers get their number only from the QR code
// in the shop, so there is deliberately no way to join a line from here.
export default function Home() {
  return (
    <div className="landing">
      <header className="wrap site-nav">
        <Brand />
        <nav className="site-nav-actions" aria-label="Account">
          <Link className="nav-link" href="/owner">
            Owner sign in
          </Link>
          <Link className="button button-inline" href="/signup">
            Start free trial
          </Link>
        </nav>
      </header>

      <div className="desk">
        <section className="wrap hero" aria-labelledby="hero-title">
          <div className="hero-words">
            <h1 id="hero-title">Let your customers wait anywhere.</h1>
            <div>
              <p className="lead">
                They scan a QR code and get a number on their phone. You tap one button. Go on, run the shop below.
              </p>
              <div className="hero-actions">
                <Link className="button" href="/signup">
                  Start free {TRIAL_DAYS}-day trial
                </Link>
              </div>
              <p className="hero-price">
                Then ₱{PRICE_PESOS} a month. Set up in 2 minutes.
              </p>
            </div>
          </div>
          <DemoShop />
        </section>
      </div>

      <div className="wrap">
        <aside className="customer-note" aria-label="For customers">
          <QrIcon />
          <p>
            <strong>Here to get a number?</strong> Scan the Pila QR code at the shop. Numbers are only given out
            there, so nobody can hold a place from home.
          </p>
        </aside>
      </div>

      <section className="wrap section section-first" aria-labelledby="cast-title">
        <div className="section-head">
          <h2 id="cast-title">Every number comes with a ka-pila</h2>
          <p>
            Each ticket gets a Philippine animal. When 24 comes up, the paniki is on the TV too, so even a child or a lola
            without her glasses knows whose turn it is.
          </p>
        </div>
        <ul className="cast">
          {CAST.map((animal, i) => (
            <li key={animal.id}>
              <KapilaFigure number={i + 1} />
              <span>{animal.name}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap section" aria-labelledby="get-title">
        <div className="section-head">
          <h2 id="get-title">Made for a real Filipino counter</h2>
          <p>For clinics, barbers, repair shops and anywhere people ask who&apos;s last in line.</p>
        </div>
        <ul className="ledger">
          <li>
            <strong>A priority lane</strong>
            <span>One tap puts a senior, PWD or pregnant customer first. Everyone else sees why.</span>
          </li>
          <li>
            <strong>No phone, no problem</strong>
            <span>Staff can give a walk-in number. A companion can follow it on their own phone.</span>
          </li>
          <li>
            <strong>An honest wait time</strong>
            <span>Worked out from how fast your own shop is moving, not a made-up number.</span>
          </li>
          <li>
            <strong>A TV that calls the number</strong>
            <span>Any TV or tablet with a browser. It rings, says the number and fills the screen.</span>
          </li>
          <li>
            <strong>Alerts on their phone</strong>
            <span>Customers who turn them on hear about every call, even outside the shop.</span>
          </li>
          <li>
            <strong>Your week in numbers</strong>
            <span>Your busiest hour, the usual wait, and how many customers said it was great.</span>
          </li>
          <li>
            <strong>English and Tagalog</strong>
            <span>Customers switch with one tap. Nothing to install and no account to make.</span>
          </li>
          <li>
            <strong>A poster, ready to print</strong>
            <span>Your shop&apos;s name and QR code on A4. Tape it by the door and you&apos;re open.</span>
          </li>
        </ul>
      </section>

      <div className="board">
        <section className="wrap section" aria-labelledby="price-title">
          <div className="bill">
            <p className="bill-figure">
              ₱{PRICE_PESOS}
              <small>a month</small>
            </p>
            <div className="bill-side">
              <h2 id="price-title">One plan. Try it free first.</h2>
              <ul className="bill-lines">
                <li>
                  <span>Free trial</span>
                  <span>{TRIAL_DAYS} days</span>
                </li>
                <li>
                  <span>Then</span>
                  <span>₱{PRICE_PESOS} a month</span>
                </li>
                <li>
                  <span>Customers and staff phones</span>
                  <span>As many as you like</span>
                </li>
                <li>
                  <span>Pay by</span>
                  <span>GCash, monthly</span>
                </li>
              </ul>
              <div>
                <Link className="button" href="/signup">
                  Start free {TRIAL_DAYS}-day trial
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>

      <footer className="wrap site-foot">
        <Brand />
        <p>A virtual queue for small shops in the Philippines.</p>
        <nav aria-label="Footer">
          <Link className="nav-link" href="/owner">
            Owner sign in
          </Link>
          <Link className="nav-link" href="/signup">
            Start free trial
          </Link>
        </nav>
      </footer>
    </div>
  );
}
