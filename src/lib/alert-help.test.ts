import { expect, test } from "vitest";
import { alertHelp } from "./alert-help";

const iphone = (os: string, extra = "") =>
  `Mozilla/5.0 (iPhone; CPU iPhone OS ${os} like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1${extra}`;
const android = "Mozilla/5.0 (Linux; Android 13; SM-A045F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Mobile Safari/537.36";
const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15";

test("an app's built-in browser is sent to the real one", () => {
  expect(alertHelp(`${android} [FB_IAB/Orca-Android;FBAV/440.0.0.0;]`)).toBe("open_browser");
  expect(alertHelp(iphone("17_5", " [FBAN/MessengerLiteForiOS;FBAV/440.0]"))).toBe("open_browser");
  expect(alertHelp(`${android} Instagram 300.0.0.0`)).toBe("open_browser");
});

test("an iPhone or iPad is sent to the Home Screen, unless it is too old", () => {
  expect(alertHelp(iphone("17_5"))).toBe("home_screen");
  expect(alertHelp(iphone("16_4"))).toBe("home_screen");
  expect(alertHelp(iphone("16_3"))).toBeNull();
  expect(alertHelp(iphone("15_8"))).toBeNull();
  expect(alertHelp(mac, 5)).toBe("home_screen");
});

test("other browsers get no special help", () => {
  expect(alertHelp(android)).toBeNull();
  expect(alertHelp(mac)).toBeNull();
});
