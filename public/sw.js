// Pila service worker: shows push notifications from the Ticket page.
self.addEventListener("push", (event) => {
  let data = { title: "PilaPilot", body: "Your place in line changed.", url: "/" };
  try {
    data = { ...data, ...event.data.json() };
  } catch {}
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/pilot-192.png",
      data: { url: data.url },
      tag: "pila-ticket",
      renotify: true,
      vibrate: [300, 150, 300],
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      for (const w of windows) {
        if (new URL(w.url).pathname === url && "focus" in w) return w.focus();
      }
      return self.clients.openWindow(url);
    }),
  );
});
