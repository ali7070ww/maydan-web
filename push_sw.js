// ميدان — عامل الخلفية للإشعارات
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data && e.data.text() }; }
  // نبّه الصفحة المفتوحة لتجلب الجديد (قد يكون اتصالها المباشر انقطع في الخلفية)
  self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) c.postMessage({ type: 'new-message', conv: d.conv || null });
  });
  e.waitUntil(
    self.registration.showNotification(d.title || 'ميدان', {
      body: d.body || 'رسالة جديدة',
      icon: 'icons/Icon-192.png',
      badge: 'icons/Icon-192.png',
      tag: d.conv || 'maydan',
      renotify: true,
      dir: 'rtl',
      lang: 'ar',
      data: { conv: d.conv || null },
    })
  );
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const conv = e.notification.data && e.notification.data.conv;
  const target = self.registration.scope + (conv ? '#chat-' + conv : '');
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ('focus' in c) {
          c.postMessage({ type: 'open-chat', conv });
          return c.focus();
        }
      }
      return self.clients.openWindow(target);
    })
  );
});
