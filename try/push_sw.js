// ميدان — عامل الخلفية للإشعارات
// نسخة البناء: تتغيّر مع كل نشر فتُحذف ملفات النسخة السابقة من ذاكرة الجهاز
const BUILD = 'demo-20261205224404';
const SHELL = 'maydan-demo-shell-' + BUILD;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) {
    if (k.startsWith('maydan-demo-shell-') && k !== SHELL) await caches.delete(k);
  }
  await self.clients.claim();
})()));

// تسريع فتح التطبيق: ملفات التطبيق تُحفظ على الجهاز وتُقرأ منه بدل تنزيلها كل مرة.
// صفحة index.html دائماً من الشبكة أولاً (عشان تكتشف التحديثات)، والباقي من الجهاز أولاً.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase وغيرها: لا نتدخل
  // نسخة العرض /try/ لها عاملها ومساحتها: عامل التطبيق الفعلي ما يلمس ملفاتها (والعكس)
  const inTry = url.pathname.includes('/try/');
  if (inTry !== self.registration.scope.includes('/try/')) return;
  if (url.pathname.endsWith('push_sw.js')) return;
  const isPage = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('index.html');
  e.respondWith((async () => {
    const cache = await caches.open(SHELL);
    if (isPage) {
      try {
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      } catch (_) {
        return (await cache.match(req)) || (await cache.match(self.registration.scope)) || Response.error();
      }
    }
    const hit = await cache.match(req);
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok && res.type === 'basic') cache.put(req, res.clone());
    return res;
  })());
});

// عدّاد الشارة على أيقونة التطبيق (يُحفظ لأن عامل الخلفية قد يتوقف بين الإشعارات)
async function badgeGet() {
  try { const r = await (await caches.open('maydan-demo-badge')).match('n'); return r ? parseInt(await r.text(), 10) || 0 : 0; }
  catch (_) { return 0; }
}
async function badgeSet(n) {
  try { await (await caches.open('maydan-demo-badge')).put('n', new Response(String(n))); } catch (_) {}
  try {
    if (n > 0 && self.navigator.setAppBadge) await self.navigator.setAppBadge(n);
    else if (self.navigator.clearAppBadge) await self.navigator.clearAppBadge();
  } catch (_) {}
}
self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'badge') e.waitUntil(badgeSet(e.data.n | 0));
});

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data && e.data.text() }; }
  // نبّه الصفحة المفتوحة لتجلب الجديد (قد يكون اتصالها المباشر انقطع في الخلفية)
  self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) c.postMessage({ type: 'new-message', conv: d.conv || null });
  });
  e.waitUntil(badgeGet().then((n) => badgeSet(n + 1)));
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
