// Shows the messages a $QUA holder asked for, also when no page of the site is open.
self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("push", (event) => {
  let message = {};
  try {
    message = event.data.json();
  } catch {
    // A message that cannot be read still has to be shown: browsers ask for it.
  }
  event.waitUntil(
    self.registration.showNotification(message.title || "Quaestor", {
      body: message.body || "Open the site to see what is new.",
      tag: message.tag,
      icon: "/push.png",
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window" }).then((tabs) => {
      const tab = tabs.find((one) => new URL(one.url).pathname === "/alerts");
      return tab ? tab.focus() : self.clients.openWindow("/alerts");
    }),
  );
});
