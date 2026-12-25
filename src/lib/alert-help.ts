/** Why this browser can't send alerts, when the Customer can fix it: an app's built-in browser, or an iPhone tab. */
export type AlertHelp = "open_browser" | "home_screen" | null;

export function alertHelp(userAgent: string, touchPoints = 0): AlertHelp {
  // Messenger, Facebook, Instagram and Line open links in their own browser, which has no notifications.
  if (/FBAN|FBAV|FB_IAB|Instagram|\bLine\//.test(userAgent)) return "open_browser";
  // An iPad calls itself a Mac, but no Mac has a touch screen.
  const apple = /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && touchPoints > 1);
  if (!apple) return null;
  // iPhones send web alerts from iOS 16.4, and only to a page on the Home Screen.
  const version = userAgent.match(/ OS (\d+)_(\d+)/);
  if (version && Number(version[1]) * 100 + Number(version[2]) < 1604) return null;
  return "home_screen";
}
