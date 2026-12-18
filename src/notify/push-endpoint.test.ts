import { describe, expect, it } from "vitest";
import { isKnownPushEndpoint } from "./push-endpoint";

describe("Push endpoints", () => {
  it("accepts the browsers' push services", () => {
    for (const endpoint of [
      "https://fcm.googleapis.com/fcm/send/abc",
      "https://updates.push.services.mozilla.com/wpush/v2/abc",
      "https://web.push.apple.com/QGx",
      "https://wns2-sg2p.notify.windows.com/w/?token=abc",
    ]) {
      expect(isKnownPushEndpoint(endpoint)).toBe(true);
    }
  });

  it("refuses any other address", () => {
    for (const endpoint of [
      "https://example.com/hook",
      "https://fcm.googleapis.com.evil.example/x",
      "https://evilfcm.googleapis.com.example/x",
      "http://fcm.googleapis.com/fcm/send/abc",
      "https://fcm.googleapis.com:8443/x",
      "https://user:pw@fcm.googleapis.com/x",
      "https://169.254.169.254/latest",
      "not a url",
      42,
    ]) {
      expect(isKnownPushEndpoint(endpoint)).toBe(false);
    }
  });
});
