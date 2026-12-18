import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { io } from "next/cache";
import { Brand } from "@/components/icons";
import { currentOwnerBusiness } from "@/owner/server";
import { getQueue } from "@/queue/server";
import { signOutOwner, updateAlertThreshold, updateStaffPin } from "../actions";
import { StaffPinForm, ThresholdForm } from "../forms";
import { SubscriptionNotice } from "../subscription-notice";

export default function OwnerPage({ params }: PageProps<"/owner/[slug]">) {
  return (
    <Suspense fallback={null}>
      <Owner params={params} />
    </Suspense>
  );
}

async function Owner({ params }: { params: PageProps<"/owner/[slug]">["params"] }) {
  const { slug } = await params;
  await io(); // Stats use the current time, so render per request.
  if ((await currentOwnerBusiness()) !== slug) redirect("/owner");
  const queue = getQueue();
  const [business, stats] = await Promise.all([queue.findBusiness(slug), queue.getOwnerStats(slug)]);
  if (!business || !stats) notFound();
  const smsPercent = stats.smsMonthlyCap ? Math.min(100, Math.round((stats.smsThisMonth / stats.smsMonthlyCap) * 100)) : 100;

  return (
    <>
      <div className="topbar">
        <Brand />
        <form action={signOutOwner}>
          <button className="button-link" type="submit">Sign out</button>
        </form>
      </div>
      <h1 className="business">{business.name}</h1>
      <SubscriptionNotice access={stats.access} />

      <div className="stats">
        <div className="stat">
          <span className="label">Served today</span>
          <strong>{stats.servedToday}</strong>
        </div>
        <div className="stat">
          <span className="label">SMS this month</span>
          <strong>
            {stats.smsThisMonth}
            <span className="of"> / {stats.smsMonthlyCap}</span>
          </strong>
          <div className="meter" role="img" aria-label={`${smsPercent}% of this month's SMS used`}>
            <span style={{ width: `${smsPercent}%` }} />
          </div>
        </div>
      </div>

      <nav className="link-list" aria-label="Shop pages">
        <Link href={`/owner/${slug}/qr`} className="link-row">Print your QR code poster</Link>
        <Link href={`/staff/${slug}`} className="link-row">Open the Staff screen</Link>
        <Link href={`/display/${slug}`} className="link-row">Open the TV display</Link>
        <Link href={`/q/${slug}`} className="link-row">Open the customer page</Link>
      </nav>

      <section className="panel">
        <h2 className="panel-title">SMS alert</h2>
        {!stats.approved && (
          <p className="notice">
            SMS turns on once Pila approves your business. Until then, customers get phone notifications only. We&apos;ll
            message you on your mobile number soon.
          </p>
        )}
        <ThresholdForm action={updateAlertThreshold.bind(null, slug)} current={stats.alertThreshold} />
      </section>

      <section className="panel">
        <h2 className="panel-title">Staff PIN</h2>
        <StaffPinForm action={updateStaffPin.bind(null, slug)} />
      </section>
    </>
  );
}
