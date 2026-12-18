import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "@/db/pglite";
import { createQueue } from "@/queue/queue";
import { createStaff, type Staff } from "./staff";

let staff: Staff;
let now: Date;

beforeEach(async () => {
  const db = await createTestDb();
  const queue = createQueue({ db, clock: { now: () => new Date("2027-01-10T01:00:00Z") } });
  await queue.createBusiness({ slug: "kuya-barbers", name: "Kuya's Barbershop" });
  await queue.createBusiness({ slug: "dra-clinic", name: "Dra. Santos Clinic" });
  now = new Date("2027-01-10T01:00:00Z");
  staff = createStaff({ db, now: () => now });
});

describe("Staff PIN", () => {
  it("signs Staff in with the right PIN", async () => {
    await staff.setPin("kuya-barbers", "482913");
    const session = await staff.signIn("kuya-barbers", "482913");
    if (session.kind !== "ok") throw new Error("expected sign-in");
    expect(await staff.businessFor(session.token)).toBe("kuya-barbers");
  });

  it("refuses a wrong PIN", async () => {
    await staff.setPin("kuya-barbers", "482913");
    expect(await staff.signIn("kuya-barbers", "000000")).toEqual({ kind: "wrong" });
  });

  it("refuses everyone before a PIN is set", async () => {
    expect(await staff.signIn("kuya-barbers", "")).toEqual({ kind: "wrong" });
    expect(await staff.signIn("kuya-barbers", "123456")).toEqual({ kind: "wrong" });
  });

  it("doesn't let one Business's PIN open another Business", async () => {
    await staff.setPin("kuya-barbers", "482913");
    await staff.setPin("dra-clinic", "111111");
    expect(await staff.signIn("dra-clinic", "482913")).toEqual({ kind: "wrong" });
  });

  it("only accepts PINs of 6 to 8 digits", async () => {
    await expect(staff.setPin("kuya-barbers", "12a456")).rejects.toThrow();
    await expect(staff.setPin("kuya-barbers", "12345")).rejects.toThrow();
    await expect(staff.setPin("kuya-barbers", "123456789")).rejects.toThrow();
  });

  it("signs out every Staff phone when the PIN changes", async () => {
    await staff.setPin("kuya-barbers", "482913");
    const session = await staff.signIn("kuya-barbers", "482913");
    if (session.kind !== "ok") throw new Error("expected sign-in");
    await staff.setPin("kuya-barbers", "550055");
    expect(await staff.businessFor(session.token)).toBeNull();
    expect(await staff.signIn("kuya-barbers", "482913")).toEqual({ kind: "wrong" });
    expect((await staff.signIn("kuya-barbers", "550055")).kind).toBe("ok");
  });

  it("returns nothing for an unknown session", async () => {
    expect(await staff.businessFor("made-up")).toBeNull();
  });

  it("refuses an unknown Business", async () => {
    expect(await staff.signIn("nobody", "123456")).toEqual({ kind: "wrong" });
    await expect(staff.setPin("nobody", "123456")).rejects.toThrow();
  });

  it("locks sign-in for 15 minutes after 5 wrong PINs, even for the right PIN", async () => {
    await staff.setPin("kuya-barbers", "482913");
    for (let i = 0; i < 5; i++) expect(await staff.signIn("kuya-barbers", "000000")).toEqual({ kind: "wrong" });
    expect(await staff.signIn("kuya-barbers", "482913")).toEqual({ kind: "locked" });
    now = new Date(now.getTime() + 15 * 60 * 1000 + 1);
    expect((await staff.signIn("kuya-barbers", "482913")).kind).toBe("ok");
  });

  it("forgets wrong tries after a right PIN", async () => {
    await staff.setPin("kuya-barbers", "482913");
    for (let i = 0; i < 4; i++) await staff.signIn("kuya-barbers", "000000");
    await staff.signIn("kuya-barbers", "482913");
    for (let i = 0; i < 4; i++) await staff.signIn("kuya-barbers", "000000");
    expect((await staff.signIn("kuya-barbers", "482913")).kind).toBe("ok");
  });

  it("ends a Staff session after 30 days", async () => {
    await staff.setPin("kuya-barbers", "482913");
    const session = await staff.signIn("kuya-barbers", "482913");
    if (session.kind !== "ok") throw new Error("expected sign-in");
    now = new Date(now.getTime() + 29 * 24 * 60 * 60 * 1000);
    expect(await staff.businessFor(session.token)).toBe("kuya-barbers");
    now = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);
    expect(await staff.businessFor(session.token)).toBeNull();
  });

  it("signs one phone out", async () => {
    await staff.setPin("kuya-barbers", "482913");
    const session = await staff.signIn("kuya-barbers", "482913");
    if (session.kind !== "ok") throw new Error("expected sign-in");
    await staff.signOut(session.token);
    expect(await staff.businessFor(session.token)).toBeNull();
  });
});
