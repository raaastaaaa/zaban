/* زبان رستا — کار آفلاین و سرعت: پوستهٔ برنامه از حافظه باز می‌شود */
const V = 'zd-v200';
const SHELL = ['./', 'index.html', 'styles.css', 'wsmeta.js', 'data.js', 'app.js', 'library.js', 'dict.js', 'extras.js', 'learn.js', 'pronounce.js','words.json','leitner.js', 'news.js', 'lessons.js', 'book.js', 'audio.js', 'courses.js', 'listen.js', 'flash.js', 'workbook.js', 'story.js', 'tlcourse.js','arabic.js','arabic-om.html','classes.html', 'dars.js', 'abc.js', 'vroom.js', 'intro.js','coach.js','teacher.js', 'live.js', 'supabase.js', 'online.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'vazir-400.woff2', 'vazir-700.woff2', 'vazir-800.woff2', 'vazir-latin-400.woff2', 'vazir-latin-700.woff2', 'vazir-latin-800.woff2', 'lexend-400.woff2', 'lexend-600.woff2'];
// نام فایل در حافظه ثابت است تا درخواست‌های صفحه‌های قبلی هم نسخهٔ تازه را بگیرند.
const grab = async (c, u, n = 3) => {
  const login = u === 'app.js' || u === 'online.js';
  const src = u.endsWith('.js') ? u + '?v=200' : u;
  for (let i = 0; i < n; i++) {
    try {
      const r = await fetch(new Request(src, { cache: 'reload' }));
      if (!r.ok || !(await r.clone().blob()).size) continue;
      if (login && !(await r.clone().text()).includes('guestStudy')) continue;
      await c.put(u, r);
      return;
    } catch { }
  }
  if (login || ['words.json','pronounce.js','leitner.js','dict.js'].includes(u) || u === 'intro.js' || ['arabic.js','tlcourse.js'].includes(u) || u === 'coach.js' || u === 'teacher.js' || u === 'live.js' || u === 'book.js' || u === 'index.html' || u === './') throw new Error('Missing guest login script: ' + u);
};
// نصب نسخهٔ تازه فایل‌به‌فایل و با تکرار؛ اینترنت کند دیگر به‌روزرسانی را گیر نمی‌اندازد
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(async c => { const q = [...SHELL]; await Promise.all(Array.from({ length: 4 }, async () => { while (q.length) await grab(c, q.shift()); })); }).then(() => self.skipWaiting())); });
const fromV = req => caches.open(V).then(c => c.match(req, { ignoreSearch: true })); // فقط از حافظهٔ همین نسخه (نه نسخه‌های قدیمی)
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && /^zd-v\d+$/.test(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if(u.pathname.endsWith('/published.json')){e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const cp=r.clone();caches.open(V).then(c=>c.put(e.request,cp))}return r}).catch(()=>fromV(e.request)));return;}
  if (/\/(?:class-\d+|oman-\d+|classes|arabic-om)\.html$|\/(?:gulf-ar\d+|terms-ar\d+|Rasta-[^/]*)\.mp3$/.test(u.pathname))return;
  if (e.request.method !== 'GET' || /\/Rasta-Class-01.*\.mp3$/i.test(u.pathname) || u.pathname.endsWith('/class-01.html') || u.pathname.endsWith('/Rasta-Greetings-US.mp3')) return;
  if (u.origin === location.origin && (e.request.mode === 'navigate' || /\.(js|css|html|webmanifest)$/.test(u.pathname))) { // کد برنامه: اول شبکه (نسخهٔ تازه)، بی‌اینترنت از حافظه
    // سرعت: فوراً از حافظهٔ همین نسخه باز می‌شود؛ نسخهٔ تازه فقط با عوض شدن V (کل مجموعه با هم) می‌آید تا فایل‌های دو نسخه قاطی نشوند
    const net = () => fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const cp = r.clone(); caches.open(V).then(c => c.put(e.request, cp)); } return r; });
    e.respondWith(fromV(e.request).then(hit => hit || net().catch(() => fromV('index.html'))));
  } else if (u.origin === location.origin) { // فونت و آیکن: اول حافظه
    e.respondWith(fromV(e.request).then(hit => { const net = fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(V).then(c => c.put(e.request, cp)).catch(() => { }); } return r; }).catch(() => hit); return hit || net; }));
  } else if (/fonts\.(googleapis|gstatic)\.com|image\.pollinations\.ai|api\.openverse\.org\/v1\/images\/.+\/thumb/.test(u.href)) { // فونت و تصاویر: یک بار دانلود، همیشه از حافظه
    e.respondWith(caches.open('zd-media').then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.status === 200) { c.put(e.request, r.clone()).catch(() => { }); c.keys().then(ks => { if (ks.length > 400) ks.slice(0, ks.length - 400).forEach(k => c.delete(k)); }); } return r; }))));
  }
});
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(cs => cs[0] ? cs[0].focus() : self.clients.openWindow('./#home'))); });
