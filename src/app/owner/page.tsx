import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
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
      <h1 className="business">Owner sign in</h1>
      <p className="lead">Manage your shop&apos;s line: alerts, the Staff PIN, and your QR code.</p>
      <SignInForm action={signInOwner} />
      <p className="hint">
        New to Pila? <Link href="/signup">Start a free 14-day trial</Link>
      </p>
    </>
  );
}
