import { describe, expect, it } from "vitest";
import { normalizePhMobile } from "./phone";

describe("Philippine mobile numbers", () => {
  it.each([
    ["09171234567", "+639171234567"],
    ["0917 123 4567", "+639171234567"],
    ["0917-123-4567", "+639171234567"],
    ["+639171234567", "+639171234567"],
    ["639171234567", "+639171234567"],
    ["9171234567", "+639171234567"],
  ])("accepts %s", (input, expected) => {
    expect(normalizePhMobile(input)).toBe(expected);
  });

  it.each(["", "12345", "0817123456", "028123456", "+15551234567", "0917123456x"])("rejects %s", (input) => {
    expect(normalizePhMobile(input)).toBeNull();
  });
});
