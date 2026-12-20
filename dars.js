/* Interactive lesson and original written notes */
const darsDir = () => tl() === 'en' ? 'en' : (typeof OFFLINE_DIR !== 'undefined' && OFFLINE_DIR[tlDia()[2]]) || null;
async function darsGet(id) { const d = darsDir(); if (!d) return null; try { const r = await fetch(`lessons/dars/${d}/${id}.json`); return r.ok ? await r.json() : null; } catch { return null; } }
routes.dars = async (id) => {
  if (!id) return darsIndex();
  setTop('درس با معلم', true); const v = view(); v.innerHTML = loading('درس را باز می‌کنم…');
  const D = await darsGet(id); if (decodeURIComponent(location.hash.split('/')[1] || '') !== id) return;
  const u = tl()==='en' ? unitById(id) : null;
  const title = D?.title_fa || u?.fa || curUnits().find(x=>x[0]===id)?.[2] || id;
  const segHTML = (s, ci, si) => {
    const k = `${ci}:${si}`;
    if (s.T) return `<p class="ds-t" data-m="${k}">${esc(s.T)}</p>`;
    if (s.E) return `<div class="ds-e" data-m="${k}"><button class="icon-btn sm" data-say="${esc(s.E)}" aria-label="پخش">🔊</button><div class="grow"><b class="en keep-en" dir="auto">${esc(s.E)}</b>${s.tr ? `<div class="small muted">${esc(s.tr)}</div>` : ''}</div></div>`;
    if (s.Q) return `<div class="ds-q" data-m="${k}"><span>🗣️ ${esc(s.Q)}</span><button class="chip sm" data-ans="${esc(s.A || '')}">جواب</button></div>`;
    return '';
  };
  v.innerHTML = `<div class="stack dars">
    <div class="today stack"><b>${esc(title)}</b>
    <span>معلم هوش مصنوعی کاربرد هر عبارت رو با مثال توضیح می‌ده. می‌تونی صحبت کنی یا بنویسی.</span>
    ${id==='hello'?'<a href="classes.html" class="btn wide" style="text-decoration:none">کلاس‌های صوتی انگلیسی و جزوه‌ها</a><a class="btn" href="#helloPractice">تمرین تعاملی سلام و آشنایی</a>':''}
    <div class="stack" id="released-class"></div>${id!=='hello'?'<a href="classes.html" class="btn wide">کلاس‌های صوتی و جزوه‌ها</a>':''}${WS_LINKS.topics[id]?`<a class="btn line" href="#wsTopic/${id}">واژه‌ها و عبارت‌های Word Skills این درس</a>`:''}
    <button class="btn" id="lesson-live">شروع کلاس زنده</button></div>
    ${(D?.chapters || []).map((ch, ci) => `<section class="card stack ds-sec" id="dc${ci}"><b>${faNum(ci + 1)}. ${esc(ch.h)}</b>${ch.seg.map((s, si) => segHTML(s, ci, si)).join('')}</section>`).join('')}</div>`;
  linkReleased($('#released-class',v),id);
  $('#lesson-live').onclick = () => {
    if (u) return teachUnitLive(u);
    const i=curUnits().findIndex(x=>x[0]===id);
    if (i<0) return toast('این درس پیدا نشد.');
    U.cIdx=U.cIdx||{}; U.cIdx[tl()]=i; saveU();
    teachThis({}, title);
  };
  v.onclick=e=>{
    const b=e.target.closest('[data-say]'); if(b) say(b.dataset.say,'en','calm',b);
    const q=e.target.closest('[data-ans]'); if(q) q.outerHTML='<b dir="auto">'+esc(q.dataset.ans)+'</b>';
  };
};
function darsIndex() {
  setTop('درس با معلم', true); const v = view(); const all = typeof wbUnits === 'function' ? wbUnits() : [];
  v.innerHTML = `<div class="stack"><div class="today"><b>کلاس زنده و درس‌نامه</b><p>درسی رو انتخاب کن تا با معلم تمرین کنی.</p></div>
  <div class="stack">${all.map((u, i) => `<a class="card row" href="#dars/${esc(u.id)}" style="text-decoration:none;color:inherit;flex-wrap:nowrap"><span class="pill">${faNum(i + 1)}</span><span class="grow"><b>${esc(u.fa)}</b><br><span class="tiny muted en keep-en">${esc(u.en)}</span></span><span>🎧</span></a>`).join('')}</div></div>`;
}
