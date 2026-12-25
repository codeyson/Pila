import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "@/db/pglite";
import type { Db } from "@/db/db";
import { createQueue, type Queue } from "./queue";

// A clock the tests can move. Times are UTC; the Business is in Asia/Manila (UTC+8).
function fakeClock(iso: string) {
  let now = new Date(iso);
  return {
    now: () => now,
    set: (next: string) => {
      now = new Date(next);
    },
  };
}

let db: Db;
let clock: ReturnType<typeof fakeClock>;
let queue: Queue;

beforeEach(async () => {
  db = await createTestDb();
  clock = fakeClock("2027-01-10T01:00:00Z"); // 9 AM in Manila
  queue = createQueue({ db, clock });
  await queue.createBusiness({ slug: "kuya-barbers", name: "Kuya's Barbershop" });
});

async function join(slug = "kuya-barbers") {
  const result = await queue.join(slug);
  if (result.kind !== "joined") throw new Error(`expected to join, got ${result.kind}`);
  return result;
}

describe("joining", () => {
  it("gives Numbers that count up from 1", async () => {
    expect((await join()).number).toBe(1);
    expect((await join()).number).toBe(2);
    expect((await join()).number).toBe(3);
  });

  it("restarts Numbers at 1 the next day in Manila time", async () => {
    await join();
    await join();
    clock.set("2027-01-10T15:59:00Z"); // 11:59 PM Manila, same day
    expect((await join()).number).toBe(3);
    clock.set("2027-01-10T16:01:00Z"); // 12:01 AM Manila, next day
    expect((await join()).number).toBe(1);
  });

  it("keeps each Business's Numbers separate", async () => {
    await queue.createBusiness({ slug: "dra-clinic", name: "Dra. Santos Clinic" });
    await join("kuya-barbers");
    await join("kuya-barbers");
    expect((await join("dra-clinic")).number).toBe(1);
  });

  it("gives every Ticket a different, hard-to-guess token", async () => {
    const a = await join();
    const b = await join();
    expect(a.token).not.toBe(b.token);
    expect(a.token.length).toBeGreaterThanOrEqual(20);
  });

  it("refuses an unknown Business", async () => {
    expect(await queue.join("nobody")).toEqual({ kind: "business_not_found" });
  });

  // PGlite has one connection, so this runs the joins one after another. It
  // guards the numbering logic; the atomic upsert was also checked by hand
  // with 30 concurrent joins against a real Postgres 16.
  it("never hands out the same Number twice when people join at the same moment", async () => {
    const results = await Promise.all(Array.from({ length: 10 }, () => join()));
    const numbers = results.map((r) => r.number).sort((a, b) => a - b);
    expect(numbers).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });
});

describe("finding a Business", () => {
  it("finds a Business by its slug", async () => {
    expect(await queue.findBusiness("kuya-barbers")).toEqual({
      name: "Kuya's Barbershop",
      slug: "kuya-barbers",
      timezone: "Asia/Manila",
    });
  });

  it("returns nothing for an unknown slug", async () => {
    expect(await queue.findBusiness("nobody")).toBeNull();
  });
});

describe("the Ticket view", () => {
  it("shows the Number, the Business, and that nobody is being served yet", async () => {
    const { token } = await join();
    expect(await queue.getTicket(token)).toMatchObject({
      number: 1,
      status: "waiting",
      businessName: "Kuya's Barbershop",
      businessSlug: "kuya-barbers",
      day: "2027-01-10",
      nowServing: null,
      peopleAhead: 0,
      graceEndsAt: null,
    });
  });

  it("counts the people waiting ahead", async () => {
    await join();
    await join();
    const third = await join();
    await join(); // behind, doesn't count
    expect((await queue.getTicket(third.token))?.peopleAhead).toBe(2);
  });

  it("doesn't count yesterday's Tickets as ahead", async () => {
    await join();
    await join();
    clock.set("2027-01-11T01:00:00Z");
    const today = await join();
    expect((await queue.getTicket(today.token))?.peopleAhead).toBe(0);
  });

  it("returns nothing for an unknown token", async () => {
    expect(await queue.getTicket("not-a-real-token")).toBeNull();
  });
});

describe("Call next", () => {
  async function callNext() {
    const result = await queue.callNext("kuya-barbers");
    if (result.kind === "business_not_found") throw new Error("business not found");
    return result;
  }

  it("calls the lowest waiting Number first", async () => {
    await join();
    await join();
    expect(await callNext()).toEqual({ kind: "called", number: 1 });
    expect(await callNext()).toEqual({ kind: "called", number: 2 });
  });

  it("marks the previously called Ticket as served", async () => {
    const first = await join();
    await join();
    await callNext();
    await callNext();
    expect((await queue.getTicket(first.token))?.status).toBe("served");
  });

  it("shows the called Ticket as called, with itself as now serving", async () => {
    const first = await join();
    await callNext();
    expect(await queue.getTicket(first.token)).toMatchObject({
      status: "called",
      nowServing: 1,
      peopleAhead: 0,
    });
  });

  it("updates now serving and people ahead for everyone still waiting", async () => {
    await join();
    await join();
    const third = await join();
    await callNext();
    expect(await queue.getTicket(third.token)).toMatchObject({ nowServing: 1, peopleAhead: 1 });
    await callNext();
    expect(await queue.getTicket(third.token)).toMatchObject({ nowServing: 2, peopleAhead: 0 });
  });

  it("says the Queue is empty when nobody is waiting, and serves the last called Ticket", async () => {
    const only = await join();
    await callNext();
    expect(await callNext()).toEqual({ kind: "empty" });
    expect((await queue.getTicket(only.token))?.status).toBe("served");
  });

  it("says the Queue is empty before anyone has joined today", async () => {
    expect(await callNext()).toEqual({ kind: "empty" });
  });

  // PGlite has one connection, so these calls run one after another; the
  // queue_day row lock was checked by hand with 20 concurrent Call next taps
  // against a real Postgres 16.
  it("never calls the same Ticket twice when two Staff phones tap at once", async () => {
    await join();
    await join();
    const [a, b] = await Promise.all([callNext(), callNext()]);
    expect([a, b].map((r) => (r.kind === "called" ? r.number : null)).sort()).toEqual([1, 2]);
  });

  it("only calls today's Tickets", async () => {
    await join();
    clock.set("2027-01-11T01:00:00Z");
    expect(await callNext()).toEqual({ kind: "empty" });
  });

  it("refuses an unknown Business", async () => {
    expect(await queue.callNext("nobody")).toEqual({ kind: "business_not_found" });
  });
});

describe("the Queue status (for the Staff screen)", () => {
  it("shows the Business, now serving and how many are waiting", async () => {
    await join();
    await join();
    await join();
    await queue.callNext("kuya-barbers");
    expect(await queue.getQueueStatus("kuya-barbers")).toMatchObject({
      businessName: "Kuya's Barbershop",
      nowServing: 1,
      waitingCount: 2,
      isOpen: true,
      locked: false,
    });
  });

  it("starts empty each day", async () => {
    await join();
    clock.set("2027-01-11T01:00:00Z");
    expect(await queue.getQueueStatus("kuya-barbers")).toMatchObject({
      businessName: "Kuya's Barbershop",
      nowServing: null,
      waitingCount: 0,
      isOpen: true,
      locked: false,
    });
  });

  it("returns nothing for an unknown Business", async () => {
    expect(await queue.getQueueStatus("nobody")).toBeNull();
  });
});

describe("Skip, grace period, mark served and undo", () => {
  const slug = "kuya-barbers";

  it("skips the called Customer and gives them 5 minutes to come back", async () => {
    const first = await join();
    await queue.callNext(slug);
    expect(await queue.skip(slug)).toEqual({ kind: "skipped", number: 1 });
    expect(await queue.getTicket(first.token)).toMatchObject({
      status: "skipped",
      graceEndsAt: "2027-01-10T01:05:00.000Z",
    });
    expect((await queue.getQueueStatus(slug))?.nowServing).toBeNull();
  });

  it("calls a Customer who came back within the grace period next, ahead of the line", async () => {
    const first = await join();
    const second = await join();
    await join();
    await queue.callNext(slug); // #1
    await queue.skip(slug);
    clock.set("2027-01-10T01:04:00Z");
    expect(await queue.returnFromSkip(first.token)).toEqual({ kind: "returned" });
    expect(await queue.getTicket(first.token)).toMatchObject({ status: "waiting", peopleAhead: 0 });
    expect((await queue.getTicket(second.token))?.peopleAhead).toBe(1);
    expect(await queue.callNext(slug)).toEqual({ kind: "called", number: 1 });
    expect(await queue.callNext(slug)).toEqual({ kind: "called", number: 2 });
  });

  it("expires a skipped Ticket after 5 minutes", async () => {
    const first = await join();
    await join();
    await queue.callNext(slug);
    await queue.skip(slug);
    clock.set("2027-01-10T01:05:01Z");
    expect((await queue.getTicket(first.token))?.status).toBe("expired");
    expect(await queue.returnFromSkip(first.token)).toEqual({ kind: "too_late" });
    expect(await queue.callNext(slug)).toEqual({ kind: "called", number: 2 });
  });

  it("only lets a skipped Ticket come back", async () => {
    const first = await join();
    expect(await queue.returnFromSkip(first.token)).toEqual({ kind: "not_skipped" });
    expect(await queue.returnFromSkip("made-up")).toEqual({ kind: "not_found" });
  });

  it("says there is nobody to skip when nobody is called", async () => {
    await join();
    expect(await queue.skip(slug)).toEqual({ kind: "nothing_called" });
  });

  it("marks the called Ticket served", async () => {
    const first = await join();
    await queue.callNext(slug);
    expect(await queue.markServed(slug)).toEqual({ kind: "served", number: 1 });
    expect((await queue.getTicket(first.token))?.status).toBe("served");
    expect((await queue.getQueueStatus(slug))?.nowServing).toBeNull();
    expect(await queue.markServed(slug)).toEqual({ kind: "nothing_called" });
  });

  it("undoes an accidental Call next: the called Ticket waits again and the previous one is called again", async () => {
    const first = await join();
    const second = await join();
    await queue.callNext(slug); // #1
    clock.set("2027-01-10T01:02:00Z");
    await queue.callNext(slug); // oops, #2
    expect(await queue.undoLastCall(slug)).toEqual({ kind: "undone", nowServing: 1 });
    expect((await queue.getTicket(first.token))?.status).toBe("called");
    expect(await queue.getTicket(second.token)).toMatchObject({ status: "waiting", peopleAhead: 0 });
    expect(await queue.callNext(slug)).toEqual({ kind: "called", number: 2 });
  });

  it("undoes a Call next that emptied the line by calling the last served Ticket again", async () => {
    const only = await join();
    await queue.callNext(slug);
    await queue.callNext(slug); // empty, #1 served
    expect(await queue.undoLastCall(slug)).toEqual({ kind: "undone", nowServing: 1 });
    expect((await queue.getTicket(only.token))?.status).toBe("called");
  });

  it("only undoes a Call next: after a Skip there is nothing to undo", async () => {
    const first = await join();
    const second = await join();
    await queue.callNext(slug); // #1
    clock.set("2027-01-10T01:02:00Z");
    await queue.callNext(slug); // #2, #1 served
    await queue.skip(slug); // #2 skipped
    expect(await queue.undoLastCall(slug)).toEqual({ kind: "nothing_to_undo" });
    expect((await queue.getTicket(first.token))?.status).toBe("served");
    expect((await queue.getTicket(second.token))?.status).toBe("skipped");
  });

  it("has nothing to undo after Mark served", async () => {
    const first = await join();
    await queue.callNext(slug);
    await queue.markServed(slug);
    expect(await queue.undoLastCall(slug)).toEqual({ kind: "nothing_to_undo" });
    expect((await queue.getTicket(first.token))?.status).toBe("served");
  });

  it("undoes only once: a second Undo doesn't revive older Tickets", async () => {
    const first = await join();
    const second = await join();
    const third = await join();
    await queue.callNext(slug); // #1
    clock.set("2027-01-10T01:02:00Z");
    await queue.callNext(slug); // #2
    clock.set("2027-01-10T01:04:00Z");
    await queue.callNext(slug); // #3
    expect(await queue.undoLastCall(slug)).toEqual({ kind: "undone", nowServing: 2 });
    expect(await queue.undoLastCall(slug)).toEqual({ kind: "nothing_to_undo" });
    expect((await queue.getTicket(first.token))?.status).toBe("served");
    expect((await queue.getTicket(second.token))?.status).toBe("called");
    expect((await queue.getTicket(third.token))?.status).toBe("waiting");
  });

  it("has nothing to undo before anyone is called", async () => {
    await join();
    expect(await queue.undoLastCall(slug)).toEqual({ kind: "nothing_to_undo" });
  });
});

describe("Opening and closing the Queue", () => {
  const slug = "kuya-barbers";

  it("refuses new joins once Staff close the Queue", async () => {
    await join();
    await queue.setOpen(slug, false);
    expect(await queue.join(slug)).toEqual({ kind: "closed" });
    expect((await queue.getQueueStatus(slug))?.isOpen).toBe(false);
  });

  it("can be closed before anyone joins, and reopened", async () => {
    await queue.setOpen(slug, false);
    expect(await queue.join(slug)).toEqual({ kind: "closed" });
    await queue.setOpen(slug, true);
    expect((await join()).number).toBe(1);
    expect((await queue.getQueueStatus(slug))?.isOpen).toBe(true);
  });

  it("keeps serving people already in line after closing", async () => {
    await join();
    await queue.setOpen(slug, false);
    expect(await queue.callNext(slug)).toEqual({ kind: "called", number: 1 });
  });

  it("opens again by itself the next day", async () => {
    await queue.setOpen(slug, false);
    clock.set("2027-01-11T01:00:00Z");
    expect((await join()).number).toBe(1);
  });

  it("refuses to change an unknown Business", async () => {
    expect(await queue.setOpen("nobody", false)).toEqual({ kind: "business_not_found" });
  });
});

describe("the midnight reset", () => {
  it("shows yesterday's unfinished Tickets as expired right after midnight", async () => {
    const waiting = await join();
    const called = await join();
    await join();
    await queue.callNext("kuya-barbers"); // #1 called
    clock.set("2027-01-10T16:00:00Z"); // 12:00 AM Manila
    expect((await queue.getTicket(waiting.token))?.status).toBe("expired");
    expect((await queue.getTicket(called.token))?.status).toBe("expired");
  });

  it("expires yesterday's unfinished Tickets in the database, and leaves served ones", async () => {
    await join();
    const served = await join();
    await join();
    await queue.callNext("kuya-barbers");
    await queue.callNext("kuya-barbers"); // #1 served, #2 called
    await queue.markServed("kuya-barbers"); // #2 served
    clock.set("2027-01-10T16:05:00Z");
    expect(await queue.expireLeftoverTickets()).toBe(1); // only #3 was still waiting
    expect((await queue.getTicket(served.token))?.status).toBe("served");
  });

  it("doesn't touch today's Tickets", async () => {
    const today = await join();
    expect(await queue.expireLeftoverTickets()).toBe(0);
    expect((await queue.getTicket(today.token))?.status).toBe("waiting");
  });
});

describe("leaving the Queue", () => {
  it("lets a waiting Customer leave, and everyone behind moves up", async () => {
    await join();
    const second = await join();
    const third = await join();
    expect(await queue.leave(second.token)).toEqual({ kind: "left" });
    expect((await queue.getTicket(second.token))?.status).toBe("left");
    expect((await queue.getTicket(third.token))?.peopleAhead).toBe(1);
    await queue.callNext("kuya-barbers");
    expect(await queue.callNext("kuya-barbers")).toEqual({ kind: "called", number: 3 });
  });

  it("lets a skipped Customer leave", async () => {
    const first = await join();
    await queue.callNext("kuya-barbers");
    await queue.skip("kuya-barbers");
    expect(await queue.leave(first.token)).toEqual({ kind: "left" });
  });

  it("doesn't let a called or served Customer leave", async () => {
    const first = await join();
    await queue.callNext("kuya-barbers");
    expect(await queue.leave(first.token)).toEqual({ kind: "cannot_leave" });
    expect(await queue.leave("made-up")).toEqual({ kind: "not_found" });
  });
});
