self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data?.json() || {};
  } catch {
    payload = { body: event.data?.text() || "" };
  }

  event.waitUntil(
    self.registration.showNotification(payload.title || "MUST AoG", {
      body: payload.body || "You have a new birthday update.",
      icon: "/favicon.svg",
      data: { url: payload.url || "/member/home" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const path = event.notification.data?.url;
  const target = new URL(
    typeof path === "string" && path.startsWith("/member/")
      ? path
      : "/member/home",
    self.location.origin,
  ).toString();

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(
      (clients) => {
        const existing = clients.find((client) => client.url.startsWith(self.location.origin));
        if (existing) {
          existing.navigate(target);
          return existing.focus();
        }
        return self.clients.openWindow(target);
      },
    ),
  );
});
