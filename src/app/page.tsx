import { Brand } from "@/components/icons";

export default function Home() {
  return (
    <>
      <Brand />
      <h1 className="business">Skip the line.</h1>
      <p className="lead">
        Scan the Pila QR code at the shop to get your number. You can leave and we&apos;ll tell
        you when it&apos;s almost your turn.
      </p>
    </>
  );
}
