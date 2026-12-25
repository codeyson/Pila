import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "@/db/pglite";
import { createFakeNotifier } from "@/notify/notifier";
import { durationText, estimateWait, roundMinutes } from "./estimate";
import { createQueue, type Queue } from "./queue";

const SHOP = "kuya-barbers";
let now: Date;
let queue: Queue;
let notifier: ReturnType<typeof createFakeNotifier>;

const minutes = (n: number) => {
  now = new Date(now.getTime() + n * 60_000);
};
async function join() {
  const result = await queue.join(SHOP);
  if (result.kind !== "joined") throw new Error(result.kind);
  return result;
}
/** Serves `count` Customers at `each` minutes apiece, so the shop has a Pace. */
async function serve(count: number, each: number) {
  for (let i = 0; i < count; i++) await join();
  for (let i = 0; i < count; i++) {
    await queue.callNext(SHOP);
    minutes(each);
  }
  await queue.markServed(SHOP);
}

beforeEach(async () => {
  now = new Date("2027-01-10T01:00:00Z"); // 9 AM in Manila
  notifier = createFakeNotifier();
  queue = createQueue({ db: await createTestDb(), clock: { now: () => now }, notifier });
  await queue.createBusiness({ slug: SHOP, name: "Kuya's Barbershop" });
});

describe("the priority lane", () => {
  it("calls priority Customers first and moves everyone else back", async () => {
    await join();
    const second = await join();
    const third = await join();
    expect(await queue.setPriority(SHOP, 3, true)).toBe(true);

    expect(await queue.getTicket(third.token)).toMatchObject({ peopleAhead: 0, priority: true });
    expect(await queue.getTicket(second.token)).toMatchObject({ peopleAhead: 2, priorityAhead: 1, nearbyAhead: [3, 1] });
    expect(await queue.getQueueStatus(SHOP)).toMatchObject({ upNext: [3, 1, 2], upNextPriority: [3] });
    expect(await queue.callNext(SHOP)).toEqual({ kind: "called", number: 3 });
    expect(await queue.callNext(SHOP)).toEqual({ kind: "called", number: 1 });
  });

  it("can be taken back, and only applies to waiting Tickets", async () => {
    await join();
    await join();
    await queue.setPriority(SHOP, 2, true);
    await queue.setPriority(SHOP, 2, false);
    expect(await queue.callNext(SHOP)).toEqual({ kind: "called", number: 1 });
    expect(await queue.setPriority(SHOP, 1, true)).toBe(false);
    expect(await queue.setPriority(SHOP, 99, true)).toBe(false);
  });

  it("still calls Customers back from a Skip before the priority lane", async () => {
    const first = await join();
    await join();
    await queue.callNext(SHOP);
    await queue.skip(SHOP);
    await queue.setPriority(SHOP, 2, true);
    await queue.returnFromSkip(first.token);
    expect(await queue.callNext(SHOP)).toEqual({ kind: "called", number: 1 });
  });
});

describe("walk-ins", () => {
  it("share the same Numbers and can go straight to the priority lane", async () => {
    await join();
    expect(await queue.addWalkIn(SHOP)).toMatchObject({ kind: "joined", number: 2 });
    expect(await queue.addWalkIn(SHOP, { priority: true })).toMatchObject({ kind: "joined", number: 3 });
    const view = await queue.getStaffView(SHOP);
    expect(view!.line.map((t) => [t.number, t.walkIn, t.priority])).toEqual([
      [3, true, true],
      [1, false, false],
      [2, true, false],
    ]);
  });

  it("can be added after the Queue closes", async () => {
    await queue.setOpen(SHOP, false);
    expect(await queue.join(SHOP)).toEqual({ kind: "closed" });
    expect(await queue.addWalkIn(SHOP)).toMatchObject({ kind: "joined", number: 1 });
  });
});

describe("Call again", () => {
  it("rings a new time and notifies only the called Customer", async () => {
    const a = await join();
    const b = await join();
    await queue.savePushSubscription(a.token, { endpoint: "a", keys: { p256dh: "x", auth: "y" } });
    await queue.savePushSubscription(b.token, { endpoint: "b", keys: { p256dh: "x", auth: "y" } });
    await queue.callNext(SHOP);
    const first = (await queue.getQueueStatus(SHOP))!.rungAt;
    notifier.pushed.length = 0;
    minutes(1);

    expect(await queue.recall(SHOP)).toEqual({ kind: "recalled", number: 1 });
    expect(notifier.pushed.map((p) => p.to)).toEqual(["a"]);
    const second = (await queue.getQueueStatus(SHOP))!.rungAt;
    expect(Date.parse(second!) - Date.parse(first!)).toBe(60_000);
    expect((await queue.getTicket(a.token))!.rungAt).toBe(second);
  });

  it("does nothing when nobody is called", async () => {
    await join();
    expect(await queue.recall(SHOP)).toEqual({ kind: "nothing_called" });
  });
});

describe("the wait estimate", () => {
  it("stays unknown until 3 Customers were served", async () => {
    await serve(2, 10);
    const { token } = await join();
    expect((await queue.getTicket(token))!.waitMinutes).toBeNull();
  });

  it("uses the shop's own Pace and the time the current Customer has taken", async () => {
    await serve(3, 10);
    await join();
    await join();
    const { token } = await join();
    expect((await queue.getTicket(token))!.waitMinutes).toBe(20); // 2 ahead, nobody at the counter
    await queue.callNext(SHOP);
    minutes(4);
    expect((await queue.getTicket(token))!.waitMinutes).toBe(16); // 6 left for the current one, then 10
    expect((await queue.getQueueStatus(SHOP))!.waitMinutes).toBe(26);
  });

  it("rounds the way people say it", () => {
    expect(estimateWait(3, null, null)).toBeNull();
    expect([0, 7, 13, 44, 74].map(roundMinutes)).toEqual([1, 7, 15, 45, 70]);
    expect([45, 60, 190].map(durationText)).toEqual(["45 min", "1 hr", "3 hr 10 min"]);
  });
});

describe("ratings and Insights", () => {
  it("only takes a rating from a served Customer", async () => {
    const { token } = await join();
    expect(await queue.rate(token, 3)).toBe(false);
    await queue.callNext(SHOP);
    await queue.markServed(SHOP);
    expect(await queue.rate(token, 3)).toBe(true);
    expect((await queue.getTicket(token))!.rating).toBe(3);
  });

  it("adds up the last 7 Queue days in the shop's own time", async () => {
    await serve(2, 10); // waits 0 and 10 minutes, at 9 AM
    const leaver = await join();
    await queue.leave(leaver.token);
    minutes(24 * 60);
    await serve(1, 5);
    const insights = (await queue.getInsights(SHOP))!;
    expect(insights.days).toHaveLength(7);
    expect(insights.days.slice(-2)).toEqual([
      { day: "2027-01-10", served: 2 },
      { day: "2027-01-11", served: 1 },
    ]);
    expect(insights.hours[9]).toBe(4);
    expect(insights).toMatchObject({ served: 3, lost: 1, averageWaitMinutes: 3, minutesFreed: 10 });

    minutes(8 * 24 * 60);
    expect(await queue.getInsights(SHOP)).toMatchObject({ served: 0, averageWaitMinutes: null });
  });
});

describe("a skipped Customer at the counter", () => {
  it("shows Staff who missed their call, and lets them bring the Customer back to go next", async () => {
    await queue.addWalkIn(SHOP);
    await join();
    await queue.callNext(SHOP);
    await queue.skip(SHOP);
    expect((await queue.getStaffView(SHOP))!.missed).toEqual([{ number: 1, graceEndsAt: "2027-01-10T01:05:00.000Z" }]);

    expect(await queue.bringBack(SHOP, 1)).toEqual({ kind: "returned" });
    expect(await queue.getStaffView(SHOP)).toMatchObject({ missed: [], servedToday: 0, line: [{ number: 1, returned: true }, { number: 2 }] });
  });

  it("stops offering it once the grace period ends", async () => {
    await join();
    await queue.callNext(SHOP);
    await queue.skip(SHOP);
    minutes(5);
    expect((await queue.getStaffView(SHOP))!.missed).toEqual([]);
    expect(await queue.bringBack(SHOP, 1)).toEqual({ kind: "too_late" });
    expect(await queue.bringBack(SHOP, 9)).toEqual({ kind: "not_found" });
  });
});
