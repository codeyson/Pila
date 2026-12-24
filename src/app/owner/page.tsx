import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Door } from "@/components/door";
import { BackLink } from "@/components/back-link";
import { Brand } from "@/components/icons";
import { currentOwnerBusiness } from "@/owner/server";
import { signInOwner } from "./actions";
import { SignInForm } from "./forms";

export default function OwnerSignInPage() {
  return (
    <Suspense fallback={null}>
      <OwnerSignIn />
    </Suspense>
  );
}

async function OwnerSignIn() {
  const slug = await currentOwnerBusiness();
  if (slug) redirect(`/owner/${encodeURIComponent(slug)}`);
  return (
    <>
      <Brand />
      <BackLink href="/" label="Home" />
      <Door
        words={
          <>
            <h1 className="business">Owner sign in</h1>
            <p className="lead">See how your week is going, set the Staff PIN and print your QR code.</p>
          </>
        }
      >
        <SignInForm action={signInOwner} />
        <p className="hint">
          New to Pila? <Link href="/signup">Start a free 14-day trial</Link>
        </p>
      </Door>
    </>
  );
}
