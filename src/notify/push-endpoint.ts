/**
 * Browsers hand out push endpoints on their vendor's push service. Only those
 * hosts are accepted, so a Ticket holder can't make the server send requests
 * to any address they like.
 */
const PUSH_HOSTS = [
  "fcm.googleapis.com", // Chrome, Edge on Android, most Android browsers
  "android.googleapis.com",
  "updates.push.services.mozilla.com", // Firefox
  "push.services.mozilla.com",
  "push.apple.com", // Safari, iOS home-screen apps (web.push.apple.com)
  "notify.windows.com", // Edge on Windows (*.notify.windows.com)
];

export function isKnownPushEndpoint(endpoint: unknown): boolean {
  if (typeof endpoint !== "string") return false;
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.port !== "" || url.username || url.password) return false;
  const host = url.hostname.toLowerCase();
  return PUSH_HOSTS.some((known) => host === known || host.endsWith(`.${known}`));
}
