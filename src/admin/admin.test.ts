import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "@/db/pglite";
import type { Db } from "@/db/db";
import { createFakeNotifier } from "@/notify/notifier";
import { createOwners, type Owners } from "@/owner/owner";
import { createQueue, type Queue } from "@/queue/queue";
import { createAdmin, type Admin } from "./admin";

let db: Db;
let now: Date;
let admin: Admin;
let owners: Owners;
let queue: Queue;
let notifier: ReturnType<typeof createFakeNotifier>;

const signup = {
  businessName: "Juan's Barbershop",
  email: "juan@example.com",
  password: "gupit gupit 123",
  mobile: "0917 123 4567",
  slug: "juans",
};

beforeEach(async () => {
  db = await createTestDb();
  now = new Date("2027-01-10T01:00:00Z"); // 9 AM, 10 Jan in Manila
  notifier = createFakeNotifier();
  queue = createQueue({ db, clock: { now: () => now }, notifier });
  owners = createOwners({ db, now: () => now });
  admin = createAdmin({ db, password: "pila admin secret", now: () => now });
  await queue.createBusiness({ slug: "kuya-barbers", name: "Kuya's Barbershop" });
  const result = await owners.signUp(signup);
  if (result.kind !== "ok") throw new Error(result.kind);
});

describe("Admin sign-in", () => {
  it("signs in with the admin password", async () => {
    const result = await admin.signIn("pila admin secret");
    if (result.kind !== "ok") throw new Error(result.kind);
    expect(await admin.isSignedIn(result.token)).toBe(true);
    await admin.signOut(result.token);
    expect(await admin.isSignedIn(result.token)).toBe(false);
  });

  it("locks sign-in after 5 wrong passwords, for 15 minutes", async () => {
    for (let i = 0; i < 5; i++) expect(await admin.signIn("guess")).toEqual({ kind: "wrong" });
    expect(await admin.signIn("pila admin secret")).toEqual({ kind: "locked" });
    now = new Date(now.getTime() + 15 * 60 * 1000 + 1);
    expect((await admin.signIn("pila admin secret")).kind).toBe("ok");
  });

  it("can't be signed in to when no admin password is set", async () => {
    const closed = createAdmin({ db, password: undefined, now: () => now });
    expect(await closed.signIn("")).toEqual({ kind: "wrong" });
    expect(await closed.signIn("anything")).toEqual({ kind: "wrong" });
  });

  it("ends sessions after 30 days", async () => {
    const result = await admin.signIn("pila admin secret");
    if (result.kind !== "ok") throw new Error(result.kind);
    now = new Date(now.getTime() + 31 * 24 * 60 * 60 * 1000);
    expect(await admin.isSignedIn(result.token)).toBe(false);
  });
});

describe("the list of Businesses", () => {
  it("shows signups first, with their Trial, and hand-made Businesses as never locking", async () => {
    const list = await admin.listBusinesses();
    expect(list.map((b) => b.slug)).toEqual(["juans", "kuya-barbers"]);
    expect(list[0]).toMatchObject({
      name: "Juan's Barbershop",
      ownerEmail: "juan@example.com",
      ownerMobile: "+639171234567",
      approved: false,
      trialEndsOn: "2027-01-24",
      paidUntil: null,
      access: { state: "trial", daysLeft: 14 },
    });
    expect(list[1]).toMatchObject({ approved: true, access: { state: "unlimited" } });
  });
});

describe("Approving", () => {
  it("turns SMS on, and un-Approving turns it off", async () => {
    expect(await admin.setApproved("juans", true)).toEqual({ kind: "ok" });
    await queue.join("juans");
    await queue.join("juans", { phone: "0917 765 4321" });
    await queue.callNext("juans"); // #2 is next -> SMS
    expect(notifier.sent).toHaveLength(1);

    await admin.setApproved("juans", false);
    await queue.join("juans", { phone: "0918 000 0000" });
    await queue.callNext("juans"); // #3 is next, but SMS is off again
    expect(notifier.sent).toHaveLength(1);
  });

  it("reports an unknown Business", async () => {
    expect(await admin.setApproved("nobody", true)).toEqual({ kind: "business_not_found" });
  });
});

describe("marking payments", () => {
  it("adds 30 days after the Trial end when paid early", async () => {
    expect(await admin.markPaid("juans")).toEqual({ kind: "ok", paidUntil: "2027-02-23" });
    expect(await admin.markPaid("juans")).toEqual({ kind: "ok", paidUntil: "2027-03-25" });
  });

  it("counts 30 days from today when paid after the end date", async () => {
    now = new Date("2027-02-01T01:00:00Z"); // locked since 25 Jan
    expect(await admin.markPaid("juans")).toEqual({ kind: "ok", paidUntil: "2027-03-03" });
    const [juans] = await admin.listBusinesses();
    expect(juans.access.state).toBe("paid");
  });

  it("gives a hand-made Business a Paid until from today", async () => {
    expect(await admin.markPaid("kuya-barbers")).toEqual({ kind: "ok", paidUntil: "2027-02-09" });
  });
});

describe("password reset and deleting", () => {
  it("resets a forgotten Owner password and signs out old sessions", async () => {
    const before = await owners.signIn("juan@example.com", signup.password);
    if (before.kind !== "ok") throw new Error(before.kind);
    expect(await admin.resetOwnerPassword("juans", "bagong password")).toEqual({ kind: "ok" });
    expect(await owners.businessFor(before.token)).toBeNull();
    expect(await owners.signIn("juan@example.com", signup.password)).toEqual({ kind: "wrong" });
    expect((await owners.signIn("juan@example.com", "bagong password")).kind).toBe("ok");
  });

  it("refuses a short password or a Business with no Owner", async () => {
    expect(await admin.resetOwnerPassword("juans", "short")).toEqual({ kind: "too_short" });
    expect(await admin.resetOwnerPassword("kuya-barbers", "long enough")).toEqual({ kind: "no_owner" });
  });

  it("lets a locked-out Owner in with the new password", async () => {
    for (let i = 0; i < 5; i++) await owners.signIn("juan@example.com", "wrong");
    await admin.resetOwnerPassword("juans", "bagong password");
    expect((await owners.signIn("juan@example.com", "bagong password")).kind).toBe("ok");
  });

  it("deletes a Business only when its Slug is typed to confirm", async () => {
    await queue.join("juans", { phone: "0917 765 4321" });
    expect(await admin.deleteBusiness("juans", "juan")).toEqual({ kind: "not_confirmed" });
    expect(await queue.findBusiness("juans")).not.toBeNull();
    expect(await admin.deleteBusiness("juans", "juans")).toEqual({ kind: "ok" });
    expect(await queue.findBusiness("juans")).toBeNull();
    expect((await admin.listBusinesses()).map((b) => b.slug)).toEqual(["kuya-barbers"]);
    // The email and Slug are free again.
    expect((await owners.signUp(signup)).kind).toBe("ok");
  });
});
