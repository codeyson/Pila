import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "@/db/pglite";
import type { Db } from "@/db/db";
import { createOwners } from "@/owner/owner";
import { createStaff } from "@/staff/staff";
import { createQueue, type Queue } from "./queue";

let db: Db;
let queue: Queue;
const now = () => new Date("2027-01-10T01:00:00Z");

beforeEach(async () => {
  db = await createTestDb();
  queue = createQueue({ db, clock: { now } });
  const result = await createOwners({ db, now }).signUp({
    businessName: "Juan's Barbershop",
    email: "juan@example.com",
    password: "gupit gupit 123",
    mobile: "09171234567",
    slug: "juans",
  });
  if (result.kind !== "ok") throw new Error(result.kind);
});

const checklist = async (slug = "juans") => (await queue.getOwnerStats(slug))?.checklist;

describe("the Get started checklist", () => {
  it("starts with nothing done", async () => {
    expect(await checklist()).toEqual({ triedLine: false, testWaiting: false, posterReady: false });
  });

  it("ticks off trying the line once the Owner's own Number is called", async () => {
    await queue.join("juans", { test: true });
    expect(await checklist()).toMatchObject({ triedLine: false, testWaiting: true });
    await queue.callNext("juans");
    expect(await checklist()).toMatchObject({ triedLine: true, testWaiting: false });
  });

  it("ticks off the poster", async () => {
    await queue.markPosterReady("juans");
    expect(await checklist()).toMatchObject({ posterReady: true });
  });

  it("stays through tests, walk-ins and a customer who is only waiting", async () => {
    await queue.join("juans", { test: true });
    await queue.addWalkIn("juans");
    await queue.join("juans");
    await queue.callNext("juans");
    await queue.callNext("juans");
    expect(await checklist()).not.toBeNull();
  });

  it("disappears once a Customer from the Join QR is called, whatever else is left, and stays away", async () => {
    await queue.join("juans");
    await queue.callNext("juans");
    expect(await checklist()).toBeNull();
    await queue.markServed("juans");
    expect(await checklist()).toBeNull();
  });

  it("doesn't need a Staff PIN", async () => {
    await createStaff({ db, now }).setPin("juans", "123456");
    expect(await checklist()).toEqual({ triedLine: false, testWaiting: false, posterReady: false });
  });

  it("isn't shown to Businesses made by hand", async () => {
    await queue.createBusiness({ slug: "kuya-barbers", name: "Kuya's Barbershop" });
    expect(await checklist("kuya-barbers")).toBeNull();
  });
});

describe("the Owner's own test Number", () => {
  it("is called like any other but stays out of the stats", async () => {
    await queue.join("juans", { test: true });
    expect((await queue.getStaffView("juans"))!.line).toMatchObject([{ number: 1, test: true }]);
    await queue.callNext("juans");
    await queue.markServed("juans");
    expect((await queue.getOwnerStats("juans"))!.servedToday).toBe(0);
    expect((await queue.getStaffView("juans"))!.servedToday).toBe(0);
    const insights = (await queue.getInsights("juans"))!;
    expect(insights).toMatchObject({ served: 0, lost: 0, averageWaitMinutes: null });
    expect(insights.days.every((d) => d.served === 0)).toBe(true);
    expect(insights.hours.every((n) => n === 0)).toBe(true);

    await queue.join("juans");
    await queue.callNext("juans");
    await queue.markServed("juans");
    expect((await queue.getOwnerStats("juans"))!.servedToday).toBe(1);
    expect((await queue.getInsights("juans"))!.served).toBe(1);
  });
});
