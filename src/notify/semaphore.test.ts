import { describe, expect, it } from "vitest";
import { SEMAPHORE_URL, createSemaphoreSms, toSemaphoreNumber } from "./semaphore";

function fakeFetch(status: number, body: string) {
  const calls: { url: string; body: URLSearchParams }[] = [];
  const fn = (async (url: string, init: RequestInit) => {
    calls.push({ url, body: init.body as URLSearchParams });
    return new Response(body, { status });
  }) as unknown as typeof fetch;
  return { fn, calls };
}

describe("Semaphore SMS", () => {
  it("posts the key, number without +, message and sender name", async () => {
    const f = fakeFetch(200, JSON.stringify([{ message_id: 1, status: "Pending" }]));
    await createSemaphoreSms({ apiKey: "k", senderName: "PILA", fetch: f.fn })("+639171234567", "Pila: #5");
    expect(f.calls).toHaveLength(1);
    expect(f.calls[0].url).toBe(SEMAPHORE_URL);
    expect(Object.fromEntries(f.calls[0].body)).toEqual({
      apikey: "k",
      number: "639171234567",
      message: "Pila: #5",
      sendername: "PILA",
    });
  });

  it("leaves the sender name out when none is set", async () => {
    const f = fakeFetch(200, JSON.stringify([{ status: "Queued" }]));
    await createSemaphoreSms({ apiKey: "k", fetch: f.fn })("+639171234567", "hi");
    expect(f.calls[0].body.has("sendername")).toBe(false);
  });

  it("throws when Semaphore answers with an error instead of messages", async () => {
    const f = fakeFetch(200, JSON.stringify({ apikey: ["The apikey is invalid."] }));
    await expect(createSemaphoreSms({ apiKey: "bad", fetch: f.fn })("+639171234567", "hi")).rejects.toThrow(/refused/);
  });

  it("throws on an HTTP error or a failed message", async () => {
    const send = (status: number, body: string) =>
      createSemaphoreSms({ apiKey: "k", fetch: fakeFetch(status, body).fn })("+639171234567", "hi");
    await expect(send(500, "oops")).rejects.toThrow(/HTTP 500/);
    await expect(send(200, JSON.stringify([{ status: "Failed" }]))).rejects.toThrow(/Failed/);
  });

  it("only accepts Philippine mobile numbers", () => {
    expect(toSemaphoreNumber("+639171234567")).toBe("639171234567");
    expect(() => toSemaphoreNumber("+15551234567")).toThrow();
    expect(() => toSemaphoreNumber("+63917")).toThrow();
  });
});
