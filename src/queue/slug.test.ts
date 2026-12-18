import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "@/db/pglite";
import type { Db } from "@/db/db";
import { createOwners, type Owners } from "@/owner/owner";
import { createStaff } from "@/staff/staff";
import { createQueue, type Queue } from "./queue";

let db: Db;
let queue: Queue;
let owners: Owners;
const now = () => new Date("2027-01-10T01:00:00Z");

beforeEach(async () => {
  db = await createTestDb();
  queue = createQueue({ db, clock: { now } });
  owners = createOwners({ db, now });
  await queue.createBusiness({ slug: "kuya-barbers", name: "Kuya's Barbershop" });
  await queue.createBusiness({ slug: "dra-clinic", name: "Dra. Santos Clinic" });
});

describe("renaming the Slug", () => {
  it("moves the Business to the new Slug", async () => {
    expect(await queue.renameSlug("kuya-barbers", "Kuya-Cuts")).toEqual({ kind: "ok", slug: "kuya-cuts" });
    expect(await queue.findBusiness("kuya-cuts")).toMatchObject({ slug: "kuya-cuts", name: "Kuya's Barbershop" });
    expect((await queue.join("kuya-cuts")).kind).toBe("joined");
  });

  it("keeps the old Slug leading to the Business, so old posters work", async () => {
    await queue.renameSlug("kuya-barbers", "kuya-cuts");
    await queue.renameSlug("kuya-cuts", "kuya-cuts-sm");
    expect((await queue.findBusiness("kuya-barbers"))?.slug).toBe("kuya-cuts-sm");
    expect((await queue.findBusiness("kuya-cuts"))?.slug).toBe("kuya-cuts-sm");
  });

  it("keeps old Slugs reserved from other Businesses and from Signup", async () => {
    await queue.renameSlug("kuya-barbers", "kuya-cuts");
    expect(await queue.renameSlug("dra-clinic", "kuya-barbers")).toEqual({ kind: "taken" });
    expect(await queue.renameSlug("dra-clinic", "kuya-cuts")).toEqual({ kind: "taken" });
    expect(await owners.suggestSlug("Kuya Barbers")).toBe("kuya-barbers-2");
    const signup = await owners.signUp({
      businessName: "Kuya Barbers",
      email: "new@example.com",
      password: "long enough pw",
      mobile: "09171234567",
      slug: "kuya-barbers",
    });
    expect(signup.kind).toBe("slug_taken");
  });

  it("lets a Business take back its own old Slug", async () => {
    await queue.renameSlug("kuya-barbers", "kuya-cuts");
    expect(await queue.renameSlug("kuya-cuts", "kuya-barbers")).toEqual({ kind: "ok", slug: "kuya-barbers" });
    expect((await queue.findBusiness("kuya-cuts"))?.slug).toBe("kuya-barbers");
  });

  it("refuses invalid Slugs", async () => {
    expect(await queue.renameSlug("kuya-barbers", "a")).toEqual({ kind: "invalid" });
    expect(await queue.renameSlug("kuya-barbers", "kuya barbers")).toEqual({ kind: "invalid" });
  });

  it("keeps Owner and Staff sessions working", async () => {
    await owners.setOwner("kuya-barbers", "kuya@example.com", "correct horse battery");
    const owner = await owners.signIn("kuya@example.com", "correct horse battery");
    if (owner.kind !== "ok") throw new Error(owner.kind);
    const staff = createStaff({ db, now });
    await staff.setPin("kuya-barbers", "123456");
    const session = await staff.signIn("kuya-barbers", "123456");
    if (session.kind !== "ok") throw new Error(session.kind);

    await queue.renameSlug("kuya-barbers", "kuya-cuts");
    expect(await owners.businessFor(owner.token)).toBe("kuya-cuts");
    expect(await staff.businessFor(session.token)).toBe("kuya-cuts");
  });
});
