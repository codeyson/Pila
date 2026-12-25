import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { Brand, QrIcon } from "@/components/icons";
import { KapilaFigure, PilotFigure } from "@/kapila/figure";
import { CAST } from "@/kapila/kapila";
import { Scene } from "@/components/scene";
import { TAGLINE } from "@/lib/brand";
import { PRICE_PESOS, TRIAL_DAYS } from "@/lib/pricing";
import { DemoShop } from "./demo-shop";

// What a shop owner sees when the link is shared in Messenger.
export const metadata: Metadata = {
  title: { absolute: "PilaPilot: let your customers wait anywhere" },
  description: "A virtual queue for clinics, barbers and small shops in the Philippines. Set up in 2 minutes.",
};

const ASKS = [
  {
    q: "What do I need to run it?",
    a: "One phone with internet and a printed QR poster. A TV or tablet that shows the number is nice to have, not required.",
  },
  {
    q: "What if a customer has no phone or data?",
    a: "Your staff give them a number with one tap, and you call it out as usual. Someone with them can follow it on another phone.",
  },
  {
    q: "What if a customer isn't there when called?",
    a: "Tap Skip and the line moves on. They have 5 minutes to come back, and then they go next.",
  },
  {
    q: "Do customers install anything?",
    a: "No. The QR code opens a web page with their number. There is no app and no account.",
  },
  {
    q: "What happens after the free trial?",
    a: `It's ₱${PRICE_PESOS} a month by GCash. If you don't pay, your line pauses until you do. Nothing is charged by itself.`,
  },
];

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
          <Link className="button button-inline nav-trial" href="/signup">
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
            <strong>Here to get a number?</strong> Scan the PilaPilot QR code at the shop. Numbers are only given out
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
            <Scene as="li" key={animal.id} style={{ "--i": i % 6 } as CSSProperties}>
              <KapilaFigure number={i + 1} />
              <span>{animal.name}</span>
            </Scene>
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

      <section className="wrap pilot-band" aria-labelledby="pilot-title">
        <Scene className="pilot-lands">
          <PilotFigure />
        </Scene>
        <div>
          <h2 id="pilot-title">{TAGLINE}</h2>
          <p>
            Meet the pilot. This Philippine eagle guides the line, so your staff can look after the customer in the chair
            instead of the crowd at the door.
          </p>
        </div>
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

      <section className="wrap section section-first" aria-labelledby="ask-title">
        <div className="section-head">
          <h2 id="ask-title">Before you start</h2>
          <p>What shop owners usually want to know.</p>
        </div>
        <div className="asks">
          {ASKS.map(({ q, a }) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="wrap site-foot">
        <Brand />
        <p>
          <strong>{TAGLINE}</strong> A virtual queue for small shops in the Philippines.
        </p>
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
