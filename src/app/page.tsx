import Link from "next/link";
import { Brand, QrIcon } from "@/components/icons";
import { PRICE_LINE, PRICE_PESOS, SMS_PER_MONTH, TRIAL_DAYS } from "@/lib/pricing";
import { HomeTicket } from "./home-ticket";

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
          <div>
            <h1 id="hero-title">Let your customers wait anywhere.</h1>
            <p className="lead">They scan a QR code and get a text near their turn.</p>
            <div className="hero-actions">
              <Link className="button" href="/signup">
                Start free {TRIAL_DAYS}-day trial
              </Link>
              <Link className="button button-secondary" href="/owner">
                Owner sign in
              </Link>
            </div>
            <p className="hero-price">
              Free for {TRIAL_DAYS} days, then {PRICE_LINE}. Set up in 2 minutes.
            </p>
          </div>
          <div className="hero-stage">
            <HomeTicket />
          </div>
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

      <section className="wrap section section-first" aria-labelledby="day-title">
        <div className="section-head">
          <h2 id="day-title">How a day runs with Pila</h2>
          <p>Three screens, all in the browser. Nothing to install for you or your customers.</p>
        </div>
        <ol className="day">
          <li>
            <div className="day-piece" aria-hidden="true">
              <div className="mini-qr">
                <QrIcon />
              </div>
            </div>
            <span className="day-who">Your customer</span>
            <h3>Scans the poster and gets a number</h3>
            <p>No app and no sign-up. They sit down or run an errand, and get a text when they&apos;re almost up.</p>
          </li>
          <li>
            <div className="day-piece" aria-hidden="true">
              <div className="mini-key">
                <span className="button button-xl">Call next</span>
                <span className="label">Waiting: 6</span>
              </div>
            </div>
            <span className="day-who">Your staff</span>
            <h3>Tap Call next on any phone</h3>
            <p>They sign in with a Staff PIN. Skip a no-show and that customer gets 5 minutes to come back.</p>
          </li>
          <li>
            <div className="day-piece" aria-hidden="true">
              <div className="mini-tv">
                <span>Now serving</span>
                <strong>24</strong>
              </div>
            </div>
            <span className="day-who">Your TV</span>
            <h3>Shows who is being served</h3>
            <p>Open the display on any TV or tablet with a browser. It carries the QR code too.</p>
          </li>
        </ol>
      </section>

      <section className="wrap section" aria-labelledby="get-title">
        <div className="section-head">
          <h2 id="get-title">Everything a small shop needs</h2>
          <p>Made for barbers, clinics, repair shops and any counter with a line.</p>
        </div>
        <ul className="ledger">
          <li>
            <strong>One SMS near their turn</strong>
            <span>You choose how many people ahead. 3 works for most shops.</span>
          </li>
          <li>
            <strong>Phone alerts</strong>
            <span>Customers who turn them on are alerted on every call.</span>
          </li>
          <li>
            <strong>English and Tagalog</strong>
            <span>Customers switch language with one tap.</span>
          </li>
          <li>
            <strong>A printable QR poster</strong>
            <span>Print it from your dashboard and tape it by the door.</span>
          </li>
          <li>
            <strong>Numbers start at 1 each day</strong>
            <span>The line clears at midnight, with every phone number in it.</span>
          </li>
          <li>
            <strong>Your own link</strong>
            <span>Your shop&apos;s name in the address, and you can change it.</span>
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
                  <span>SMS included</span>
                  <span>{SMS_PER_MONTH} a month</span>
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
