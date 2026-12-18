import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "@/db/pglite";
import type { Db } from "@/db/db";
import { createQueue } from "@/queue/queue";
import { createOwners, type Owners } from "./owner";

let owners: Owners;
let now: Date;
let db: Db;

function ok<T extends { kind: string }>(result: T): Extract<T, { kind: "ok" }> {
  if (result.kind !== "ok") throw new Error(`expected sign-in, got ${result.kind}`);
  return result as Extract<T, { kind: "ok" }>;
}

beforeEach(async () => {
  db = await createTestDb();
  const queue = createQueue({ db, clock: { now: () => new Date("2027-01-10T01:00:00Z") } });
  await queue.createBusiness({ slug: "kuya-barbers", name: "Kuya's Barbershop" });
  await queue.createBusiness({ slug: "dra-clinic", name: "Dra. Santos Clinic" });
  now = new Date("2027-01-10T01:00:00Z");
  owners = createOwners({ db, now: () => now });
});

describe("Owner login", () => {
  it("signs the Owner in with their email and password", async () => {
    await owners.setOwner("kuya-barbers", "Kuya@Example.com", "correct horse battery");
    const session = ok(await owners.signIn("kuya@example.com ", "correct horse battery"));
    expect(session.businessSlug).toBe("kuya-barbers");
    expect(await owners.businessFor(session.token)).toBe("kuya-barbers");
  });

  it("refuses a wrong password or unknown email", async () => {
    await owners.setOwner("kuya-barbers", "kuya@example.com", "correct horse battery");
    expect(await owners.signIn("kuya@example.com", "wrong password")).toEqual({ kind: "wrong" });
    expect(await owners.signIn("nobody@example.com", "correct horse battery")).toEqual({ kind: "wrong" });
  });

  it("requires a password of at least 8 characters and a real-looking email", async () => {
    await expect(owners.setOwner("kuya-barbers", "kuya@example.com", "short")).rejects.toThrow();
    await expect(owners.setOwner("kuya-barbers", "not-an-email", "long enough pw")).rejects.toThrow();
  });

  it("keeps each Owner to their own Business", async () => {
    await owners.setOwner("kuya-barbers", "kuya@example.com", "password one");
    await owners.setOwner("dra-clinic", "dra@example.com", "password two");
    const session = ok(await owners.signIn("dra@example.com", "password two"));
    expect(await owners.businessFor(session.token)).toBe("dra-clinic");
  });

  it("doesn't let one email own two Businesses", async () => {
    await owners.setOwner("kuya-barbers", "kuya@example.com", "password one");
    await expect(owners.setOwner("dra-clinic", "kuya@example.com", "password two")).rejects.toThrow();
  });

  it("signs out old sessions when the password changes", async () => {
    await owners.setOwner("kuya-barbers", "kuya@example.com", "password one");
    const session = ok(await owners.signIn("kuya@example.com", "password one"));
    await owners.setOwner("kuya-barbers", "kuya@example.com", "password two");
    expect(await owners.businessFor(session.token)).toBeNull();
  });

  it("signs out one session", async () => {
    await owners.setOwner("kuya-barbers", "kuya@example.com", "password one");
    const session = ok(await owners.signIn("kuya@example.com", "password one"));
    await owners.signOut(session.token);
    expect(await owners.businessFor(session.token)).toBeNull();
  });

  it("locks an email for 15 minutes after 5 wrong passwords", async () => {
    await owners.setOwner("kuya-barbers", "kuya@example.com", "password one");
    for (let i = 0; i < 5; i++) await owners.signIn("kuya@example.com", "guess");
    expect(await owners.signIn("Kuya@example.com", "password one")).toEqual({ kind: "locked" });
    now = new Date(now.getTime() + 15 * 60 * 1000 + 1);
    ok(await owners.signIn("kuya@example.com", "password one"));
  });

  it("ends an Owner session after 30 days", async () => {
    await owners.setOwner("kuya-barbers", "kuya@example.com", "password one");
    const session = ok(await owners.signIn("kuya@example.com", "password one"));
    now = new Date(now.getTime() + 31 * 24 * 60 * 60 * 1000);
    expect(await owners.businessFor(session.token)).toBeNull();
  });
});

describe("Signup", () => {
  const form = {
    businessName: "Juan's Barbershop",
    email: "Juan@Example.com",
    password: "gupit gupit 123",
    mobile: "0917 123 4567",
    slug: "juans-barbershop",
  };

  it("creates the Business and signs its Owner in", async () => {
    const result = await owners.signUp(form);
    if (result.kind !== "ok") throw new Error(`expected ok, got ${result.kind}`);
    expect(result.businessSlug).toBe("juans-barbershop");
    expect(await owners.businessFor(result.token)).toBe("juans-barbershop");
    expect(ok(await owners.signIn("juan@example.com", "gupit gupit 123")).businessSlug).toBe("juans-barbershop");
  });

  it("gives the new Business a Queue that works right away", async () => {
    await owners.signUp(form);
    const queue = createQueue({ db, clock: { now: () => now } });
    expect(await queue.findBusiness("juans-barbershop")).toMatchObject({ name: "Juan's Barbershop" });
    expect((await queue.join("juans-barbershop")).kind).toBe("joined");
  });

  it("suggests a Slug from the business name, avoiding taken ones", async () => {
    expect(await owners.suggestSlug("Juan's Barbershop & Spa")).toBe("juans-barbershop-spa");
    expect(await owners.suggestSlug("Kuya Barbers")).toBe("kuya-barbers-2");
    expect(await owners.suggestSlug("Ñiño Café")).toBe("nino-cafe");
    expect(await owners.suggestSlug("!!")).toBe("shop-pila");
  });

  it("refuses a taken Slug and suggests a free one", async () => {
    expect(await owners.signUp({ ...form, businessName: "Kuya Barbers", slug: "kuya-barbers" })).toEqual({
      kind: "slug_taken",
      suggestion: "kuya-barbers-2",
    });
  });

  it("refuses an email that already owns a Business", async () => {
    await owners.setOwner("kuya-barbers", "juan@example.com", "correct horse battery");
    expect(await owners.signUp(form)).toEqual({ kind: "email_taken" });
  });

  it("checks every field", async () => {
    const field = async (patch: Partial<typeof form>) => {
      const result = await owners.signUp({ ...form, ...patch });
      return result.kind === "invalid" ? result.field : result.kind;
    };
    expect(await field({ businessName: " " })).toBe("businessName");
    expect(await field({ email: "juan" })).toBe("email");
    expect(await field({ password: "short" })).toBe("password");
    expect(await field({ mobile: "12345" })).toBe("mobile");
    expect(await field({ slug: "Juan's" })).toBe("slug");
    expect(await field({ slug: "ab" })).toBe("slug");
    expect(await field({ slug: "-juan" })).toBe("slug");
  });
});
