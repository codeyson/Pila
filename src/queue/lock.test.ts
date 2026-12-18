import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "@/db/pglite";
import type { Db } from "@/db/db";
import { createAdmin, type Admin } from "@/admin/admin";
import { createOwners } from "@/owner/owner";
import { createQueue, type Queue } from "./queue";

// Juan signs up on 10 Jan (Manila). His Trial ends on 24 Jan: the Queue runs
// through 24 Jan and locks from 25 Jan.
let db: Db;
let now: Date;
let queue: Queue;
let admin: Admin;
const at = (manilaDayAndTime: string) => {
  now = new Date(`${manilaDayAndTime}+08:00`);
};

beforeEach(async () => {
  db = await createTestDb();
  at("2027-01-10T09:00:00");
  queue = createQueue({ db, clock: { now: () => now } });
  admin = createAdmin({ db, password: "secret", now: () => now });
  const result = await createOwners({ db, now: () => now }).signUp({
    businessName: "Juan's Barbershop",
    email: "juan@example.com",
    password: "gupit gupit 123",
    mobile: "09171234567",
    slug: "juans",
  });
  if (result.kind !== "ok") throw new Error(result.kind);
});

describe("the Trial", () => {
  it("lets the Queue run through its last day", async () => {
    at("2027-01-24T21:00:00");
    expect((await queue.join("juans")).kind).toBe("joined");
    expect(await queue.getQueueStatus("juans")).toMatchObject({ isOpen: true, locked: false });
  });

  it("never closes a running Queue: Staff finish the day's line", async () => {
    at("2027-01-24T14:00:00");
    await queue.join("juans");
    await queue.join("juans");
    at("2027-01-24T23:30:00");
    expect(await queue.callNext("juans")).toEqual({ kind: "called", number: 1 });
    expect(await queue.callNext("juans")).toEqual({ kind: "called", number: 2 });
  });

  it("locks the Queue from the next Queue day", async () => {
    at("2027-01-25T00:05:00");
    expect(await queue.join("juans")).toEqual({ kind: "locked" });
    expect(await queue.setOpen("juans", true)).toEqual({ kind: "locked" });
    expect(await queue.setOpen("juans", false)).toEqual({ kind: "ok" });
    expect(await queue.getQueueStatus("juans")).toMatchObject({ isOpen: false, locked: true });
  });

  it("counts down and warns the Owner 3 days ahead", async () => {
    expect((await queue.getOwnerStats("juans"))?.access).toMatchObject({ state: "trial", daysLeft: 14, warn: false });
    at("2027-01-20T09:00:00");
    expect((await queue.getOwnerStats("juans"))?.access).toMatchObject({ daysLeft: 4, warn: false });
    at("2027-01-21T09:00:00");
    expect((await queue.getOwnerStats("juans"))?.access).toMatchObject({ daysLeft: 3, warn: true });
    at("2027-01-25T09:00:00");
    expect((await queue.getOwnerStats("juans"))?.access).toMatchObject({ state: "locked" });
  });
});

describe("paying", () => {
  it("unlocks a locked Queue right away", async () => {
    at("2027-01-26T09:00:00");
    expect(await queue.join("juans")).toEqual({ kind: "locked" });
    await admin.markPaid("juans");
    expect((await queue.join("juans")).kind).toBe("joined");
  });

  it("gives a paying Business 3 days of grace after Paid until", async () => {
    await admin.markPaid("juans"); // paid until 23 Feb
    at("2027-02-24T09:00:00");
    expect((await queue.getOwnerStats("juans"))?.access).toMatchObject({ state: "grace", warn: true });
    at("2027-02-26T20:00:00");
    expect((await queue.join("juans")).kind).toBe("joined");
    at("2027-02-27T08:00:00");
    expect(await queue.join("juans")).toEqual({ kind: "locked" });
  });
});

describe("Businesses made by hand", () => {
  it("never lock", async () => {
    await queue.createBusiness({ slug: "kuya-barbers", name: "Kuya's Barbershop" });
    at("2030-06-01T09:00:00");
    expect((await queue.join("kuya-barbers")).kind).toBe("joined");
    expect((await queue.getOwnerStats("kuya-barbers"))?.access.state).toBe("unlimited");
  });
});
