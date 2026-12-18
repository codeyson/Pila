import { Suspense } from "react";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { getQueue } from "@/queue/server";
import { Brand, BellIcon } from "@/components/icons";
import { joinQueue } from "./actions";
import { JoinButton, ResumeTicket } from "./join-client";

// The page the Join QR opens. Joining is a button, not the page load itself,
// so link previews and double scans don't create Tickets.
export default function JoinPage({ params }: PageProps<"/q/[slug]">) {
  return (
    <Suspense fallback={<p className="lead">Loading…</p>}>
      <Join params={params} />
    </Suspense>
  );
}

async function Join({ params }: { params: PageProps<"/q/[slug]">["params"] }) {
  const { slug } = await params;
  await io(); // Queue reads use the current time, so render per request.
  const queue = getQueue();
  const business = await queue.findBusiness(slug);
  if (!business) notFound();
  const status = await queue.getQueueStatus(slug);

  if (status && !status.isOpen) {
    return (
      <>
        <ResumeTicket slug={business.slug} timezone={business.timezone} />
        <Brand />
        <h1 className="business">{business.name}</h1>
        <section className="card" data-tone="done">
          <p className="status">The line is closed for today.</p>
        </section>
        <p className="lead">Please come back tomorrow, or ask the staff if they can still take you.</p>
      </>
    );
  }

  return (
    <>
      <ResumeTicket slug={business.slug} timezone={business.timezone} />
      <Brand />
      <h1 className="business">{business.name}</h1>
      <p className="lead">
        Get a number and you don&apos;t have to stay in line. Sit down, run an errand, and come
        back when it&apos;s almost your turn.
      </p>
      <form action={joinQueue.bind(null, business.slug)}>
        <JoinButton />
      </form>
      <p className="hint">
        <BellIcon />
        Your ticket page shows how many people are ahead of you and tells you when to come back.
      </p>
    </>
  );
}
