import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Door } from "@/components/door";
import { BackLink } from "@/components/back-link";
import { Brand } from "@/components/icons";
import { baseUrl } from "@/lib/base-url";
import { currentOwnerBusiness } from "@/owner/server";
import { PRICE_LINE } from "@/lib/pricing";
import { signUp } from "./actions";
import { SignUpForm } from "./signup-form";

export default function SignUpPage() {
  return (
    <Suspense fallback={null}>
      <SignUp />
    </Suspense>
  );
}

async function SignUp() {
  const slug = await currentOwnerBusiness();
  if (slug) redirect(`/owner/${encodeURIComponent(slug)}`);
  return (
    <>
      <Brand />
      <BackLink href="/" label="Home" />
      <Door
        words={
          <>
            <h1 className="business">Start your free trial</h1>
            <p className="lead">
              Get your shop&apos;s queue running in 2 minutes. Free for 14 days, then {PRICE_LINE}.
            </p>
          </>
        }
      >
        <SignUpForm action={signUp} baseUrl={await baseUrl()} />
        <p className="hint">
          Already on Pila? <Link href="/owner">Owner sign in</Link>
        </p>
      </Door>
    </>
  );
}
