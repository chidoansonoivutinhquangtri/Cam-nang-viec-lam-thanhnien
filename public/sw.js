/* Service worker: nhận thông báo đẩy (Phiên giao dịch việc làm, thông tin mới) cho ứng dụng đã cài lên màn hình chính. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data && e.data.text() }; }
  const title = d.title || "Cẩm nang việc làm Thanh niên";
  e.waitUntil(self.registration.showNotification(title, {
    body: d.body || "Có thông tin mới trên Cẩm nang việc làm.",
    icon: "/images/icon-192.png",
    badge: "/images/badge-96.png",
    tag: d.tag || "cam-nang",
    renotify: true,
    lang: "vi",
    data: { url: d.url || "/" },
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "/", self.location.origin).href;
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) {
      if (new URL(c.url).origin === self.location.origin) {
        await c.focus();
        try { await c.navigate(url); } catch (x) { c.postMessage({ type: "open", url }); }
        return;
      }
    }
    await self.clients.openWindow(url);
  })());
});

// Trình duyệt đổi đăng ký nhận thông báo: đăng ký lại và báo cho máy chủ.
self.addEventListener("pushsubscriptionchange", (e) => {
  e.waitUntil((async () => {
    const { publicKey } = await (await fetch("/api/push/key")).json();
    const key = Uint8Array.from(atob(publicKey.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(publicKey.length / 4) * 4, "=")), (c) => c.charCodeAt(0));
    const sub = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    await fetch("/api/push/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ subscription: sub }) });
  })());
});
