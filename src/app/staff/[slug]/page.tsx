import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { BackLink } from "@/components/back-link";
import { Door } from "@/components/door";
import { Brand } from "@/components/icons";
import { PageLoading } from "@/components/page-loading";
import { ShopName } from "@/components/shop-name";
import { currentOwnerBusiness } from "@/owner/server";
import { baseUrl } from "@/lib/base-url";
import { qrSvg } from "@/lib/qr";
import { getQueue } from "@/queue/server";
import { businessForPage } from "@/lib/current-slug";
import { isStaffOf } from "@/staff/server";
import { addWalkIn, bringBack, setPriority, signInStaff, signOutStaff, staffAction } from "./actions";
import { PinForm, StaffScreen } from "./staff-client";

export const metadata: Metadata = { title: "Staff screen" };

export default function StaffPage({ params }: PageProps<"/staff/[slug]">) {
  return (
    <Suspense fallback={<PageLoading />}>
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

  const isStaff = await isStaffOf(slug);
  if (!isStaff && !isOwner) {
    return (
      <>
        <Brand />
        <BackLink href="/" label="Home" />
        <Door
          words={
            <>
              <ShopName name={status.businessName} />
              <p className="lead">Staff only. Enter the Staff PIN to run the line.</p>
            </>
          }
        >
          <PinForm action={signInStaff.bind(null, slug)} />
        </Door>
      </>
    );
  }

  return (
    <>
      <div className="topbar">
        <Brand />
        {isStaff && (
          <form action={signOutStaff.bind(null, slug)}>
            <button className="button-link" type="submit">Sign out</button>
          </form>
        )}
      </div>
      {isOwner && <BackLink href={`/owner/${slug}`} label="Dashboard" />}
      <ShopName name={status.businessName} />
      <StaffScreen
        slug={slug}
        initial={status}
        joinQr={await qrSvg(`${await baseUrl()}/q/${slug}`, "#000000")}
        act={staffAction.bind(null, slug)}
        bringBack={bringBack.bind(null, slug)}
        prioritize={setPriority.bind(null, slug)}
        giveNumber={addWalkIn.bind(null, slug)}
      />
    </>
  );
}
