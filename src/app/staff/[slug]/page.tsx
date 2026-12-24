import { Suspense } from "react";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { BackLink } from "@/components/back-link";
import { Brand } from "@/components/icons";
import { currentOwnerBusiness } from "@/owner/server";
import { getQueue } from "@/queue/server";
import { businessForPage } from "@/lib/current-slug";
import { isStaffOf } from "@/staff/server";
import { addWalkIn, setPriority, signInStaff, signOutStaff, staffAction } from "./actions";
import { PinForm, StaffScreen } from "./staff-client";

export default function StaffPage({ params }: PageProps<"/staff/[slug]">) {
  return (
    <Suspense fallback={<p className="lead">Loading…</p>}>
      <Staff params={params} />
    </Suspense>
  );
}

async function Staff({ params }: { params: PageProps<"/staff/[slug]">["params"] }) {
  const { slug: requested } = await params;
  await io(); // Queue reads use the current time, so render per request.
  const { slug } = await businessForPage(requested, (s) => `/staff/${s}`);
  const status = await getQueue().getStaffView(slug);
  if (!status) notFound();

  // The Owner opens this from their dashboard, so give them a way back to it.
  const isOwner = (await currentOwnerBusiness()) === slug;

  if (!(await isStaffOf(slug))) {
    return (
      <>
        <Brand />
        {isOwner ? <BackLink href={`/owner/${slug}`} label="Dashboard" /> : <BackLink href="/" label="Home" />}
        <h1 className="business">{status.businessName}</h1>
        <p className="lead">Staff only. Enter the Staff PIN to run the line.</p>
        <PinForm action={signInStaff.bind(null, slug)} />
      </>
    );
  }

  return (
    <>
      <div className="topbar">
        <Brand />
        <form action={signOutStaff.bind(null, slug)}>
          <button className="button-link" type="submit">Sign out</button>
        </form>
      </div>
      {isOwner && <BackLink href={`/owner/${slug}`} label="Dashboard" />}
      <h1 className="business">{status.businessName}</h1>
      <StaffScreen
        slug={slug}
        initial={status}
        act={staffAction.bind(null, slug)}
        prioritize={setPriority.bind(null, slug)}
        giveNumber={addWalkIn.bind(null, slug)}
      />
    </>
  );
}
