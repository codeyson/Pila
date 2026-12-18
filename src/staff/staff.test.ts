import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "@/db/pglite";
import { createQueue } from "@/queue/queue";
import { createStaff, type Staff } from "./staff";

let staff: Staff;

beforeEach(async () => {
  const db = await createTestDb();
  const queue = createQueue({ db, clock: { now: () => new Date("2027-01-10T01:00:00Z") } });
  await queue.createBusiness({ slug: "kuya-barbers", name: "Kuya's Barbershop" });
  await queue.createBusiness({ slug: "dra-clinic", name: "Dra. Santos Clinic" });
  staff = createStaff({ db });
});

describe("Staff PIN", () => {
  it("signs Staff in with the right PIN", async () => {
    await staff.setPin("kuya-barbers", "482913");
    const session = await staff.signIn("kuya-barbers", "482913");
    expect(session).not.toBeNull();
    expect(await staff.businessFor(session!.token)).toBe("kuya-barbers");
  });

  it("refuses a wrong PIN", async () => {
    await staff.setPin("kuya-barbers", "482913");
    expect(await staff.signIn("kuya-barbers", "000000")).toBeNull();
  });

  it("refuses everyone before a PIN is set", async () => {
    expect(await staff.signIn("kuya-barbers", "")).toBeNull();
    expect(await staff.signIn("kuya-barbers", "123456")).toBeNull();
  });

  it("doesn't let one Business's PIN open another Business", async () => {
    await staff.setPin("kuya-barbers", "482913");
    await staff.setPin("dra-clinic", "111111");
    expect(await staff.signIn("dra-clinic", "482913")).toBeNull();
  });

  it("only accepts PINs of 4 to 8 digits", async () => {
    await expect(staff.setPin("kuya-barbers", "12a4")).rejects.toThrow();
    await expect(staff.setPin("kuya-barbers", "123")).rejects.toThrow();
  });

  it("signs out every Staff phone when the PIN changes", async () => {
    await staff.setPin("kuya-barbers", "482913");
    const session = await staff.signIn("kuya-barbers", "482913");
    await staff.setPin("kuya-barbers", "550055");
    expect(await staff.businessFor(session!.token)).toBeNull();
    expect(await staff.signIn("kuya-barbers", "482913")).toBeNull();
    expect(await staff.signIn("kuya-barbers", "550055")).not.toBeNull();
  });

  it("returns nothing for an unknown session", async () => {
    expect(await staff.businessFor("made-up")).toBeNull();
  });

  it("refuses an unknown Business", async () => {
    expect(await staff.signIn("nobody", "123456")).toBeNull();
    await expect(staff.setPin("nobody", "123456")).rejects.toThrow();
  });
});
