import { Suspense } from "react";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { Brand } from "@/components/icons";
import { getQueue } from "@/queue/server";
import { isStaffOf } from "@/staff/server";
import { signInStaff, staffAction } from "./actions";
import { PinForm, StaffScreen } from "./staff-client";

export default function StaffPage({ params }: PageProps<"/staff/[slug]">) {
  return (
    <Suspense fallback={<p className="lead">Loading…</p>}>
      <Staff params={params} />
    </Suspense>
  );
}

async function Staff({ params }: { params: PageProps<"/staff/[slug]">["params"] }) {
  const { slug } = await params;
  await io(); // Queue reads use the current time, so render per request.
  const status = await getQueue().getQueueStatus(slug);
  if (!status) notFound();

  if (!(await isStaffOf(slug))) {
    return (
      <>
        <Brand />
        <h1 className="business">{status.businessName}</h1>
        <p className="lead">Staff only. Enter the Staff PIN to run the line.</p>
        <PinForm action={signInStaff.bind(null, slug)} />
      </>
    );
  }

  return (
    <>
      <Brand />
      <h1 className="business">{status.businessName}</h1>
      <StaffScreen slug={slug} initial={status} act={staffAction.bind(null, slug)} />
    </>
  );
}
