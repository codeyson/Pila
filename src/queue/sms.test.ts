import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "@/db/pglite";
import type { Db } from "@/db/db";
import { createFakeNotifier } from "@/notify/notifier";
import { createQueue, type Queue } from "./queue";
import { createOwners } from "@/owner/owner";

let db: Db;
let notifier: ReturnType<typeof createFakeNotifier>;
let queue: Queue;
let now: Date;
const slug = "kuya-barbers";

beforeEach(async () => {
  db = await createTestDb();
  now = new Date("2027-01-10T01:00:00Z");
  notifier = createFakeNotifier();
  queue = createQueue({ db, clock: { now: () => now }, notifier });
  await queue.createBusiness({ slug, name: "Kuya's Barbershop", alertThreshold: 2 });
});

/** Three Customers without a phone, so the next one joins beyond the threshold of 2. */
async function fillLine() {
  for (let i = 0; i < 3; i++) await join();
}

async function join(phone?: string) {
  const result = await queue.join(slug, { phone });
  if (result.kind !== "joined") throw new Error(`expected to join, got ${result.kind}`);
  return result;
}

describe("the one SMS alert", () => {
  it("texts a Customer once when they reach the Alert threshold", async () => {
    for (let i = 0; i < 4; i++) await join(); // #1-#4, no phone
    await join("0917 123 4567"); // #5: 4 ahead
    expect(notifier.sent).toEqual([]);
    await queue.callNext(slug); // 3 ahead
    expect(notifier.sent).toEqual([]);
    await queue.callNext(slug); // 2 ahead -> alert
    expect(notifier.sent).toEqual([
      { to: "+639171234567", message: "PilaPilot: #5, 2 na lang bago ka! Bumalik na sa Kuya's Barbershop." },
    ]);
    await queue.callNext(slug);
    await queue.callNext(slug);
    expect(notifier.sent).toHaveLength(1);
  });

  it("doesn't text someone who joins already within the threshold; texts them when they're next", async () => {
    await join();
    await join();
    await join("09171234567"); // #3: 2 ahead, threshold 2, their screen already says so
    expect(notifier.sent).toEqual([]);
    await queue.callNext(slug); // 1 ahead
    expect(notifier.sent).toEqual([]);
    await queue.callNext(slug); // next
    expect(notifier.sent).toEqual([
      { to: "+639171234567", message: "PilaPilot: #3, ikaw na ang susunod! Bumalik na sa Kuya's Barbershop." },
    ]);
  });

  it("never texts someone who joins an empty line", async () => {
    await join("09171234567");
    await queue.callNext(slug);
    expect(notifier.sent).toEqual([]);
  });

  it("never texts a Customer who gave no phone number", async () => {
    await join();
    await join();
    await queue.callNext(slug);
    expect(notifier.sent).toEqual([]);
  });

  it("refuses a phone number that isn't a Philippine mobile number", async () => {
    expect(await queue.join(slug, { phone: "12345" })).toEqual({ kind: "invalid_phone" });
  });

  it("stops texting once the Business reaches its monthly SMS cap", async () => {
    await db.query(`update business set sms_monthly_cap = 2 where slug = $1`, [slug]);
    await fillLine();
    await join("09170000001");
    await join("09170000002");
    await join("09170000003");
    for (let i = 0; i < 4; i++) await queue.callNext(slug); // all three reach the threshold, the last over the cap
    expect(notifier.sent.map((s) => s.to)).toEqual(["+639170000001", "+639170000002"]);
  });

  it("counts the cap per calendar month in Manila", async () => {
    await db.query(`update business set sms_monthly_cap = 1 where slug = $1`, [slug]);
    await fillLine();
    await join("09170000001");
    await queue.callNext(slug);
    now = new Date("2027-02-01T01:00:00Z");
    await fillLine();
    await join("09170000002");
    await queue.callNext(slug);
    expect(notifier.sent).toHaveLength(2);
  });

  it("deletes phone numbers at the midnight reset but keeps the month's SMS count", async () => {
    await fillLine();
    await join("09170000001");
    await queue.callNext(slug);
    now = new Date("2027-01-10T16:05:00Z");
    await queue.expireLeftoverTickets();
    const [row] = await db.query<{ phones: number }>(`select count(phone)::int as phones from ticket`);
    expect(row.phones).toBe(0);
    expect(await queue.smsSentThisMonth(slug)).toBe(1);
  });

  it("reports how many SMS were sent this month", async () => {
    await fillLine();
    await join("09170000001");
    await join("09170000002");
    await queue.callNext(slug);
    await queue.callNext(slug);
    expect(await queue.smsSentThisMonth(slug)).toBe(2);
  });
});

describe("SMS after someone leaves", () => {
  it("texts the Customer who moved within the threshold because someone left", async () => {
    await join();
    const second = await join();
    await join();
    await join("09171234567"); // #4: 3 ahead, threshold 2
    expect(notifier.sent).toEqual([]);
    await queue.leave(second.token);
    expect(notifier.sent.map((s) => s.message)).toEqual([
      "PilaPilot: #4, 2 na lang bago ka! Bumalik na sa Kuya's Barbershop.",
    ]);
  });
});

describe("Owner settings and stats", () => {
  it("changing the Alert threshold changes when the SMS fires", async () => {
    expect(await queue.setAlertThreshold(slug, 0)).toEqual({ kind: "ok" });
    await join();
    await join();
    await join("09171234567"); // 2 ahead, threshold 0
    await queue.callNext(slug);
    expect(notifier.sent).toEqual([]);
    await queue.callNext(slug);
    expect(notifier.sent).toHaveLength(1);
  });

  it("only accepts a threshold from 0 to 20", async () => {
    expect(await queue.setAlertThreshold(slug, 21)).toEqual({ kind: "invalid" });
    expect(await queue.setAlertThreshold(slug, -1)).toEqual({ kind: "invalid" });
    expect(await queue.setAlertThreshold(slug, 1.5)).toEqual({ kind: "invalid" });
    expect(await queue.setAlertThreshold("nobody", 3)).toEqual({ kind: "business_not_found" });
  });

  it("shows today's served count, this month's SMS against the cap, and the settings", async () => {
    await fillLine();
    await join("09170000001"); // #4
    await queue.callNext(slug);
    await queue.callNext(slug);
    await queue.callNext(slug); // #1 and #2 served, #3 called, #4 texted
    expect(await queue.getOwnerStats(slug)).toMatchObject({
      servedToday: 2,
      smsThisMonth: 1,
      smsMonthlyCap: 300,
      alertThreshold: 2,
    });
  });
});

describe("SMS and approval", () => {
  async function signUpUnapproved() {
    const owners = createOwners({ db, now: () => now });
    const result = await owners.signUp({
      businessName: "Juan's Barbershop",
      email: "juan@example.com",
      password: "gupit gupit 123",
      mobile: "09171234567",
      slug: "juans",
    });
    if (result.kind !== "ok") throw new Error(result.kind);
  }

  it("sends no SMS for a Business that signed up and isn't Approved yet", async () => {
    await signUpUnapproved();
    await queue.join("juans");
    await queue.join("juans", { phone: "0917 123 4567" });
    await queue.callNext("juans"); // #2 is next
    expect(notifier.sent).toEqual([]);
    expect((await queue.getOwnerStats("juans"))?.approved).toBe(false);
  });

  it("can't take phone numbers for texts until Approved", async () => {
    await signUpUnapproved();
    expect(await queue.canText("juans")).toBe(false);
    await db.query(`update business set approved = true where slug = 'juans'`);
    expect(await queue.canText("juans")).toBe(true);
    expect(await queue.canText("nobody-here")).toBe(false);
  });

  it("stops taking phone numbers once this month's SMS are used up", async () => {
    await db.query(`update business set sms_monthly_cap = 1 where slug = $1`, [slug]);
    expect(await queue.canText(slug)).toBe(true);
    await fillLine();
    await join("0917 123 4567"); // #4: 3 ahead
    await queue.callNext(slug); // 2 ahead -> the month's one SMS
    expect(notifier.sent).toHaveLength(1);
    expect(await queue.canText(slug)).toBe(false);
  });

  it("treats Businesses made by hand as Approved", async () => {
    expect((await queue.getOwnerStats(slug))?.approved).toBe(true);
  });
});
