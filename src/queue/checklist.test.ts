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
    expect(await checklist()).toEqual({ staffPinSet: false, posterOpened: false, triedJoining: false });
  });

  it("ticks off each step as it happens, then disappears", async () => {
    await createStaff({ db, now }).setPin("juans", "123456");
    expect(await checklist()).toEqual({ staffPinSet: true, posterOpened: false, triedJoining: false });
    await queue.markPosterOpened("juans");
    expect(await checklist()).toEqual({ staffPinSet: true, posterOpened: true, triedJoining: false });
    await queue.join("juans");
    expect(await checklist()).toBeNull();
  });

  it("isn't shown to Businesses made by hand", async () => {
    await queue.createBusiness({ slug: "kuya-barbers", name: "Kuya's Barbershop" });
    expect(await checklist("kuya-barbers")).toBeNull();
  });
});
