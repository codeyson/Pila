// Creates a Business with a random Staff PIN, and prints its join URL
// (what the Join QR should point to) and its Staff screen URL.
// Usage: npm run create-business -- <slug> "<Business name>" [alert threshold]
import { getDb } from "@/db/postgres";
import { randomInt } from "node:crypto";
import { createQueue } from "@/queue/queue";
import { createStaff } from "@/staff/staff";

const [slug, name, threshold] = process.argv.slice(2);
if (!slug || !name || !/^[a-z0-9-]+$/.test(slug)) {
  console.error('Usage: npm run create-business -- <slug> "<Business name>" [alert threshold]');
  console.error("The slug uses lowercase letters, numbers and dashes, e.g. kuya-barbers.");
  process.exit(1);
}

const queue = createQueue({ db: getDb(), clock: { now: () => new Date() } });
const business = await queue.createBusiness({
  slug,
  name,
  alertThreshold: threshold ? Number(threshold) : undefined,
});
const pin = String(randomInt(0, 1_000_000)).padStart(6, "0");
await createStaff({ db: getDb() }).setPin(business.slug, pin);

const base = process.env.PUBLIC_BASE_URL ?? "http://localhost:3000";
console.log(`Created ${name}.`);
console.log(`Join URL (put this in the QR code): ${base}/q/${business.slug}`);
console.log(`Staff screen: ${base}/staff/${business.slug}`);
console.log(`Staff PIN: ${pin}  (change it with: npm run set-staff-pin -- ${business.slug} <new PIN>)`);
process.exit(0);
