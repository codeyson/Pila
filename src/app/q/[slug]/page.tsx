import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getQueue } from "@/queue/server";
import { joinQueue } from "./actions";
import { JoinButton, ResumeTicket } from "./join-client";

// The page the Join QR opens. Joining is a button, not the page load itself,
// so link previews and double scans don't create Tickets.
export default function JoinPage({ params }: PageProps<"/q/[slug]">) {
  return (
    <Suspense fallback={<p className="muted">Loading…</p>}>
      <Join params={params} />
    </Suspense>
  );
}

async function Join({ params }: { params: PageProps<"/q/[slug]">["params"] }) {
  const { slug } = await params;
  const business = await getQueue().findBusiness(slug);
  if (!business) notFound();

  return (
    <>
      <ResumeTicket slug={business.slug} timezone={business.timezone} />
      <p className="brand">Pila</p>
      <h1 className="business">{business.name}</h1>
      <p className="muted">
        Get a number and you don&apos;t have to stay in line. Keep this page open and we&apos;ll
        show you when it&apos;s almost your turn.
      </p>
      <form action={joinQueue.bind(null, business.slug)}>
        <JoinButton />
      </form>
    </>
  );
}
