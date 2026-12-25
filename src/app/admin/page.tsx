import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import { Brand } from "@/components/icons";
import { getAdmin, isAdmin } from "@/admin/server";
import type { AdminBusiness } from "@/admin/admin";
import { deleteBusiness, markPaid, resetOwnerPassword, setApproved, signInAdmin, signOutAdmin } from "./actions";
import { AdminSignInForm, DeleteBusinessForm, ResetPasswordForm } from "./forms";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default function AdminPage() {
  return (
    <Suspense fallback={null}>
      <AdminContent />
    </Suspense>
  );
}

const STATE_LABEL: Record<AdminBusiness["access"]["state"], string> = {
  unlimited: "Made by hand",
  trial: "Trial",
  paid: "Paid",
  grace: "Grace",
  locked: "Locked",
};

function formatDay(day: string | null) {
  if (!day) return "–";
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

async function AdminContent() {
  await io(); // Statuses use the current time, so render per request.
  if (!(await isAdmin())) {
    return (
      <>
        <Brand />
        <h1 className="business">PilaPilot admin</h1>
        <p className="lead">For the PilaPilot team only.</p>
        <AdminSignInForm action={signInAdmin} />
      </>
    );
  }

  const businesses = await getAdmin().listBusinesses();
  const waiting = businesses.filter((b) => !b.approved).length;
  return (
    <div className="admin">
      <div className="topbar">
        <Brand />
        <form action={signOutAdmin}>
          <button className="button-link" type="submit">Sign out</button>
        </form>
      </div>
      <h1 className="business">Businesses</h1>
      <p className="lead">
        {businesses.length} on PilaPilot, {waiting} waiting for approval.
      </p>
      {businesses.map((b) => (
        <section key={b.slug} className="panel stack" aria-labelledby={`b-${b.slug}`}>
          <h2 id={`b-${b.slug}`} className="panel-title">
            {b.name}{" "}
            <span className="status-pill" data-state={b.access.state}>
              {STATE_LABEL[b.access.state]}
            </span>{" "}
            {!b.approved && <span className="status-pill">Not approved</span>}
          </h2>
          <table className="admin-table">
            <tbody>
              <tr><th scope="row">Link</th><td>/q/{b.slug}</td></tr>
              <tr><th scope="row">Owner</th><td>{b.ownerEmail ?? "–"}</td></tr>
              <tr><th scope="row">Mobile</th><td>{b.ownerMobile ? <a href={`tel:${b.ownerMobile}`}>{b.ownerMobile}</a> : "–"}</td></tr>
              <tr><th scope="row">Signed up</th><td>{b.signedUpAt ? new Date(b.signedUpAt).toLocaleDateString("en-PH", { timeZone: "Asia/Manila" }) : "By hand"}</td></tr>
              <tr><th scope="row">Trial ends</th><td>{formatDay(b.trialEndsOn)}</td></tr>
              <tr><th scope="row">Paid until</th><td>{formatDay(b.paidUntil)}</td></tr>
              <tr><th scope="row">Queue runs until</th><td>{b.access.lastOpenDay ? formatDay(b.access.lastOpenDay) : "No end"}</td></tr>
            </tbody>
          </table>
          <div className="admin-row-actions">
            <form action={setApproved.bind(null, b.slug, !b.approved)}>
              <button className={b.approved ? "button button-secondary" : "button"} type="submit">
                {b.approved ? "Turn SMS off (un-approve)" : "Approve (turn SMS on)"}
              </button>
            </form>
            <form action={markPaid.bind(null, b.slug)}>
              <button className="button button-secondary" type="submit">Mark paid (+30 days)</button>
            </form>
          </div>
          <details>
            <summary>Reset Owner password or delete</summary>
            <div className="stack">
              <ResetPasswordForm action={resetOwnerPassword.bind(null, b.slug)} slug={b.slug} />
              <DeleteBusinessForm action={deleteBusiness.bind(null, b.slug)} slug={b.slug} />
            </div>
          </details>
        </section>
      ))}
    </div>
  );
}
