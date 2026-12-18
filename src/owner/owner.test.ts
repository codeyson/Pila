import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "@/db/pglite";
import { createQueue } from "@/queue/queue";
import { createOwners, type Owners } from "./owner";

let owners: Owners;

beforeEach(async () => {
  const db = await createTestDb();
  const queue = createQueue({ db, clock: { now: () => new Date("2027-01-10T01:00:00Z") } });
  await queue.createBusiness({ slug: "kuya-barbers", name: "Kuya's Barbershop" });
  await queue.createBusiness({ slug: "dra-clinic", name: "Dra. Santos Clinic" });
  owners = createOwners({ db });
});

describe("Owner login", () => {
  it("signs the Owner in with their email and password", async () => {
    await owners.setOwner("kuya-barbers", "Kuya@Example.com", "correct horse battery");
    const session = await owners.signIn("kuya@example.com ", "correct horse battery");
    expect(session?.businessSlug).toBe("kuya-barbers");
    expect(await owners.businessFor(session!.token)).toBe("kuya-barbers");
  });

  it("refuses a wrong password or unknown email", async () => {
    await owners.setOwner("kuya-barbers", "kuya@example.com", "correct horse battery");
    expect(await owners.signIn("kuya@example.com", "wrong password")).toBeNull();
    expect(await owners.signIn("nobody@example.com", "correct horse battery")).toBeNull();
  });

  it("requires a password of at least 8 characters and a real-looking email", async () => {
    await expect(owners.setOwner("kuya-barbers", "kuya@example.com", "short")).rejects.toThrow();
    await expect(owners.setOwner("kuya-barbers", "not-an-email", "long enough pw")).rejects.toThrow();
  });

  it("keeps each Owner to their own Business", async () => {
    await owners.setOwner("kuya-barbers", "kuya@example.com", "password one");
    await owners.setOwner("dra-clinic", "dra@example.com", "password two");
    const session = await owners.signIn("dra@example.com", "password two");
    expect(await owners.businessFor(session!.token)).toBe("dra-clinic");
  });

  it("doesn't let one email own two Businesses", async () => {
    await owners.setOwner("kuya-barbers", "kuya@example.com", "password one");
    await expect(owners.setOwner("dra-clinic", "kuya@example.com", "password two")).rejects.toThrow();
  });

  it("signs out old sessions when the password changes", async () => {
    await owners.setOwner("kuya-barbers", "kuya@example.com", "password one");
    const session = await owners.signIn("kuya@example.com", "password one");
    await owners.setOwner("kuya-barbers", "kuya@example.com", "password two");
    expect(await owners.businessFor(session!.token)).toBeNull();
  });

  it("signs out one session", async () => {
    await owners.setOwner("kuya-barbers", "kuya@example.com", "password one");
    const session = await owners.signIn("kuya@example.com", "password one");
    await owners.signOut(session!.token);
    expect(await owners.businessFor(session!.token)).toBeNull();
  });
});
