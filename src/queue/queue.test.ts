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
    expect(await queue.getTicket(token)).toEqual({
      number: 1,
      status: "waiting",
      businessName: "Kuya's Barbershop",
      businessSlug: "kuya-barbers",
      day: "2027-01-10",
      nowServing: null,
      peopleAhead: 0,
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
    expect(await queue.getQueueStatus("kuya-barbers")).toEqual({
      businessName: "Kuya's Barbershop",
      nowServing: 1,
      waitingCount: 2,
    });
  });

  it("starts empty each day", async () => {
    await join();
    clock.set("2027-01-11T01:00:00Z");
    expect(await queue.getQueueStatus("kuya-barbers")).toEqual({
      businessName: "Kuya's Barbershop",
      nowServing: null,
      waitingCount: 0,
    });
  });

  it("returns nothing for an unknown Business", async () => {
    expect(await queue.getQueueStatus("nobody")).toBeNull();
  });
});
