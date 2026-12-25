import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/page-loading";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { io } from "next/cache";
import { Brand, CheckIcon } from "@/components/icons";
import { ShopName } from "@/components/shop-name";
import { currentOwnerBusiness } from "@/owner/server";
import { getQueue } from "@/queue/server";
import { renameSlug, signOutOwner, updateAlertThreshold, updateStaffPin } from "../actions";
import { SlugForm, StaffPinForm, ThresholdForm } from "../forms";
import { baseUrl } from "@/lib/base-url";
import { InsightsPanel } from "./insights";
import { SMS_ON } from "@/lib/sms";
import { ShareStaffLink } from "../share-staff-link";
import { SubscriptionNotice } from "../subscription-notice";

export const metadata: Metadata = { title: "Dashboard" };

export default function OwnerPage({ params, searchParams }: PageProps<"/owner/[slug]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Owner params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Owner({
  params,
  searchParams,
}: {
  params: PageProps<"/owner/[slug]">["params"];
  searchParams: PageProps<"/owner/[slug]">["searchParams"];
}) {
  const { slug } = await params;
  const renamed = (await searchParams).renamed === "1";
  await io(); // Stats use the current time, so render per request.
  if ((await currentOwnerBusiness()) !== slug) redirect("/owner");
  const queue = getQueue();
  const [business, stats, insights, status] = await Promise.all([
    queue.findBusiness(slug),
    queue.getOwnerStats(slug),
    queue.getInsights(slug),
    queue.getQueueStatus(slug),
  ]);
  if (!business || !stats || !insights || !status) notFound();
  const origin = await baseUrl();
  const smsPercent = stats.smsMonthlyCap ? Math.min(100, Math.round((stats.smsThisMonth / stats.smsMonthlyCap) * 100)) : 100;

  return (
    <>
      <div className="topbar">
        <Brand />
        <form action={signOutOwner}>
          <button className="button-link" type="submit">Sign out</button>
        </form>
      </div>
      <ShopName name={business.name} />
      <div className="dash">
      <div className="dash-main">
      <SubscriptionNotice access={stats.access} />
      {stats.checklist && (
        <section className="panel stack" aria-labelledby="get-started">
          <h2 id="get-started" className="panel-title">Get started</h2>
          <ol className="checklist">
            <ChecklistItem done={stats.checklist.triedLine}>
              {stats.checklist.testWaiting ? (
                <>
                  <Link href={`/staff/${slug}`}>Call your test number</Link> from the Staff screen
                </>
              ) : (
                <>
                  <Link href={`/q/${slug}`}>Try your line</Link> as a customer, then as staff
                </>
              )}
            </ChecklistItem>
            <ChecklistItem done={stats.checklist.posterReady}>
              <Link href={`/owner/${slug}/qr`}>Put up your QR poster</Link> where customers line up
            </ChecklistItem>
            <ChecklistItem done={false}>
              <Link href={`/staff/${slug}`}>Call your first customer</Link> when they scan it
            </ChecklistItem>
          </ol>
          {!stats.staffPinSet && (
            <p className="field-help">
              Do you have staff? <a href="#staff-pin">Set a Staff PIN</a> so they can call numbers too.
            </p>
          )}
        </section>
      )}
      {renamed && (
        <div className="notice" data-tone="warn" role="status">
          <p className="notice-title">Your link changed.</p>
          <p>
            Print a new QR poster when you can. The old one still works. <Link href={`/owner/${slug}/qr`}>Print poster</Link>
          </p>
        </div>
      )}

      <div className={SMS_ON ? "stats stats-3" : "stats"}>
        <div className="stat">
          <span className="label">Waiting now</span>
          <strong>{status.waitingCount}</strong>
        </div>
        <div className="stat">
          <span className="label">Served today</span>
          <strong>{stats.servedToday}</strong>
        </div>
        {SMS_ON && (
          <div className="stat">
            <span className="label">SMS used</span>
            <strong>
              {stats.smsThisMonth}
              <span className="of"> / {stats.smsMonthlyCap}</span>
            </strong>
            <div className="meter" role="img" aria-label={`${smsPercent}% of this month's SMS used`}>
              <span style={{ width: `${smsPercent}%` }} />
            </div>
          </div>
        )}
      </div>

      <nav className="link-list" aria-label="Shop pages">
        <Link href={`/owner/${slug}/qr`} className="link-row">Your QR poster</Link>
        <Link href={`/staff/${slug}`} className="link-row">Open the Staff screen</Link>
        <Link href={`/display/${slug}`} className="link-row">Open the TV display</Link>
        <Link href={`/q/${slug}`} className="link-row">Open the customer page</Link>
      </nav>

      <InsightsPanel insights={insights} />
      </div>

      <div className="dash-side">
      <section className="panel" id="staff-pin">
        <h2 className="panel-title">Staff PIN</h2>
        <StaffPinForm action={updateStaffPin.bind(null, slug)} isSet={stats.staffPinSet} />
        {stats.staffPinSet && <ShareStaffLink url={`${origin}/staff/${slug}`} shop={business.name} />}
      </section>

      <section className="panel">
        <h2 className="panel-title">SMS alert</h2>
        {!SMS_ON ? (
          <p className="note">
            Texts aren&apos;t sending yet, so customers aren&apos;t asked for a mobile number. For now they get phone
            notifications. Your setting below is kept for when texts start.
          </p>
        ) : !stats.approved ? (
          <p className="note">
            SMS turns on once PilaPilot approves your business. Until then, customers get phone notifications only. We&apos;ll
            message you on your mobile number soon.
          </p>
        ) : stats.smsThisMonth >= stats.smsMonthlyCap ? (
          <p className="note">
            This month&apos;s SMS are used up, so customers aren&apos;t asked for a number until next month. They still get
            phone notifications.
          </p>
        ) : null}
        <ThresholdForm action={updateAlertThreshold.bind(null, slug)} current={stats.alertThreshold} />
      </section>

      <section className="panel">
        <h2 className="panel-title">Shop link</h2>
        <SlugForm action={renameSlug.bind(null, slug)} current={slug} host={origin.replace(/^https?:\/\//, "")} />
      </section>
      </div>
      </div>
    </>
  );
}

function ChecklistItem({ done, children }: { done: boolean; children: React.ReactNode }) {
  return (
    <li data-done={done}>
      <span className="tick" aria-hidden="true">{done ? <CheckIcon /> : null}</span>
      <span className="step">
        {children}
        <span className="sr-only">{done ? " (done)" : " (to do)"}</span>
      </span>
    </li>
  );
}
