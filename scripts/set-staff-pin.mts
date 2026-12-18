// Sets a Business's Staff PIN (6 to 8 digits) and signs out every Staff phone.
// Usage: npm run set-staff-pin -- <slug> <PIN>
import { getDb } from "@/db/postgres";
import { createStaff } from "@/staff/staff";

const [slug, pin] = process.argv.slice(2);
if (!slug || !pin) {
  console.error("Usage: npm run set-staff-pin -- <slug> <PIN>");
  process.exit(1);
}
try {
  await createStaff({ db: getDb() }).setPin(slug, pin);
  console.log(`Staff PIN for ${slug} changed. Staff need to sign in again.`);
  process.exit(0);
} catch (error) {
  console.error((error as Error).message);
  process.exit(1);
}
