// Makes (or refills) a demo shop with a week of customers and a line right now,
// so a sales demo never starts on an empty screen. Invented data: use it on a
// demo shop only. It refuses a Slug that belongs to a shop it didn't make.
// Usage: npm run seed-demo -- [slug] [owner email] [owner password] [staff PIN]
import { getDb } from "@/db/postgres";
import { createOwners } from "@/owner/owner";
import { createQueue } from "@/queue/queue";
import { createStaff } from "@/staff/staff";

const [slug = "demo-barbershop", email, password, pin = "123456"] = process.argv.slice(2);
const NAME = "Demo Barbershop";
const db = getDb();

let now = new Date();
const clock = { now: () => now };
const queue = createQueue({ db, clock });

const existing = await queue.findBusiness(slug);
if (existing && existing.name !== NAME) {
  console.error(`"${slug}" is a real shop (${existing.name}). Choose another slug.`);
  process.exit(1);
}
if (existing) {
  await db.query(`delete from queue_day where business_id = (select id from business where slug = $1)`, [slug]);
} else {
  await queue.createBusiness({ slug, name: NAME });
}
await createStaff({ db }).setPin(slug, pin);
if (email && password) await createOwners({ db }).setOwner(slug, email, password);

const MINUTE = 60_000;
const start = Date.now();
/** A steady but uneven shop: the same numbers every time, so a demo is repeatable. */
const wobble = (n: number) => ((n * 7919) % 13) / 13;

/** Serves `count` Customers that end at `endsAt`; they come in faster than they're served, so waits grow. */
async function runDay(count: number, endsAt: number) {
  const pace = 11 * MINUTE;
  const opens = endsAt - count * pace;
  const events: { at: number; run: () => Promise<unknown> }[] = [];
  const tokens: string[] = [];
  for (let i = 0; i < count; i++) {
    events.push({
      at: opens + i * pace * 0.8 - wobble(i) * 6 * MINUTE,
      run: async () => {
        const ticket = await queue.join(slug);
        if (ticket.kind !== "joined") return;
        tokens.push(ticket.token);
        if (i % 17 === 9) await queue.leave(ticket.token);
      },
    });
    events.push({ at: opens + (i + 0.15 + wobble(i) * 0.4) * pace, run: () => queue.callNext(slug) });
  }
  events.push({ at: endsAt, run: () => queue.markServed(slug) });
  for (const event of events.sort((a, b) => a.at - b.at)) {
    now = new Date(event.at);
    await event.run();
  }
  for (const [i, token] of tokens.entries()) if (i % 3 !== 0) await queue.rate(token, i % 11 === 1 ? 2 : 3);
}

// Past days close at 6 PM Manila; today ends a moment ago.
const today = new Date(start + 8 * 60 * MINUTE).toISOString().slice(0, 10);
for (const [i, count] of [24, 19, 27, 31, 36, 40].entries()) {
  await runDay(count, Date.parse(`${today}T10:00:00Z`) - (6 - i) * 24 * 60 * MINUTE);
}
const sinceMidnight = start - Date.parse(`${today}T00:00:00+08:00`);
await runDay(Math.min(21, Math.floor(sinceMidnight / (13 * MINUTE))), start - 4 * MINUTE);
for (let i = 7; i > 0; i--) {
  now = new Date(start - i * 3 * MINUTE);
  await queue.join(slug);
}
now = new Date(start - 3 * MINUTE);
await queue.callNext(slug);

console.log(`Demo shop ready: /q/${slug}  /staff/${slug} (PIN ${pin})  /display/${slug}`);
process.exit(0);
