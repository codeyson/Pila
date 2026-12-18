// Creates a Business and prints its join URL (what the Join QR should point to).
// Usage: npm run create-business -- <slug> "<Business name>" [alert threshold]
import { getDb } from "@/db/postgres";
import { createQueue } from "@/queue/queue";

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
const base = process.env.PUBLIC_BASE_URL ?? "http://localhost:3000";
console.log(`Created ${name}.`);
console.log(`Join URL (put this in the QR code): ${base}/q/${business.slug}`);
process.exit(0);
