import { Brand } from "@/components/icons";

// Shown for a mistyped or old link, e.g. a QR code from a shop that no longer uses Pila.
export default function NotFound() {
  return (
    <div className="stack">
      <Brand />
      <h1 className="business">We can&apos;t find that page.</h1>
      <p className="lead">
        Check the link, or scan the QR code at the shop again. Hindi namin mahanap ang page na ito. I-scan ulit
        ang QR code sa shop.
      </p>
    </div>
  );
}
