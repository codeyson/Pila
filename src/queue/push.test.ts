import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "@/db/pglite";
import { createFakeNotifier, type PushTarget } from "@/notify/notifier";
import { createQueue, type Queue } from "./queue";

let notifier: ReturnType<typeof createFakeNotifier>;
let queue: Queue;
const slug = "kuya-barbers";

const sub = (id: string): PushTarget => ({
  endpoint: `https://push.example/${id}`,
  keys: { p256dh: `p256dh-${id}`, auth: `auth-${id}` },
});

beforeEach(async () => {
  const db = await createTestDb();
  notifier = createFakeNotifier();
  queue = createQueue({ db, clock: { now: () => new Date("2027-01-10T01:00:00Z") }, notifier });
  await queue.createBusiness({ slug, name: "Kuya's Barbershop" });
});

async function join() {
  const result = await queue.join(slug);
  if (result.kind !== "joined") throw new Error(result.kind);
  return result;
}

describe("push notifications", () => {
  it("tells subscribed waiting Customers the new Number and their place on each call", async () => {
    await join();
    await join();
    const third = await join();
    expect(await queue.savePushSubscription(third.token, sub("c"))).toBe(true);
    await queue.callNext(slug);
    expect(notifier.pushed).toEqual([
      {
        to: sub("c").endpoint,
        message: { title: "Now serving #1", body: "You're #3. 1 person ahead of you.", url: `/t/${third.token}` },
      },
    ]);
  });

  it("tells the called Customer it's their turn", async () => {
    const first = await join();
    await queue.savePushSubscription(first.token, sub("a"));
    await queue.callNext(slug);
    expect(notifier.pushed).toEqual([
      {
        to: sub("a").endpoint,
        message: { title: "It's your turn! (#1)", body: "Please go to the counter at Kuya's Barbershop.", url: `/t/${first.token}` },
      },
    ]);
  });

  it("sends nothing to Customers who didn't subscribe", async () => {
    await join();
    await join();
    await queue.callNext(slug);
    expect(notifier.pushed).toEqual([]);
  });

  it("forgets a subscription the browser has dropped", async () => {
    await join();
    const second = await join();
    await queue.savePushSubscription(second.token, sub("b"));
    notifier.goneEndpoints.add(sub("b").endpoint);
    await queue.callNext(slug);
    notifier.goneEndpoints.clear();
    await queue.callNext(slug);
    expect(notifier.pushed).toHaveLength(1);
  });

  it("refuses to subscribe an unknown Ticket", async () => {
    expect(await queue.savePushSubscription("nope", sub("x"))).toBe(false);
  });
});
